import FormErrorSummary from '@/Components/FormErrorSummary';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export default function Login({ status, canResetPassword }) {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Masuk" />

            <div className="mb-6 text-left">
                <h1 className="text-2xl font-bold tracking-tight text-[#133A34]">
                    Masuk
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                    Masuk untuk melanjutkan catatan keluarga Anda.
                </p>
            </div>

            {status && (
                <div
                    role="status"
                    className="mb-5 rounded-2xl border border-[#0F766E]/25 bg-[#DCEEE8] px-4 py-3 text-sm font-medium text-[#133A34]"
                >
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <FormErrorSummary errors={errors} />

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
                        autoFocus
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
                            autoComplete="current-password"
                            required
                            placeholder="Masukkan password Anda"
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

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <label
                        htmlFor="remember"
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-[#475569]"
                    >
                        <input
                            id="remember"
                            type="checkbox"
                            name="remember"
                            checked={data.remember}
                            onChange={(e) =>
                                setData('remember', e.target.checked)
                            }
                            className="h-4 w-4 cursor-pointer rounded border-[#133A34]/30 text-[#0F766E] focus:ring-2 focus:ring-[#0F766E]"
                        />
                        <span>Ingat saya</span>
                    </label>

                    {canResetPassword && (
                        <Link
                            href={route('password.request')}
                            className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg px-1 text-sm font-medium text-[#0F766E] transition-colors hover:text-[#133A34] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                        >
                            Lupa password?
                        </Link>
                    )}
                </div>

                <div className="pt-2">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex h-[50px] w-full cursor-pointer items-center justify-center rounded-full bg-[#133A34] px-6 text-sm font-bold text-white transition-colors hover:bg-[#0F766E] active:bg-[#0B5D57] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {processing ? 'Memproses...' : 'Masuk'}
                    </button>
                </div>
            </form>

            <p className="mt-6 text-center text-sm text-[#475569]">
                Belum punya akun?{' '}
                <Link
                    href={route('register')}
                    className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md px-1 font-semibold text-[#0F766E] transition-colors hover:text-[#133A34] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                >
                    Daftar gratis
                </Link>
            </p>
        </GuestLayout>
    );
}
