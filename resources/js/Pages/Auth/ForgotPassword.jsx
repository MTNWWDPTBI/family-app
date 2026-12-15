import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, KeyRound } from 'lucide-react';

export default function ForgotPassword({ status }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        invite_code: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('password.email'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Reset Password" />

            <div className="mb-5">
                <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                    Reset Password Langsung
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Masukkan email terdaftar dan kode undangan keluarga Anda untuk langsung membuat password baru tanpa perlu email verifikasi.
                </p>
            </div>

            {status && (
                <div
                    role="status"
                    className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800"
                >
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label
                        htmlFor="email"
                        className="block text-sm font-medium text-slate-900"
                    >
                        Email Terdaftar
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
                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                    {errors.email && (
                        <p role="alert" className="mt-1.5 text-sm font-medium text-red-700">
                            {errors.email}
                        </p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="invite_code"
                        className="block text-sm font-medium text-slate-900"
                    >
                        Kode Undangan Keluarga
                    </label>
                    <div className="relative mt-1.5">
                        <KeyRound
                            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                            aria-hidden="true"
                        />
                        <input
                            id="invite_code"
                            type="text"
                            name="invite_code"
                            maxLength={8}
                            value={data.invite_code}
                            autoComplete="off"
                            spellCheck="false"
                            required
                            placeholder="Contoh: AB12CD34"
                            onChange={(e) =>
                                setData(
                                    'invite_code',
                                    e.target.value
                                        .toUpperCase()
                                        .replace(/[^A-Z0-9]/g, ''),
                                )
                            }
                            className="block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-3.5 font-mono text-sm tracking-widest text-slate-900 placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                        />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600">
                        Lihat kode 8 karakter di menu Keluarga pada akun anggota keluarga Anda.
                    </p>
                    {errors.invite_code && (
                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                            {errors.invite_code}
                        </p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="password"
                        className="block text-sm font-medium text-slate-900"
                    >
                        Password Baru
                    </label>
                    <input
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        placeholder="Minimal 8 karakter"
                        onChange={(e) => setData('password', e.target.value)}
                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                    {errors.password && (
                        <p role="alert" className="mt-1.5 text-sm font-medium text-red-700">
                            {errors.password}
                        </p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="password_confirmation"
                        className="block text-sm font-medium text-slate-900"
                    >
                        Konfirmasi Password Baru
                    </label>
                    <input
                        id="password_confirmation"
                        type="password"
                        name="password_confirmation"
                        value={data.password_confirmation}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        placeholder="Ulangi password baru"
                        onChange={(e) =>
                            setData('password_confirmation', e.target.value)
                        }
                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                    {errors.password_confirmation && (
                        <p role="alert" className="mt-1.5 text-sm font-medium text-red-700">
                            {errors.password_confirmation}
                        </p>
                    )}
                </div>

                <div className="pt-2">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:bg-slate-400"
                    >
                        {processing ? 'Memproses...' : 'Simpan Password Baru'}
                    </button>
                </div>

                <div className="pt-1 text-center">
                    <Link
                        href={route('login')}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-medium text-slate-700 hover:text-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Kembali ke halaman Login</span>
                    </Link>
                </div>
            </form>
        </GuestLayout>
    );
}
