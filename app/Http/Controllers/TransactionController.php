<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Transaction;
use App\Models\Wallet;
use App\Services\TransactionService;
use App\Support\InputNormalizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TransactionController extends Controller
{
    public function __construct(
        private readonly TransactionService $transactionService
    ) {}

    public function index(Request $request): Response
    {
        $familyId = (int) $request->user()->family_id;

        $filters = [
            'type' => $request->string('type')->toString(),
            'wallet_id' => $request->string('wallet_id')->toString(),
            'category_id' => $request->string('category_id')->toString(),
            'date_from' => $request->string('date_from')->toString(),
            'date_to' => $request->string('date_to')->toString(),
            'search' => $request->string('search')->trim()->toString(),
        ];

        $query = Transaction::forFamily($familyId)
            ->with([
                'user:id,name',
                'wallet:id,name,type',
                'destinationWallet:id,name,type',
                'category:id,name,type,icon,color',
                'savingGoal:id,title',
            ])
            ->orderByDesc('transaction_date')
            ->orderByDesc('id');

        if (in_array($filters['type'], ['income', 'expense', 'transfer'], true)) {
            $query->where('type', $filters['type']);
        }

        if ($filters['wallet_id'] !== '' && ctype_digit($filters['wallet_id'])) {
            $walletId = (int) $filters['wallet_id'];
            $query->where(function ($subQuery) use ($walletId): void {
                $subQuery->where('wallet_id', $walletId)
                    ->orWhere('destination_wallet_id', $walletId);
            });
        }

        if ($filters['category_id'] !== '' && ctype_digit($filters['category_id'])) {
            $query->where('category_id', (int) $filters['category_id']);
        }

        if ($filters['date_from'] !== '') {
            $query->whereDate('transaction_date', '>=', $filters['date_from']);
        }

        if ($filters['date_to'] !== '') {
            $query->whereDate('transaction_date', '<=', $filters['date_to']);
        }

        if ($filters['search'] !== '') {
            $term = $filters['search'];
            $query->where(function ($subQuery) use ($term): void {
                $subQuery->where('note', 'like', "%{$term}%")
                    ->orWhereHas('category', fn ($cat) => $cat->where('name', 'like', "%{$term}%"))
                    ->orWhereHas('wallet', fn ($w) => $w->where('name', 'like', "%{$term}%"));
            });
        }

        // Filtered summary (excluding transfers from income/expense)
        $totalIncome = round((float) (clone $query)->where('type', 'income')->sum('amount'), 2);
        $totalExpense = round((float) (clone $query)->where('type', 'expense')->sum('amount'), 2);
        $filteredCount = (clone $query)->count();

        $transactions = $query->paginate(20)->withQueryString()->through(fn (Transaction $trx) => [
            'id' => $trx->id,
            'type' => $trx->type,
            'amount' => (float) $trx->amount,
            'transaction_date' => $trx->transaction_date?->format('Y-m-d'),
            'note' => $trx->note,
            'wallet_id' => $trx->wallet_id,
            'destination_wallet_id' => $trx->destination_wallet_id,
            'category_id' => $trx->category_id,
            'goal_id' => $trx->goal_id,
            'goal_title' => $trx->savingGoal?->title,
            'user_name' => $trx->user?->name ?? 'Anggota',
            'wallet_name' => $trx->wallet?->name ?? '-',
            'destination_wallet_name' => $trx->destinationWallet?->name,
            'category_name' => $trx->category?->name,
            'category_icon' => $trx->category?->icon,
            'category_color' => $trx->category?->color,
            'attachment_url' => $trx->attachment_path
                ? Storage::disk('public')->url($trx->attachment_path)
                : null,
        ]);

        $wallets = Wallet::forFamily($familyId)
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'is_active']);

        $categories = Category::forFamily($familyId)
            ->orderBy('type')
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'icon', 'color']);

        return Inertia::render('Finance/Transactions/Index', [
            'transactions' => $transactions,
            'wallets' => $wallets,
            'categories' => $categories,
            'filters' => $filters,
            'filteredSummary' => [
                'total_income' => $totalIncome,
                'total_expense' => $totalExpense,
                'net_cashflow' => round($totalIncome - $totalExpense, 2),
                'count' => $filteredCount,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $familyId = (int) $user->family_id;
        $validated = $this->validatePayload($request, $familyId);

        $uploadedPath = null;
        if ($request->hasFile('attachment')) {
            $uploadedPath = $request
                ->file('attachment')
                ->store("transaction-attachments/{$familyId}", 'public');
            $validated['attachment_path'] = $uploadedPath;
        }

        try {
            $this->transactionService->create($user, $validated);
        } catch (\Throwable $e) {
            if ($uploadedPath && Storage::disk('public')->exists($uploadedPath)) {
                Storage::disk('public')->delete($uploadedPath);
            }

            throw $e;
        }

        return back()->with('status', 'Transaksi berhasil dicatat.');
    }

    public function update(Request $request, Transaction $transaction): RedirectResponse
    {
        $user = $request->user();
        $familyId = (int) $user->family_id;

        if ((int) $transaction->family_id !== $familyId) {
            abort(403);
        }

        $validated = $this->validatePayload($request, $familyId);

        $oldPath = $transaction->attachment_path;
        $uploadedPath = null;

        if ($request->hasFile('attachment')) {
            $uploadedPath = $request
                ->file('attachment')
                ->store("transaction-attachments/{$familyId}", 'public');
            $validated['attachment_path'] = $uploadedPath;
        }

        try {
            $this->transactionService->update($user, $transaction, $validated);
        } catch (\Throwable $e) {
            if ($uploadedPath && Storage::disk('public')->exists($uploadedPath)) {
                Storage::disk('public')->delete($uploadedPath);
            }

            throw $e;
        }

        if ($uploadedPath && $oldPath && Storage::disk('public')->exists($oldPath)) {
            Storage::disk('public')->delete($oldPath);
        }

        return back()->with('status', 'Transaksi berhasil diperbarui.');
    }

    public function destroy(Request $request, Transaction $transaction): RedirectResponse
    {
        $user = $request->user();

        if ((int) $transaction->family_id !== (int) $user->family_id) {
            abort(403);
        }

        $this->transactionService->delete($user, $transaction);

        return back()->with('status', 'Transaksi berhasil dihapus.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validatePayload(Request $request, int $familyId): array
    {
        InputNormalizer::mergeInto($request, [
            'amount' => 'currency',
            'transaction_date' => 'date',
            'wallet_id' => 'nullableId',
            'destination_wallet_id' => 'nullableId',
            'category_id' => 'nullableId',
            'goal_id' => 'nullableId',
        ]);

        $type = $request->input('type');

        if ($type === 'transfer') {
            $request->merge(['category_id' => null]);
        } else {
            $request->merge(['destination_wallet_id' => null]);
        }

        return $request->validate([
            'type' => ['required', 'in:income,expense,transfer'],
            'wallet_id' => [
                'required',
                'integer',
                Rule::exists('wallets', 'id')->where('family_id', $familyId),
            ],
            'destination_wallet_id' => [
                Rule::requiredIf($type === 'transfer'),
                'nullable',
                'integer',
                'different:wallet_id',
                Rule::exists('wallets', 'id')->where('family_id', $familyId),
            ],
            'category_id' => [
                Rule::requiredIf($type !== 'transfer'),
                'nullable',
                'integer',
                Rule::exists('categories', 'id')
                    ->where('family_id', $familyId)
                    ->where('type', $type === 'income' ? 'income' : 'expense'),
            ],
            'goal_id' => [
                'nullable',
                'integer',
                Rule::exists('saving_goals', 'id')->where('family_id', $familyId),
            ],
            'amount' => ['required', 'numeric', 'gt:0', 'max:999999999999.99'],
            'transaction_date' => ['required', 'date_format:Y-m-d'],
            'note' => ['nullable', 'string', 'max:500'],
            'attachment' => ['nullable', 'image', 'max:5120'],
        ], [
            'type.required' => 'Jenis transaksi wajib dipilih.',
            'type.in' => 'Jenis transaksi tidak valid.',
            'wallet_id.required' => 'Pilih dompet terlebih dahulu.',
            'wallet_id.exists' => 'Dompet yang dipilih tidak ditemukan dalam keluarga Anda.',
            'destination_wallet_id.required' => 'Pilih dompet tujuan transfer.',
            'destination_wallet_id.different' => 'Dompet tujuan harus berbeda dari dompet sumber.',
            'destination_wallet_id.exists' => 'Dompet tujuan tidak ditemukan dalam keluarga Anda.',
            'category_id.required' => 'Pilih kategori transaksi.',
            'category_id.exists' => 'Kategori yang dipilih tidak cocok atau tidak ditemukan.',
            'goal_id.exists' => 'Target tabungan yang dipilih tidak ditemukan.',
            'amount.required' => 'Nominal transaksi wajib diisi.',
            'amount.numeric' => 'Nominal transaksi harus berupa angka yang valid.',
            'amount.gt' => 'Nominal harus lebih dari Rp 0.',
            'amount.max' => 'Nominal transaksi terlalu besar.',
            'transaction_date.required' => 'Tanggal transaksi wajib diisi.',
            'transaction_date.date_format' => 'Format tanggal transaksi harus YYYY-MM-DD.',
            'attachment.image' => 'Foto struk harus berupa file gambar (JPG, PNG, atau WebP).',
            'attachment.max' => 'Ukuran foto struk maksimal 5 MB.',
        ]);
    }
}
