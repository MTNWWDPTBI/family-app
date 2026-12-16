import FormErrorSummary from '@/Components/FormErrorSummary';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const {
        data,
        setData,
        post,
        processing,
        errors,
        reset,
        clearErrors,
        transform,
    } = useForm({
        registration_mode: 'create',
        name: '',
        email: '',
        family_name: '',
        invite_code: '',
        password: '',
        password_confirmation: '',
    });

    const isCreateMode = data.registration_mode === 'create';

    const handleModeChange = (nextMode) => {
        if (nextMode === data.registration_mode) return;

        clearErrors('family_name', 'invite_code', 'registration_mode');
        setData((prev) => ({
            ...prev,
            registration_mode: nextMode,
            family_name: nextMode === 'create' ? prev.family_name : '',
            invite_code: nextMode === 'join' ? prev.invite_code : '',
        }));
    };

    const submit = (e) => {
        e.preventDefault();

        transform((payload) => {
            const cleaned = {
                registration_mode: payload.registration_mode,
                name: payload.name,
                email: payload.email,
                password: payload.password,
                password_confirmation: payload.password_confirmation,
            };

            if (payload.registration_mode === 'create') {
                cleaned.family_name = payload.family_name;
            } else {
                cleaned.invite_code = payload.invite_code.toUpperCase().trim();
            }

            return cleaned;
        });

        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Daftar Akun" />

            <div className="mb-5 text-left">
                <h1 className="text-2xl font-bold tracking-tight text-[#133A34]">
                    Daftar Akun
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                    Buat akun gratis dan mulai kelola urusan keluarga.
                </p>
            </div>

            <form onSubmit={submit} className="space-y-4">
                <FormErrorSummary errors={errors} />

                {/* 1. Tab Toggle Pil 2 Pilihan */}
                <div
                    role="tablist"
                    aria-label="Pilih cara pendaftaran keluarga"
                    className="grid grid-cols-2 gap-1 rounded-full bg-[#F3F2EC] p-1"
                >
                    <button
                        type="button"
                        role="tab"
                        id="tab-register-create"
                        aria-selected={isCreateMode}
                        onClick={() => handleModeChange('create')}
                        className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F766E] sm:text-sm ${
                            isCreateMode
                                ? 'bg-[#133A34] text-white shadow-sm'
                                : 'text-[#133A34] hover:bg-white/70'
                        }`}
                    >
                        Buat Keluarga Baru
                    </button>
                    <button
                        type="button"
                        role="tab"
                        id="tab-register-join"
                        aria-selected={!isCreateMode}
                        onClick={() => handleModeChange('join')}
                        className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F766E] sm:text-sm ${
                            !isCreateMode
                                ? 'bg-[#133A34] text-white shadow-sm'
                                : 'text-[#133A34] hover:bg-white/70'
                        }`}
                    >
                        Gabung Keluarga
                    </button>
                </div>

                {/* 2. Nama Lengkap */}
                <div>
                    <label
                        htmlFor="name"
                        className="mb-1.5 block text-sm font-medium text-[#133A34]"
                    >
                        Nama Lengkap
                    </label>
                    <input
                        id="name"
                        type="text"
                        name="name"
                        value={data.name}
                        autoComplete="name"
                        autoFocus
                        required
                        placeholder="Contoh: Budi Santoso"
                        onChange={(e) => setData('name', e.target.value)}
                        className="block min-h-[48px] w-full rounded-full border border-transparent bg-[#F3F2EC] px-5 py-3 text-sm text-[#133A34] placeholder:text-[#475569]/70 transition-colors focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                    {errors.name && (
                        <p
                            role="alert"
                            className="mt-1.5 px-2 text-xs font-medium text-red-700"
                        >
                            {errors.name}
                        </p>
                    )}
                </div>

                {/* 3. Email */}
                <div>
                    <label
                        htmlFor="email"
                        className="mb-1.5 block text-sm font-medium text-[#133A34]"
                    >
                        Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        autoComplete="username"
                        required
                        placeholder="nama@email.com"
                        onChange={(e) => setData('email', e.target.value)}
                        className="block min-h-[48px] w-full rounded-full border border-transparent bg-[#F3F2EC] px-5 py-3 text-sm text-[#133A34] placeholder:text-[#475569]/70 transition-colors focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                    {errors.email && (
                        <p
                            role="alert"
                            className="mt-1.5 px-2 text-xs font-medium text-red-700"
                        >
                            {errors.email}
                        </p>
                    )}
                </div>

                {/* 4. Nama Keluarga ATAU Kode Undangan Keluarga */}
                {isCreateMode ? (
                    <div>
                        <label
                            htmlFor="family_name"
                            className="mb-1.5 block text-sm font-medium text-[#133A34]"
                        >
                            Nama Keluarga
                        </label>
                        <input
                            id="family_name"
                            type="text"
                            name="family_name"
                            value={data.family_name}
                            autoComplete="organization"
                            required
                            placeholder="Contoh: Keluarga Budi"
                            onChange={(e) =>
                                setData('family_name', e.target.value)
                            }
                            className="block min-h-[48px] w-full rounded-full border border-transparent bg-[#F3F2EC] px-5 py-3 text-sm text-[#133A34] placeholder:text-[#475569]/70 transition-colors focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                        />
                        {errors.family_name && (
                            <p
                                role="alert"
                                className="mt-1.5 px-2 text-xs font-medium text-red-700"
                            >
                                {errors.family_name}
                            </p>
                        )}
                    </div>
                ) : (
                    <div>
                        <label
                            htmlFor="invite_code"
                            className="mb-1.5 block text-sm font-medium text-[#133A34]"
                        >
                            Kode Undangan Keluarga
                        </label>
                        <input
                            id="invite_code"
                            type="text"
                            name="invite_code"
                            maxLength={8}
                            value={data.invite_code}
                            autoComplete="off"
                            spellCheck="false"
                            required
                            placeholder="Masukkan 8 karakter kode"
                            onChange={(e) =>
                                setData(
                                    'invite_code',
                                    e.target.value
                                        .toUpperCase()
                                        .replace(/[^A-Z0-9]/g, ''),
                                )
                            }
                            className={`block min-h-[48px] w-full rounded-full border border-transparent bg-[#F3F2EC] px-5 py-3 text-sm text-[#133A34] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#475569]/70 transition-colors focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] ${
                                data.invite_code
                                    ? 'font-mono font-semibold tracking-[0.18em]'
                                    : ''
                            }`}
                        />
                        <p className="mt-1.5 px-2 text-xs text-[#475569]">
                            Minta kode undangan 8 karakter dari admin keluarga Anda.
                        </p>
                        {errors.invite_code && (
                            <p
                                role="alert"
                                className="mt-1 px-2 text-xs font-medium text-red-700"
                            >
                                {errors.invite_code}
                            </p>
                        )}
                    </div>
                )}

                {/* 5. Password */}
                <div>
                    <label
                        htmlFor="password"
                        className="mb-1.5 block text-sm font-medium text-[#133A34]"
                    >
                        Password
                    </label>
                    <div className="relative">
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            value={data.password}
                            autoComplete="new-password"
                            required
                            placeholder="Minimal 8 karakter"
                            onChange={(e) =>
                                setData('password', e.target.value)
                            }
                            className="block min-h-[48px] w-full rounded-full border border-transparent bg-[#F3F2EC] py-3 pl-5 pr-12 text-sm text-[#133A34] placeholder:text-[#475569]/70 transition-colors focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={
                                showPassword
                                    ? 'Sembunyikan password'
                                    : 'Tampilkan password'
                            }
                            aria-pressed={showPassword}
                            className="absolute right-1.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#475569] transition-colors hover:bg-[#133A34]/10 hover:text-[#133A34] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F766E]"
                        >
                            {showPassword ? (
                                <EyeOff
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            ) : (
                                <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                        </button>
                    </div>
                    {errors.password && (
                        <p
                            role="alert"
                            className="mt-1.5 px-2 text-xs font-medium text-red-700"
                        >
                            {errors.password}
                        </p>
                    )}
                </div>

                {/* 6. Konfirmasi Password */}
                <div>
                    <label
                        htmlFor="password_confirmation"
                        className="mb-1.5 block text-sm font-medium text-[#133A34]"
                    >
                        Konfirmasi Password
                    </label>
                    <div className="relative">
                        <input
                            id="password_confirmation"
                            type={showConfirmPassword ? 'text' : 'password'}
                            name="password_confirmation"
                            value={data.password_confirmation}
                            autoComplete="new-password"
                            required
                            placeholder="Ulangi password Anda"
                            onChange={(e) =>
                                setData('password_confirmation', e.target.value)
                            }
                            className="block min-h-[48px] w-full rounded-full border border-transparent bg-[#F3F2EC] py-3 pl-5 pr-12 text-sm text-[#133A34] placeholder:text-[#475569]/70 transition-colors focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                        />
                        <button
                            type="button"
                            onClick={() =>
                                setShowConfirmPassword((prev) => !prev)
                            }
                            aria-label={
                                showConfirmPassword
                                    ? 'Sembunyikan konfirmasi password'
                                    : 'Tampilkan konfirmasi password'
                            }
                            aria-pressed={showConfirmPassword}
                            className="absolute right-1.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#475569] transition-colors hover:bg-[#133A34]/10 hover:text-[#133A34] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F766E]"
                        >
                            {showConfirmPassword ? (
                                <EyeOff
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            ) : (
                                <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                        </button>
                    </div>
                    {errors.password_confirmation && (
                        <p
                            role="alert"
                            className="mt-1.5 px-2 text-xs font-medium text-red-700"
                        >
                            {errors.password_confirmation}
                        </p>
                    )}
                </div>

                <div className="pt-2">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex h-[50px] w-full cursor-pointer items-center justify-center rounded-full bg-[#133A34] px-6 text-sm font-bold text-white transition-colors hover:bg-[#0F766E] active:bg-[#0B5D57] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {processing ? 'Memproses...' : 'Daftar Sekarang'}
                    </button>
                </div>
            </form>

            <p className="mt-6 text-center text-sm text-[#475569]">
                Sudah punya akun?{' '}
                <Link
                    href={route('login')}
                    className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md px-1 font-semibold text-[#0F766E] transition-colors hover:text-[#133A34] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                >
                    Masuk
                </Link>
            </p>
        </GuestLayout>
    );
}
