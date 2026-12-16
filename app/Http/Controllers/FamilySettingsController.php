<?php

namespace App\Http\Controllers;

use App\Models\Budget;
use App\Models\Category;
use App\Models\RecurringExpense;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class FamilySettingsController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user()->load('family.users:id,family_id,name,email,role');
        $familyId = (int) $user->family_id;

        $categories = Category::forFamily($familyId)
            ->withCount(['transactions', 'budgets', 'recurringExpenses'])
            ->orderBy('type')
            ->orderBy('name')
            ->get()
            ->map(fn (Category $cat) => [
                'id' => $cat->id,
                'name' => $cat->name,
                'type' => $cat->type,
                'icon' => $cat->icon,
                'color' => $cat->color,
                'usage_count' => $cat->transactions_count + $cat->budgets_count + $cat->recurring_expenses_count,
            ])
            ->values();

        return Inertia::render('Family/Settings', [
            'family' => $user->family ? [
                'id' => $user->family->id,
                'name' => $user->family->name,
                'invite_code' => $user->family->invite_code,
                'members' => $user->family->users->map(fn ($member) => [
                    'id' => $member->id,
                    'user_id' => $member->id,
                    'name' => $member->name,
                    'email' => $member->email,
                    'role' => $member->role,
                ])->values(),
            ] : null,
            'categories' => $categories,
        ]);
    }

    public function updateFamily(Request $request): RedirectResponse
    {
        $family = $request->user()->family;

        if (! $family) {
            return redirect()->route('family.setup');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
        ], [
            'name.required' => 'Nama keluarga wajib diisi.',
            'name.max' => 'Nama keluarga maksimal 100 karakter.',
        ]);

        $family->update([
            'name' => trim($validated['name']),
        ]);

        return back()->with('status', 'Nama keluarga berhasil diperbarui.');
    }

    public function resetMemberPassword(Request $request, User $memberUser): RedirectResponse
    {
        $admin = $request->user();

        if ($admin->role !== 'admin') {
            abort(403, 'Hanya admin keluarga yang dapat mereset password anggota.');
        }

        if ((int) $memberUser->family_id !== (int) $admin->family_id) {
            abort(403);
        }

        if ((int) $memberUser->id === (int) $admin->id) {
            abort(403, 'Gunakan halaman Profil untuk mengubah password akun Anda sendiri.');
        }

        $validated = $request->validate([
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ], [
            'password.required' => 'Password baru wajib diisi.',
            'password.min' => 'Password baru minimal terdiri dari 8 karakter.',
            'password.confirmed' => 'Konfirmasi password baru tidak cocok.',
        ]);

        $memberUser->forceFill([
            'password' => Hash::make($validated['password']),
            'remember_token' => Str::random(60),
        ])->save();

        return back()->with('status', "Password akun {$memberUser->name} berhasil direset.");
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $familyId = (int) $request->user()->family_id;
        $validated = $this->validateCategory($request);

        DB::transaction(function () use ($familyId, $validated): void {
            Category::create([
                'family_id' => $familyId,
                'name' => trim($validated['name']),
                'type' => $validated['type'],
                'icon' => $validated['icon'],
                'color' => $validated['color'],
            ]);
        });

        return back()->with('status', 'Kategori baru berhasil ditambahkan.');
    }

    public function updateCategory(Request $request, Category $category): RedirectResponse
    {
        if ((int) $category->family_id !== (int) $request->user()->family_id) {
            abort(403);
        }

        $validated = $this->validateCategory($request);

        DB::transaction(function () use ($category, $validated): void {
            $category->update([
                'name' => trim($validated['name']),
                'type' => $validated['type'],
                'icon' => $validated['icon'],
                'color' => $validated['color'],
            ]);
        });

        return back()->with('status', 'Kategori berhasil diperbarui.');
    }

    public function destroyCategory(Request $request, Category $category): RedirectResponse
    {
        $familyId = (int) $request->user()->family_id;

        if ((int) $category->family_id !== $familyId) {
            abort(403);
        }

        $isUsed = Transaction::forFamily($familyId)->where('category_id', $category->id)->exists()
            || Budget::forFamily($familyId)->where('category_id', $category->id)->exists()
            || RecurringExpense::forFamily($familyId)->where('category_id', $category->id)->exists();

        if ($isUsed) {
            return back()->withErrors([
                'category' => 'Kategori yang sudah dipakai pada transaksi, anggaran, atau tagihan rutin tidak dapat dihapus.',
            ]);
        }

        $category->delete();

        return back()->with('status', 'Kategori berhasil dihapus.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validateCategory(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'type' => ['required', 'in:income,expense'],
            'icon' => ['required', 'string', 'max:40'],
            'color' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
        ], [
            'name.required' => 'Nama kategori wajib diisi.',
            'type.required' => 'Jenis kategori wajib dipilih.',
            'icon.required' => 'Pilih ikon kategori.',
            'color.regex' => 'Format warna harus berupa kode hex (contoh: #0F766E).',
        ]);
    }
}
