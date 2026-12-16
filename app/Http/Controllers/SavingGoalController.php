<?php

namespace App\Http\Controllers;

use App\Models\SavingGoal;
use App\Models\Transaction;
use App\Models\Wallet;
use App\Services\TransactionService;
use App\Support\InputNormalizer;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SavingGoalController extends Controller
{
    public function __construct(
        private readonly TransactionService $transactionService
    ) {}

    public function index(Request $request): Response
    {
        $familyId = (int) $request->user()->family_id;
        $today = Carbon::today();

        $goals = SavingGoal::forFamily($familyId)
            ->with('linkedWallet:id,name,type,current_balance')
            ->orderByRaw("CASE status WHEN 'in_progress' THEN 1 WHEN 'achieved' THEN 2 ELSE 3 END")
            ->orderBy('deadline_date')
            ->get()
            ->map(function (SavingGoal $goal) use ($today): array {
                $target = round((float) $goal->target_amount, 2);
                $current = round((float) $goal->current_amount, 2);
                $remaining = max(0.0, round($target - $current, 2));
                $percentage = $target > 0
                    ? min(100.0, round(($current / $target) * 100, 1))
                    : 0.0;

                $daysRemaining = null;
                $weeksRemaining = null;
                $monthsRemaining = null;
                $recommendedWeekly = null;
                $recommendedMonthly = null;
                $isOverdue = false;

                if ($goal->deadline_date) {
                    $deadline = $goal->deadline_date->copy()->startOfDay();
                    $diffDays = (int) $today->diffInDays($deadline, false);

                    if ($diffDays < 0) {
                        $daysRemaining = 0;
                        $weeksRemaining = 0;
                        $monthsRemaining = 0;
                        $isOverdue = $remaining > 0 && $goal->status === 'in_progress';
                        $recommendedWeekly = $remaining;
                        $recommendedMonthly = $remaining;
                    } else {
                        $daysRemaining = $diffDays;
                        $weeksRemaining = max(1, (int) ceil(max(1, $diffDays) / 7));
                        $monthsRemaining = max(1, (int) ceil(max(1, $diffDays) / 30));
                        $recommendedWeekly = $remaining > 0 ? round($remaining / $weeksRemaining, 2) : 0.0;
                        $recommendedMonthly = $remaining > 0 ? round($remaining / $monthsRemaining, 2) : 0.0;
                    }
                }

                return [
                    'id' => $goal->id,
                    'title' => $goal->title,
                    'linked_wallet_id' => $goal->linked_wallet_id,
                    'linked_wallet_name' => $goal->linkedWallet?->name,
                    'target_amount' => $target,
                    'current_amount' => $current,
                    'remaining_amount' => $remaining,
                    'progress_percentage' => $percentage,
                    'start_date' => $goal->start_date?->format('Y-m-d'),
                    'deadline_date' => $goal->deadline_date?->format('Y-m-d'),
                    'status' => $goal->status,
                    'days_remaining' => $daysRemaining,
                    'weeks_remaining' => $weeksRemaining,
                    'months_remaining' => $monthsRemaining,
                    'recommended_weekly' => $recommendedWeekly,
                    'recommended_monthly' => $recommendedMonthly,
                    'is_overdue' => $isOverdue,
                ];
            });

        $wallets = Wallet::forFamily($familyId)
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'current_balance'])
            ->map(fn (Wallet $w) => [
                'id' => $w->id,
                'name' => $w->name,
                'type' => $w->type,
                'current_balance' => (float) $w->current_balance,
            ]);

        return Inertia::render('Finance/SavingGoals/Index', [
            'goals' => $goals->values(),
            'wallets' => $wallets,
            'summary' => [
                'total_target' => round((float) $goals->where('status', '!=', 'cancelled')->sum('target_amount'), 2),
                'total_saved' => round((float) $goals->where('status', '!=', 'cancelled')->sum('current_amount'), 2),
                'achieved_count' => $goals->where('status', 'achieved')->count(),
                'active_count' => $goals->where('status', 'in_progress')->count(),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $familyId = (int) $request->user()->family_id;
        $validated = $this->validateGoalPayload($request, $familyId);

        $targetAmount = round((float) $validated['target_amount'], 2);
        $currentAmount = round((float) ($validated['current_amount'] ?? 0), 2);
        $status = $currentAmount >= $targetAmount ? 'achieved' : 'in_progress';

        DB::transaction(function () use ($familyId, $validated, $targetAmount, $currentAmount, $status): void {
            SavingGoal::create([
                'family_id' => $familyId,
                'linked_wallet_id' => ! empty($validated['linked_wallet_id']) ? (int) $validated['linked_wallet_id'] : null,
                'title' => trim($validated['title']),
                'target_amount' => $targetAmount,
                'current_amount' => $currentAmount,
                'start_date' => $validated['start_date'],
                'deadline_date' => ! empty($validated['deadline_date']) ? $validated['deadline_date'] : null,
                'status' => $status,
            ]);
        });

        return back()->with('status', 'Target tabungan berhasil dibuat.');
    }

    public function update(Request $request, SavingGoal $savingGoal): RedirectResponse
    {
        $familyId = (int) $request->user()->family_id;

        if ((int) $savingGoal->family_id !== $familyId) {
            abort(403);
        }

        $validated = $this->validateGoalPayload($request, $familyId, true);

        $targetAmount = round((float) $validated['target_amount'], 2);
        $currentAmount = round((float) ($validated['current_amount'] ?? $savingGoal->current_amount), 2);
        $requestedStatus = $validated['status'] ?? $savingGoal->status;

        if ($requestedStatus !== 'cancelled') {
            $requestedStatus = $currentAmount >= $targetAmount ? 'achieved' : 'in_progress';
        }

        DB::transaction(function () use ($savingGoal, $validated, $targetAmount, $currentAmount, $requestedStatus): void {
            $savingGoal->update([
                'linked_wallet_id' => ! empty($validated['linked_wallet_id']) ? (int) $validated['linked_wallet_id'] : null,
                'title' => trim($validated['title']),
                'target_amount' => $targetAmount,
                'current_amount' => $currentAmount,
                'start_date' => $validated['start_date'],
                'deadline_date' => ! empty($validated['deadline_date']) ? $validated['deadline_date'] : null,
                'status' => $requestedStatus,
            ]);
        });

        return back()->with('status', 'Target tabungan berhasil diperbarui.');
    }

    public function destroy(Request $request, SavingGoal $savingGoal): RedirectResponse
    {
        if ((int) $savingGoal->family_id !== (int) $request->user()->family_id) {
            abort(403);
        }

        $savingGoal->delete();

        return back()->with('status', 'Target tabungan berhasil dihapus.');
    }

    public function contribute(Request $request, SavingGoal $savingGoal): RedirectResponse
    {
        $user = $request->user();
        $familyId = (int) $user->family_id;

        if ((int) $savingGoal->family_id !== $familyId) {
            abort(403);
        }

        InputNormalizer::mergeInto($request, [
            'amount' => 'currency',
            'transaction_date' => 'date',
            'wallet_id' => 'nullableId',
            'destination_wallet_id' => 'nullableId',
        ]);

        $mode = $request->input('mode', 'transfer');
        if ($mode !== 'transfer') {
            $request->merge(['destination_wallet_id' => null]);
        }

        $validated = $request->validate([
            'mode' => ['required', 'in:transfer,direct'],
            'amount' => ['required', 'numeric', 'gt:0', 'max:999999999999.99'],
            'wallet_id' => [
                'required',
                'integer',
                Rule::exists('wallets', 'id')->where('family_id', $familyId),
            ],
            'destination_wallet_id' => [
                Rule::requiredIf($mode === 'transfer'),
                'nullable',
                'integer',
                'different:wallet_id',
                Rule::exists('wallets', 'id')->where('family_id', $familyId),
            ],
            'transaction_date' => ['required', 'date_format:Y-m-d'],
            'note' => ['nullable', 'string', 'max:500'],
        ], [
            'mode.in' => 'Metode setoran tidak valid.',
            'amount.required' => 'Nominal setoran wajib diisi.',
            'amount.numeric' => 'Nominal setoran harus berupa angka.',
            'amount.gt' => 'Nominal setoran harus lebih dari Rp 0.',
            'wallet_id.required' => 'Pilih dompet sumber/alokasi.',
            'wallet_id.exists' => 'Dompet sumber tidak ditemukan dalam keluarga Anda.',
            'destination_wallet_id.required' => 'Pilih dompet tujuan tabungan.',
            'destination_wallet_id.different' => 'Dompet tujuan harus berbeda dari dompet sumber.',
            'destination_wallet_id.exists' => 'Dompet tujuan tidak ditemukan dalam keluarga Anda.',
            'transaction_date.required' => 'Tanggal setoran wajib diisi.',
            'transaction_date.date_format' => 'Format tanggal setoran harus YYYY-MM-DD.',
        ]);

        $amount = round((float) $validated['amount'], 2);
        $justAchieved = false;

        DB::transaction(function () use ($user, $familyId, $savingGoal, $validated, $mode, $amount, &$justAchieved): void {
            $lockedGoal = SavingGoal::forFamily($familyId)
                ->whereKey($savingGoal->id)
                ->lockForUpdate()
                ->firstOrFail();

            $wasAchieved = $lockedGoal->status === 'achieved';

            $note = isset($validated['note']) && trim((string) $validated['note']) !== ''
                ? trim((string) $validated['note'])
                : 'Setoran target: '.$lockedGoal->title;

            if ($mode === 'transfer') {
                $this->transactionService->create($user, [
                    'type' => 'transfer',
                    'wallet_id' => (int) $validated['wallet_id'],
                    'destination_wallet_id' => (int) $validated['destination_wallet_id'],
                    'goal_id' => $lockedGoal->id,
                    'skip_goal_sync' => true,
                    'amount' => $amount,
                    'transaction_date' => $validated['transaction_date'],
                    'note' => $note,
                ]);
            } else {
                // Alokasi langsung pada dompet yang dipilih tanpa mengubah total saldo bersih maupun arus kas.
                Transaction::create([
                    'family_id' => $familyId,
                    'user_id' => $user->id,
                    'wallet_id' => (int) $validated['wallet_id'],
                    'destination_wallet_id' => null,
                    'category_id' => null,
                    'goal_id' => $lockedGoal->id,
                    'type' => 'transfer',
                    'amount' => $amount,
                    'transaction_date' => $validated['transaction_date'],
                    'note' => $note,
                ]);
            }

            $newCurrent = round((float) $lockedGoal->current_amount + $amount, 2);
            $newStatus = $newCurrent >= (float) $lockedGoal->target_amount
                ? 'achieved'
                : 'in_progress';

            $lockedGoal->update([
                'current_amount' => $newCurrent,
                'status' => $newStatus,
            ]);

            if (! $wasAchieved && $newStatus === 'achieved') {
                $justAchieved = true;
            }
        });

        $redirect = back()->with('status', "Dana untuk target \"{$savingGoal->title}\" berhasil ditambahkan.");

        if ($justAchieved) {
            $redirect->with('goal_achieved', $savingGoal->title);
        }

        return $redirect;
    }

    /**
     * @return array<string, mixed>
     */
    private function validateGoalPayload(Request $request, int $familyId, bool $isUpdate = false): array
    {
        InputNormalizer::mergeInto($request, [
            'target_amount' => 'currency',
            'current_amount' => 'currency',
            'start_date' => 'date',
            'deadline_date' => 'date',
            'linked_wallet_id' => 'nullableId',
        ]);

        $rules = [
            'title' => ['required', 'string', 'max:120'],
            'target_amount' => ['required', 'numeric', 'gt:0', 'max:999999999999.99'],
            'current_amount' => ['nullable', 'numeric', 'min:0', 'max:999999999999.99'],
            'start_date' => ['required', 'date_format:Y-m-d'],
            'deadline_date' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'linked_wallet_id' => [
                'nullable',
                'integer',
                Rule::exists('wallets', 'id')->where('family_id', $familyId),
            ],
        ];

        if ($isUpdate) {
            $rules['status'] = ['nullable', 'in:in_progress,achieved,cancelled'];
        }

        return $request->validate($rules, [
            'title.required' => 'Nama target tabungan wajib diisi.',
            'target_amount.required' => 'Nominal target wajib diisi.',
            'target_amount.numeric' => 'Nominal target harus berupa angka.',
            'target_amount.gt' => 'Nominal target harus lebih dari Rp 0.',
            'current_amount.numeric' => 'Dana terkumpul awal harus berupa angka.',
            'current_amount.min' => 'Dana terkumpul awal tidak boleh negatif.',
            'start_date.required' => 'Tanggal mulai wajib diisi.',
            'start_date.date_format' => 'Format tanggal mulai harus YYYY-MM-DD.',
            'deadline_date.date_format' => 'Format tanggal target harus YYYY-MM-DD.',
            'deadline_date.after_or_equal' => 'Tanggal target tidak boleh lebih awal dari tanggal mulai.',
            'linked_wallet_id.exists' => 'Dompet terhubung tidak ditemukan dalam keluarga Anda.',
        ]);
    }
}
