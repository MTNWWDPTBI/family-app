<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Family;
use App\Models\FamilyMember;
use App\Models\User;
use App\Services\FamilySetupService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class RegisteredUserController extends Controller
{
    public function __construct(
        private readonly FamilySetupService $familySetupService
    ) {}

    /**
     * Display the registration view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/Register');
    }

    /**
     * Handle an incoming registration request.
     *
     * @throws ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $mode = $request->input('registration_mode', 'create');
        $mergePayload = ['registration_mode' => $mode];

        if ($mode === 'join' && $request->has('invite_code')) {
            $mergePayload['invite_code'] = Str::upper(trim((string) $request->input('invite_code')));
        }

        if ($mode === 'create' && $request->has('family_name')) {
            $mergePayload['family_name'] = trim((string) $request->input('family_name'));
        }

        $request->merge($mergePayload);

        $validated = $request->validate([
            'registration_mode' => ['required', 'in:create,join'],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:'.User::class],
            'family_name' => [
                Rule::requiredIf($mode === 'create'),
                'nullable',
                'string',
                'max:255',
            ],
            'invite_code' => [
                Rule::requiredIf($mode === 'join'),
                'nullable',
                'string',
                'size:8',
            ],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'gender' => ['nullable', 'in:male,female'],
        ], [
            'registration_mode.in' => 'Pilihan mode pendaftaran tidak valid.',
            'name.required' => 'Nama lengkap wajib diisi.',
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Email ini sudah terdaftar. Silakan masuk menggunakan akun Anda.',
            'family_name.required' => 'Nama keluarga wajib diisi.',
            'family_name.max' => 'Nama keluarga maksimal 255 karakter.',
            'invite_code.required' => 'Kode undangan keluarga wajib diisi.',
            'invite_code.size' => 'Kode undangan keluarga harus terdiri dari 8 karakter.',
            'password.required' => 'Password wajib diisi.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
        ]);

        $user = DB::transaction(function () use ($validated): User {
            $name = trim($validated['name']);
            $gender = $validated['gender'] ?? 'male';

            if ($validated['registration_mode'] === 'join') {
                $normalizedCode = Str::upper(trim((string) $validated['invite_code']));

                $family = Family::whereRaw('UPPER(invite_code) = ?', [$normalizedCode])->first();

                if (! $family) {
                    throw ValidationException::withMessages([
                        'invite_code' => 'Kode undangan keluarga tidak ditemukan. Periksa kembali kode 8 karakter Anda.',
                    ]);
                }

                $user = User::create([
                    'family_id' => $family->id,
                    'role' => 'member',
                    'name' => $name,
                    'email' => $validated['email'],
                    'password' => Hash::make($validated['password']),
                ]);

                FamilyMember::create([
                    'family_id' => $family->id,
                    'user_id' => $user->id,
                    'name' => $user->name,
                    'gender' => $gender,
                ]);

                return $user;
            }

            $user = User::create([
                'name' => $name,
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
            ]);

            $this->familySetupService->initializeFamilyForUser(
                user: $user,
                familyName: trim((string) $validated['family_name']),
                gender: $gender,
                cashWalletName: 'Dompet Tunai',
            );

            return $user->fresh();
        });

        event(new Registered($user));

        Auth::login($user);

        return redirect(route('dashboard', absolute: false));
    }
}
