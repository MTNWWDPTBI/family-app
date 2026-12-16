<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\RecurringExpense;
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

class RecurringExpenseController extends Controller
{
    public function __construct(
        private readonly TransactionService $transactionService
    ) {}

    public function index(Request $request): Response
    {
        $familyId = (int) $request->user()->family_id;
        $today = Carbon::today();

        $items = RecurringExpense::forFamily($familyId)
            ->with([
                'wallet:id,name,type,current_balance',
                'category:id,name,color',
            ])
            ->orderBy('next_due_date')
            ->orderBy('title')
            ->get()
            ->map(function (RecurringExpense $item) use ($today): array {
                $dueDate = $item->next_due_date->copy()->startOfDay();
                $daysDiff = (int) $today->diffInDays($dueDate, false);

                if ($daysDiff < 0) {
                    $status = 'overdue';
                    $statusLabel = 'Lewat Jatuh Tempo';
                    $daysLabel = 'Lewat '.abs($daysDiff).' hari';
                } elseif ($daysDiff === 0) {
                    $status = 'due_today';
                    $statusLabel = 'Jatuh Tempo Hari Ini';
                    $daysLabel = 'Hari ini';
                } elseif ($daysDiff <= 3) {
                    $status = 'due_soon';
                    $statusLabel = 'H-'.$daysDiff;
                    $daysLabel = $daysDiff.' hari lagi';
                } else {
                    $status = 'upcoming';
                    $statusLabel = 'H-'.$daysDiff;
                    $daysLabel = $daysDiff.' hari lagi';
                }

                return [
                    'id' => $item->id,
                    'title' => $item->title,
                    'amount' => (float) $item->amount,
                    'frequency' => $item->frequency,
                    'next_due_date' => $item->next_due_date->format('Y-m-d'),
                    'auto_record' => (bool) $item->auto_record,
                    'wallet_id' => $item->wallet_id,
                    'wallet_name' => $item->wallet?->name ?? '-',
                    'category_id' => $item->category_id,
                    'category_name' => $item->category?->name ?? '-',
                    'category_color' => $item->category?->color ?? '#475569',
                    'status' => $status,
                    'status_label' => $statusLabel,
                    'days_diff' => $daysDiff,
                    'days_label' => $daysLabel,
                ];
            });

        $wallets = Wallet::forFamily($familyId)
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'current_balance']);

        $categories = Category::forFamily($familyId)
            ->where('type', 'expense')
            ->orderBy('name')
            ->get(['id', 'name', 'color']);

        $dueAttentionCount = $items->whereIn('status', ['overdue', 'due_today', 'due_soon'])->count();
        $monthlyTotal = $items->sum(function (array $item): float {
            return match ($item['frequency']) {
                'weekly' => $item['amount'] * 4,
                'yearly' => $item['amount'] / 12,
                default => $item['amount'],
            };
        });

        return Inertia::render('Finance/RecurringExpenses/Index', [
            'recurringExpenses' => $items->values(),
            'wallets' => $wallets,
            'categories' => $categories,
            'summary' => [
                'total_count' => $items->count(),
                'due_attention_count' => $dueAttentionCount,
                'estimated_monthly_total' => round($monthlyTotal, 2),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $familyId = (int) $request->user()->family_id;
        $validated = $this->validatePayload($request, $familyId);

        DB::transaction(function () use ($familyId, $validated): void {
            RecurringExpense::create([
                'family_id' => $familyId,
                'wallet_id' => (int) $validated['wallet_id'],
                'category_id' => (int) $validated['category_id'],
                'title' => trim($validated['title']),
                'amount' => round((float) $validated['amount'], 2),
                'frequency' => $validated['frequency'],
                'next_due_date' => $validated['next_due_date'],
                'auto_record' => (bool) ($validated['auto_record'] ?? false),
            ]);
        });

        return back()->with('status', 'Pengeluaran tetap berhasil ditambahkan.');
    }

    public function update(Request $request, RecurringExpense $recurringExpense): RedirectResponse
    {
        $familyId = (int) $request->user()->family_id;

        if ((int) $recurringExpense->family_id !== $familyId) {
            abort(403);
        }

        $validated = $this->validatePayload($request, $familyId);

        DB::transaction(function () use ($recurringExpense, $validated): void {
            $recurringExpense->update([
                'wallet_id' => (int) $validated['wallet_id'],
                'category_id' => (int) $validated['category_id'],
                'title' => trim($validated['title']),
                'amount' => round((float) $validated['amount'], 2),
                'frequency' => $validated['frequency'],
                'next_due_date' => $validated['next_due_date'],
                'auto_record' => (bool) ($validated['auto_record'] ?? false),
            ]);
        });

        return back()->with('status', 'Pengeluaran tetap berhasil diperbarui.');
    }

    public function destroy(Request $request, RecurringExpense $recurringExpense): RedirectResponse
    {
        if ((int) $recurringExpense->family_id !== (int) $request->user()->family_id) {
            abort(403);
        }

        $recurringExpense->delete();

        return back()->with('status', 'Pengeluaran tetap berhasil dihapus.');
    }

    public function payNow(Request $request, RecurringExpense $recurringExpense): RedirectResponse
    {
        $user = $request->user();

        if ((int) $recurringExpense->family_id !== (int) $user->family_id) {
            abort(403);
        }

        DB::transaction(function () use ($user, $recurringExpense): void {
            $locked = RecurringExpense::forFamily((int) $user->family_id)
                ->whereKey($recurringExpense->id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->transactionService->create($user, [
                'type' => 'expense',
                'wallet_id' => $locked->wallet_id,
                'category_id' => $locked->category_id,
                'amount' => (float) $locked->amount,
                'transaction_date' => Carbon::today()->format('Y-m-d'),
                'note' => 'Pembayaran rutin: '.$locked->title,
            ]);

            $nextDue = match ($locked->frequency) {
                'weekly' => $locked->next_due_date->copy()->addDays(7),
                'yearly' => $locked->next_due_date->copy()->addYearNoOverflow(),
                default => $locked->next_due_date->copy()->addMonthNoOverflow(),
            };

            $locked->update([
                'next_due_date' => $nextDue->format('Y-m-d'),
            ]);
        });

        return back()->with('status', "Tagihan \"{$recurringExpense->title}\" berhasil dibayar dan jatuh tempo dimajukan.");
    }

    /**
     * @return array<string, mixed>
     */
    private function validatePayload(Request $request, int $familyId): array
    {
        InputNormalizer::mergeInto($request, [
            'amount' => 'currency',
            'next_due_date' => 'date',
            'wallet_id' => 'nullableId',
            'category_id' => 'nullableId',
        ]);

        return $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'wallet_id' => [
                'required',
                'integer',
                Rule::exists('wallets', 'id')->where('family_id', $familyId),
            ],
            'category_id' => [
                'required',
                'integer',
                Rule::exists('categories', 'id')
                    ->where('family_id', $familyId)
                    ->where('type', 'expense'),
            ],
            'amount' => ['required', 'numeric', 'gt:0', 'max:999999999999.99'],
            'frequency' => ['required', 'in:weekly,monthly,yearly'],
            'next_due_date' => ['required', 'date_format:Y-m-d'],
            'auto_record' => ['sometimes', 'boolean'],
        ], [
            'title.required' => 'Nama tagihan rutin wajib diisi.',
            'wallet_id.required' => 'Pilih dompet pembayaran.',
            'wallet_id.exists' => 'Dompet pembayaran tidak ditemukan dalam keluarga Anda.',
            'category_id.required' => 'Pilih kategori pengeluaran.',
            'category_id.exists' => 'Kategori pengeluaran tidak ditemukan dalam keluarga Anda.',
            'amount.required' => 'Nominal tagihan wajib diisi.',
            'amount.numeric' => 'Nominal tagihan harus berupa angka.',
            'amount.gt' => 'Nominal harus lebih dari Rp 0.',
            'frequency.in' => 'Frekuensi tagihan tidak valid.',
            'next_due_date.required' => 'Tanggal jatuh tempo berikutnya wajib diisi.',
            'next_due_date.date_format' => 'Format tanggal jatuh tempo harus YYYY-MM-DD.',
        ]);
    }
}
