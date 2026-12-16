<?php

namespace App\Http\Controllers;

use App\Models\Family;
use App\Models\FamilyMember;
use App\Services\FamilySetupService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class FamilyOnboardingController extends Controller
{
    public function __construct(
        private readonly FamilySetupService $familySetupService
    ) {}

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

        $this->familySetupService->initializeFamilyForUser(
            user: $user,
            familyName: $validated['family_name'],
            gender: $validated['gender'],
            cashWalletName: 'Tunai',
        );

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
}
