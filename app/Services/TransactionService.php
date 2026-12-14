<?php

namespace App\Services;

use App\Models\SavingGoal;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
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
            $destinationWalletId = $type === 'transfer' && ! empty($data['destination_wallet_id'])
                ? (int) $data['destination_wallet_id']
                : null;

            $wallets = $this->lockFamilyWallets($familyId, array_filter([$walletId, $destinationWalletId]));

            $sourceWallet = $wallets->get($walletId);
            if (! $sourceWallet) {
                throw ValidationException::withMessages([
                    'wallet_id' => 'Dompet sumber tidak ditemukan.',
                ]);
            }

            $destinationWallet = null;
            if ($type === 'transfer' && $destinationWalletId !== null) {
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
                'goal_id' => ! empty($data['goal_id']) ? (int) $data['goal_id'] : null,
                'type' => $type,
                'amount' => $amount,
                'transaction_date' => $data['transaction_date'],
                'note' => isset($data['note']) && trim((string) $data['note']) !== '' ? trim((string) $data['note']) : null,
                'attachment_path' => $data['attachment_path'] ?? null,
            ]);

            $this->applyBalanceChange($type, $amount, $sourceWallet, $destinationWallet, 1);

            if ($transaction->goal_id && empty($data['skip_goal_sync'])) {
                $this->adjustGoalAmount($familyId, (int) $transaction->goal_id, $amount);
            }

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

            $oldAmount = round((float) $transaction->amount, 2);
            $oldGoalId = $transaction->goal_id ? (int) $transaction->goal_id : null;

            $newType = (string) $data['type'];
            $newAmount = round((float) $data['amount'], 2);
            $newWalletId = (int) $data['wallet_id'];
            $newDestinationWalletId = $newType === 'transfer' && ! empty($data['destination_wallet_id'])
                ? (int) $data['destination_wallet_id']
                : null;
            $newGoalId = array_key_exists('goal_id', $data)
                ? (! empty($data['goal_id']) ? (int) $data['goal_id'] : null)
                : $oldGoalId;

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
                    $oldAmount,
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
            if ($newType === 'transfer' && $newDestinationWalletId !== null) {
                $newDestination = $wallets->get($newDestinationWalletId);
                if (! $newDestination) {
                    throw ValidationException::withMessages([
                        'destination_wallet_id' => 'Dompet tujuan tidak ditemukan.',
                    ]);
                }
            }

            $updatePayload = [
                'wallet_id' => $newWalletId,
                'destination_wallet_id' => $newDestinationWalletId,
                'category_id' => $newType === 'transfer' ? null : (int) $data['category_id'],
                'goal_id' => $newGoalId,
                'type' => $newType,
                'amount' => $newAmount,
                'transaction_date' => $data['transaction_date'],
                'note' => isset($data['note']) && trim((string) $data['note']) !== '' ? trim((string) $data['note']) : null,
            ];

            if (array_key_exists('attachment_path', $data)) {
                $updatePayload['attachment_path'] = $data['attachment_path'];
            }

            $transaction->update($updatePayload);

            $this->applyBalanceChange($newType, $newAmount, $newSource, $newDestination, 1);

            if ($oldGoalId && $oldGoalId === $newGoalId) {
                $diff = round($newAmount - $oldAmount, 2);
                if ($diff !== 0.0) {
                    $this->adjustGoalAmount($familyId, $oldGoalId, $diff);
                }
            } else {
                if ($oldGoalId) {
                    $this->adjustGoalAmount($familyId, $oldGoalId, -$oldAmount);
                }
                if ($newGoalId) {
                    $this->adjustGoalAmount($familyId, $newGoalId, $newAmount);
                }
            }

            return $transaction->fresh();
        });
    }

    public function delete(User $user, Transaction $transaction): void
    {
        $attachmentPath = $transaction->attachment_path;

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

            if ($transaction->goal_id) {
                $this->adjustGoalAmount($familyId, (int) $transaction->goal_id, -(float) $transaction->amount);
            }

            $transaction->delete();
        });

        if ($attachmentPath && Storage::disk('public')->exists($attachmentPath)) {
            Storage::disk('public')->delete($attachmentPath);
        }
    }

    private function adjustGoalAmount(int $familyId, int $goalId, float $delta): void
    {
        $goal = SavingGoal::forFamily($familyId)
            ->whereKey($goalId)
            ->lockForUpdate()
            ->first();

        if (! $goal) {
            return;
        }

        $nextAmount = max(0.0, round((float) $goal->current_amount + $delta, 2));
        $nextStatus = $goal->status;

        if ($nextStatus !== 'cancelled') {
            $nextStatus = $nextAmount >= (float) $goal->target_amount ? 'achieved' : 'in_progress';
        }

        $goal->update([
            'current_amount' => $nextAmount,
            'status' => $nextStatus,
        ]);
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
