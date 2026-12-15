<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class DirectPasswordResetController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Auth/ForgotPassword', [
            'status' => session('status'),
        ]);
    }

    /**
     * @throws ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'invite_code' => ['required', 'string', 'size:8'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ], [
            'email.required' => 'Email terdaftar wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'invite_code.required' => 'Kode undangan keluarga wajib diisi.',
            'invite_code.size' => 'Kode undangan keluarga harus terdiri dari 8 karakter.',
            'password.required' => 'Password baru wajib diisi.',
            'password.min' => 'Password baru minimal terdiri dari 8 karakter.',
            'password.confirmed' => 'Konfirmasi password baru tidak cocok.',
        ]);

        $user = User::with('family')
            ->where('email', trim($validated['email']))
            ->first();

        $familyInviteCode = $user?->family?->invite_code;
        $providedCode = strtoupper(trim($validated['invite_code']));

        if (! $user || ! $familyInviteCode || ! hash_equals(strtoupper($familyInviteCode), $providedCode)) {
            throw ValidationException::withMessages([
                'email' => 'Email atau kode undangan keluarga tidak sesuai.',
            ]);
        }

        $user->forceFill([
            'password' => Hash::make($validated['password']),
            'remember_token' => Str::random(60),
        ])->save();

        return redirect()
            ->route('login')
            ->with('status', 'Password berhasil diperbarui. Silakan login dengan password baru.');
    }
}
