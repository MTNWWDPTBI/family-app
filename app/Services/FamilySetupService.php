<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Family;
use App\Models\FamilyMember;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Support\Facades\DB;

class FamilySetupService
{
    /**
     * Create a new family, attach the user as admin, create their initial health profile,
     * and seed default wallets and standard Indonesian categories atomically.
     */
    public function initializeFamilyForUser(
        User $user,
        string $familyName,
        string $gender = 'male',
        string $cashWalletName = 'Tunai',
    ): Family {
        return DB::transaction(function () use ($user, $familyName, $gender, $cashWalletName): Family {
            $family = Family::create([
                'name' => trim($familyName),
            ]);

            $user->forceFill([
                'family_id' => $family->id,
                'role' => 'admin',
            ])->save();

            FamilyMember::firstOrCreate(
                [
                    'family_id' => $family->id,
                    'user_id' => $user->id,
                ],
                [
                    'name' => $user->name,
                    'gender' => in_array($gender, ['male', 'female'], true) ? $gender : 'male',
                ],
            );

            $this->seedDefaultWallets($family->id, $user->id, $cashWalletName);
            $this->seedDefaultCategories($family->id);

            return $family;
        });
    }

    public function seedDefaultWallets(int $familyId, int $ownerUserId, string $cashWalletName = 'Tunai'): void
    {
        $defaultWallets = [
            [
                'family_id' => $familyId,
                'owner_user_id' => $ownerUserId,
                'name' => 'Rekening Utama',
                'type' => 'bank',
                'initial_balance' => 0,
                'current_balance' => 0,
                'is_active' => true,
            ],
            [
                'family_id' => $familyId,
                'owner_user_id' => null,
                'name' => 'Tabungan',
                'type' => 'saving',
                'initial_balance' => 0,
                'current_balance' => 0,
                'is_active' => true,
            ],
            [
                'family_id' => $familyId,
                'owner_user_id' => $ownerUserId,
                'name' => $cashWalletName,
                'type' => 'cash',
                'initial_balance' => 0,
                'current_balance' => 0,
                'is_active' => true,
            ],
        ];

        foreach ($defaultWallets as $wallet) {
            Wallet::create($wallet);
        }
    }

    public function seedDefaultCategories(int $familyId): void
    {
        $defaultCategories = [
            // Pemasukan
            ['name' => 'Gaji', 'type' => 'income', 'icon' => 'briefcase', 'color' => '#0F766E'],
            ['name' => 'Bonus & THR', 'type' => 'income', 'icon' => 'gift', 'color' => '#059669'],
            ['name' => 'Usaha & Sampingan', 'type' => 'income', 'icon' => 'store', 'color' => '#0284C7'],
            ['name' => 'Investasi & Dividen', 'type' => 'income', 'icon' => 'trending-up', 'color' => '#2563EB'],
            ['name' => 'Pemasukan Lainnya', 'type' => 'income', 'icon' => 'plus-circle', 'color' => '#475569'],

            // Pengeluaran
            ['name' => 'Belanja Harian & Dapur', 'type' => 'expense', 'icon' => 'shopping-basket', 'color' => '#D97706'],
            ['name' => 'Makan & Minum', 'type' => 'expense', 'icon' => 'utensils', 'color' => '#EA580C'],
            ['name' => 'Listrik & Air', 'type' => 'expense', 'icon' => 'zap', 'color' => '#CA8A04'],
            ['name' => 'Internet & Pulsa', 'type' => 'expense', 'icon' => 'wifi', 'color' => '#0284C7'],
            ['name' => 'Transportasi & Bensin', 'type' => 'expense', 'icon' => 'car', 'color' => '#4F46E5'],
            ['name' => 'Kesehatan & Obat', 'type' => 'expense', 'icon' => 'heart-pulse', 'color' => '#DC2626'],
            ['name' => 'Pendidikan & Anak', 'type' => 'expense', 'icon' => 'graduation-cap', 'color' => '#7C3AED'],
            ['name' => 'Cicilan & Tagihan', 'type' => 'expense', 'icon' => 'credit-card', 'color' => '#BE123C'],
            ['name' => 'Rumah Tangga', 'type' => 'expense', 'icon' => 'home', 'color' => '#0D9488'],
            ['name' => 'Sedekah & Sosial', 'type' => 'expense', 'icon' => 'hand-heart', 'color' => '#16A34A'],
            ['name' => 'Pengeluaran Lainnya', 'type' => 'expense', 'icon' => 'receipt', 'color' => '#64748B'],
        ];

        foreach ($defaultCategories as $category) {
            Category::create([
                'family_id' => $familyId,
                ...$category,
            ]);
        }
    }
}
