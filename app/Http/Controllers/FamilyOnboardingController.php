<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Family;
use App\Models\FamilyMember;
use App\Models\Wallet;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class FamilyOnboardingController extends Controller
{
    public function show(Request $request): Response|RedirectResponse
    {
        if ($request->user()->family_id !== null) {
            return redirect()->route('dashboard');
        }

        return Inertia::render('Family/Setup');
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($user->family_id !== null) {
            return redirect()->route('dashboard');
        }

        $validated = $request->validate([
            'family_name' => ['required', 'string', 'max:100'],
            'gender' => ['required', 'in:male,female'],
        ], [
            'family_name.required' => 'Nama keluarga wajib diisi.',
            'family_name.max' => 'Nama keluarga maksimal 100 karakter.',
            'gender.required' => 'Pilih jenis kelamin untuk profil kesehatan Anda.',
            'gender.in' => 'Pilihan jenis kelamin tidak valid.',
        ]);

        DB::transaction(function () use ($user, $validated): void {
            $family = Family::create([
                'name' => trim($validated['family_name']),
            ]);

            $user->forceFill([
                'family_id' => $family->id,
                'role' => 'admin',
            ])->save();

            FamilyMember::create([
                'family_id' => $family->id,
                'user_id' => $user->id,
                'name' => $user->name,
                'gender' => $validated['gender'],
            ]);

            $this->seedDefaultWallets($family->id, $user->id);
            $this->seedDefaultCategories($family->id);
        });

        return redirect()->route('dashboard')->with('status', 'Keluarga berhasil dibuat.');
    }

    public function join(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($user->family_id !== null) {
            return redirect()->route('dashboard');
        }

        $validated = $request->validate([
            'invite_code' => ['required', 'string', 'size:8'],
            'gender' => ['required', 'in:male,female'],
        ], [
            'invite_code.required' => 'Kode undangan wajib diisi.',
            'invite_code.size' => 'Kode undangan harus terdiri dari 8 karakter.',
            'gender.required' => 'Pilih jenis kelamin untuk profil kesehatan Anda.',
            'gender.in' => 'Pilihan jenis kelamin tidak valid.',
        ]);

        $code = strtoupper(trim($validated['invite_code']));
        $family = Family::where('invite_code', $code)->first();

        if (! $family) {
            throw ValidationException::withMessages([
                'invite_code' => 'Kode undangan tidak ditemukan. Periksa kembali kode dari pasangan Anda.',
            ]);
        }

        DB::transaction(function () use ($user, $family, $validated): void {
            $user->forceFill([
                'family_id' => $family->id,
                'role' => 'member',
            ])->save();

            FamilyMember::firstOrCreate(
                [
                    'family_id' => $family->id,
                    'user_id' => $user->id,
                ],
                [
                    'name' => $user->name,
                    'gender' => $validated['gender'],
                ],
            );
        });

        return redirect()->route('dashboard')->with('status', 'Berhasil bergabung ke keluarga.');
    }

    private function seedDefaultWallets(int $familyId, int $ownerUserId): void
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
                'name' => 'Tunai',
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

    private function seedDefaultCategories(int $familyId): void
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
