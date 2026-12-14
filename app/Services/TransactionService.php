<?php

namespace App\Services;

use App\Models\Transaction;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TransactionService
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(User $user, array $data): Transaction
    {
        return DB::transaction(function () use ($user, $data): Transaction {
            $familyId = (int) $user->family_id;
            $type = (string) $data['type'];
            $amount = round((float) $data['amount'], 2);
            $walletId = (int) $data['wallet_id'];
            $destinationWalletId = $type === 'transfer' ? (int) $data['destination_wallet_id'] : null;

            $wallets = $this->lockFamilyWallets($familyId, array_filter([$walletId, $destinationWalletId]));

            $sourceWallet = $wallets->get($walletId);
            if (! $sourceWallet) {
                throw ValidationException::withMessages([
                    'wallet_id' => 'Dompet sumber tidak ditemukan.',
                ]);
            }

            $destinationWallet = null;
            if ($type === 'transfer') {
                $destinationWallet = $wallets->get($destinationWalletId);
                if (! $destinationWallet) {
                    throw ValidationException::withMessages([
                        'destination_wallet_id' => 'Dompet tujuan tidak ditemukan.',
                    ]);
                }
            }

            $transaction = Transaction::create([
                'family_id' => $familyId,
                'user_id' => $user->id,
                'wallet_id' => $walletId,
                'destination_wallet_id' => $destinationWalletId,
                'category_id' => $type === 'transfer' ? null : (int) $data['category_id'],
                'goal_id' => $data['goal_id'] ?? null,
                'type' => $type,
                'amount' => $amount,
                'transaction_date' => $data['transaction_date'],
                'note' => isset($data['note']) && trim((string) $data['note']) !== '' ? trim((string) $data['note']) : null,
            ]);

            $this->applyBalanceChange($type, $amount, $sourceWallet, $destinationWallet, 1);

            return $transaction;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(User $user, Transaction $transaction, array $data): Transaction
    {
        return DB::transaction(function () use ($user, $transaction, $data): Transaction {
            $familyId = (int) $user->family_id;

            if ((int) $transaction->family_id !== $familyId) {
                abort(403);
            }

            $newType = (string) $data['type'];
            $newAmount = round((float) $data['amount'], 2);
            $newWalletId = (int) $data['wallet_id'];
            $newDestinationWalletId = $newType === 'transfer' ? (int) $data['destination_wallet_id'] : null;

            $walletIds = array_unique(array_filter([
                $transaction->wallet_id,
                $transaction->destination_wallet_id,
                $newWalletId,
                $newDestinationWalletId,
            ]));

            $wallets = $this->lockFamilyWallets($familyId, $walletIds);

            $oldSource = $wallets->get($transaction->wallet_id);
            $oldDestination = $transaction->destination_wallet_id
                ? $wallets->get($transaction->destination_wallet_id)
                : null;

            if ($oldSource) {
                $this->applyBalanceChange(
                    $transaction->type,
                    (float) $transaction->amount,
                    $oldSource,
                    $oldDestination,
                    -1
                );
            }

            $newSource = $wallets->get($newWalletId);
            if (! $newSource) {
                throw ValidationException::withMessages([
                    'wallet_id' => 'Dompet sumber tidak ditemukan.',
                ]);
            }

            $newDestination = null;
            if ($newType === 'transfer') {
                $newDestination = $wallets->get($newDestinationWalletId);
                if (! $newDestination) {
                    throw ValidationException::withMessages([
                        'destination_wallet_id' => 'Dompet tujuan tidak ditemukan.',
                    ]);
                }
            }

            $transaction->update([
                'wallet_id' => $newWalletId,
                'destination_wallet_id' => $newDestinationWalletId,
                'category_id' => $newType === 'transfer' ? null : (int) $data['category_id'],
                'goal_id' => $data['goal_id'] ?? $transaction->goal_id,
                'type' => $newType,
                'amount' => $newAmount,
                'transaction_date' => $data['transaction_date'],
                'note' => isset($data['note']) && trim((string) $data['note']) !== '' ? trim((string) $data['note']) : null,
            ]);

            $this->applyBalanceChange($newType, $newAmount, $newSource, $newDestination, 1);

            return $transaction->fresh();
        });
    }

    public function delete(User $user, Transaction $transaction): void
    {
        DB::transaction(function () use ($user, $transaction): void {
            $familyId = (int) $user->family_id;

            if ((int) $transaction->family_id !== $familyId) {
                abort(403);
            }

            $walletIds = array_unique(array_filter([
                $transaction->wallet_id,
                $transaction->destination_wallet_id,
            ]));

            $wallets = $this->lockFamilyWallets($familyId, $walletIds);

            $sourceWallet = $wallets->get($transaction->wallet_id);
            $destinationWallet = $transaction->destination_wallet_id
                ? $wallets->get($transaction->destination_wallet_id)
                : null;

            if ($sourceWallet) {
                $this->applyBalanceChange(
                    $transaction->type,
                    (float) $transaction->amount,
                    $sourceWallet,
                    $destinationWallet,
                    -1
                );
            }

            $transaction->delete();
        });
    }

    /**
     * @param  array<int, int>  $walletIds
     * @return \Illuminate\Support\Collection<int, Wallet>
     */
    private function lockFamilyWallets(int $familyId, array $walletIds)
    {
        sort($walletIds);

        return Wallet::forFamily($familyId)
            ->whereIn('id', $walletIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy('id');
    }

    private function applyBalanceChange(
        string $type,
        float $amount,
        Wallet $sourceWallet,
        ?Wallet $destinationWallet,
        int $direction
    ): void {
        $delta = $amount * $direction;

        if ($type === 'income') {
            $sourceWallet->current_balance = round((float) $sourceWallet->current_balance + $delta, 2);
            $sourceWallet->save();

            return;
        }

        if ($type === 'expense') {
            $sourceWallet->current_balance = round((float) $sourceWallet->current_balance - $delta, 2);
            $sourceWallet->save();

            return;
        }

        if ($type === 'transfer') {
            if (! $destinationWallet) {
                return;
            }

            $sourceWallet->current_balance = round((float) $sourceWallet->current_balance - $delta, 2);
            $sourceWallet->save();

            $destinationWallet->current_balance = round((float) $destinationWallet->current_balance + $delta, 2);
            $destinationWallet->save();
        }
    }
}
