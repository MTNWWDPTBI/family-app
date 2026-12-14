<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Transaction;
use App\Models\Wallet;
use App\Services\TransactionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
            'search' => $request->string('search')->trim()->toString(),
        ];

        $query = Transaction::forFamily($familyId)
            ->with([
                'user:id,name',
                'wallet:id,name,type',
                'destinationWallet:id,name,type',
                'category:id,name,type,icon,color',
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

        if ($filters['search'] !== '') {
            $term = $filters['search'];
            $query->where(function ($subQuery) use ($term): void {
                $subQuery->where('note', 'like', "%{$term}%")
                    ->orWhereHas('category', fn ($cat) => $cat->where('name', 'like', "%{$term}%"))
                    ->orWhereHas('wallet', fn ($w) => $w->where('name', 'like', "%{$term}%"));
            });
        }

        $transactions = $query->paginate(20)->withQueryString()->through(fn (Transaction $trx) => [
            'id' => $trx->id,
            'type' => $trx->type,
            'amount' => (float) $trx->amount,
            'transaction_date' => $trx->transaction_date?->format('Y-m-d'),
            'note' => $trx->note,
            'wallet_id' => $trx->wallet_id,
            'destination_wallet_id' => $trx->destination_wallet_id,
            'category_id' => $trx->category_id,
            'user_name' => $trx->user?->name ?? 'Anggota',
            'wallet_name' => $trx->wallet?->name ?? '-',
            'destination_wallet_name' => $trx->destinationWallet?->name,
            'category_name' => $trx->category?->name,
            'category_color' => $trx->category?->color,
        ]);

        $wallets = Wallet::forFamily($familyId)
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'is_active']);

        return Inertia::render('Finance/Transactions/Index', [
            'transactions' => $transactions,
            'wallets' => $wallets,
            'filters' => $filters,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $validated = $this->validatePayload($request, (int) $user->family_id);

        $this->transactionService->create($user, $validated);

        return back()->with('status', 'Transaksi berhasil dicatat.');
    }

    public function update(Request $request, Transaction $transaction): RedirectResponse
    {
        $user = $request->user();

        if ((int) $transaction->family_id !== (int) $user->family_id) {
            abort(403);
        }

        $validated = $this->validatePayload($request, (int) $user->family_id);

        $this->transactionService->update($user, $transaction, $validated);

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
        $type = $request->input('type');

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
            'amount' => ['required', 'numeric', 'gt:0', 'max:999999999999.99'],
            'transaction_date' => ['required', 'date'],
            'note' => ['nullable', 'string', 'max:500'],
        ], [
            'wallet_id.required' => 'Pilih dompet terlebih dahulu.',
            'destination_wallet_id.required' => 'Pilih dompet tujuan transfer.',
            'destination_wallet_id.different' => 'Dompet tujuan harus berbeda dari dompet sumber.',
            'category_id.required' => 'Pilih kategori transaksi.',
            'amount.required' => 'Nominal transaksi wajib diisi.',
            'amount.gt' => 'Nominal harus lebih dari Rp 0.',
            'transaction_date.required' => 'Tanggal transaksi wajib diisi.',
        ]);
    }
}
