<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use App\Models\Wallet;
use App\Support\InputNormalizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class WalletController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $familyId = (int) $user->family_id;

        $wallets = Wallet::forFamily($familyId)
            ->with('owner:id,name')
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->get()
            ->map(fn (Wallet $wallet) => [
                'id' => $wallet->id,
                'name' => $wallet->name,
                'type' => $wallet->type,
                'owner_user_id' => $wallet->owner_user_id,
                'owner_name' => $wallet->owner?->name,
                'is_shared' => $wallet->owner_user_id === null,
                'initial_balance' => (float) $wallet->initial_balance,
                'current_balance' => (float) $wallet->current_balance,
                'is_active' => $wallet->is_active,
            ]);

        $activeWallets = $wallets->where('is_active', true);

        return Inertia::render('Finance/Wallets/Index', [
            'wallets' => $wallets->values(),
            'summary' => [
                'net_worth' => (float) $activeWallets->sum('current_balance'),
                'shared_total' => (float) $activeWallets->where('is_shared', true)->sum('current_balance'),
                'personal_total' => (float) $activeWallets->where('is_shared', false)->sum('current_balance'),
                'active_count' => $activeWallets->count(),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        InputNormalizer::mergeInto($request, [
            'initial_balance' => 'currency',
        ]);

        if ($request->input('initial_balance') === null) {
            $request->merge(['initial_balance' => 0]);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'type' => ['required', 'in:bank,ewallet,cash,saving'],
            'ownership' => ['required', 'in:shared,personal'],
            'initial_balance' => ['required', 'numeric', 'min:0', 'max:999999999999.99'],
            'is_active' => ['sometimes', 'boolean'],
        ], [
            'name.required' => 'Nama dompet wajib diisi.',
            'type.required' => 'Jenis dompet wajib dipilih.',
            'type.in' => 'Jenis dompet tidak valid.',
            'ownership.required' => 'Kepemilikan dompet wajib dipilih.',
            'ownership.in' => 'Kepemilikan dompet tidak valid.',
            'initial_balance.required' => 'Saldo awal wajib diisi.',
            'initial_balance.numeric' => 'Saldo awal harus berupa angka.',
            'initial_balance.min' => 'Saldo awal tidak boleh negatif.',
        ]);

        $initialBalance = round((float) $validated['initial_balance'], 2);

        DB::transaction(function () use ($user, $validated, $initialBalance): void {
            Wallet::create([
                'family_id' => (int) $user->family_id,
                'owner_user_id' => $validated['ownership'] === 'personal' ? $user->id : null,
                'name' => trim($validated['name']),
                'type' => $validated['type'],
                'initial_balance' => $initialBalance,
                'current_balance' => $initialBalance,
                'is_active' => $validated['is_active'] ?? true,
            ]);
        });

        return back()->with('status', 'Dompet berhasil ditambahkan.');
    }

    public function update(Request $request, Wallet $wallet): RedirectResponse
    {
        $user = $request->user();

        if ((int) $wallet->family_id !== (int) $user->family_id) {
            abort(403);
        }

        InputNormalizer::mergeInto($request, [
            'initial_balance' => 'currency',
        ]);

        if ($request->input('initial_balance') === null) {
            $request->merge(['initial_balance' => 0]);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'type' => ['required', 'in:bank,ewallet,cash,saving'],
            'ownership' => ['required', 'in:shared,personal'],
            'initial_balance' => ['required', 'numeric', 'min:0', 'max:999999999999.99'],
            'is_active' => ['required', 'boolean'],
        ], [
            'name.required' => 'Nama dompet wajib diisi.',
            'type.in' => 'Jenis dompet tidak valid.',
            'ownership.in' => 'Kepemilikan dompet tidak valid.',
            'initial_balance.numeric' => 'Saldo awal harus berupa angka.',
            'initial_balance.min' => 'Saldo awal tidak boleh negatif.',
        ]);

        DB::transaction(function () use ($wallet, $user, $validated): void {
            $lockedWallet = Wallet::forFamily((int) $user->family_id)
                ->whereKey($wallet->id)
                ->lockForUpdate()
                ->firstOrFail();

            $newInitial = round((float) $validated['initial_balance'], 2);
            $initialDiff = round($newInitial - (float) $lockedWallet->initial_balance, 2);

            $lockedWallet->update([
                'name' => trim($validated['name']),
                'type' => $validated['type'],
                'owner_user_id' => $validated['ownership'] === 'personal'
                    ? ($lockedWallet->owner_user_id ?? $user->id)
                    : null,
                'initial_balance' => $newInitial,
                'current_balance' => round((float) $lockedWallet->current_balance + $initialDiff, 2),
                'is_active' => (bool) $validated['is_active'],
            ]);
        });

        return back()->with('status', 'Dompet berhasil diperbarui.');
    }

    public function destroy(Request $request, Wallet $wallet): RedirectResponse
    {
        $user = $request->user();

        if ((int) $wallet->family_id !== (int) $user->family_id) {
            abort(403);
        }

        $hasTransactions = Transaction::forFamily((int) $user->family_id)
            ->where(function ($query) use ($wallet): void {
                $query->where('wallet_id', $wallet->id)
                    ->orWhere('destination_wallet_id', $wallet->id);
            })
            ->exists();

        if ($hasTransactions) {
            return back()->withErrors([
                'wallet' => 'Dompet yang sudah memiliki riwayat transaksi tidak dapat dihapus. Nonaktifkan dompet saja agar riwayat saldo tetap akurat.',
            ]);
        }

        $wallet->delete();

        return back()->with('status', 'Dompet berhasil dihapus.');
    }
}
