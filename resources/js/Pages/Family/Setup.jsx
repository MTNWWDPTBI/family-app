import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { Home, KeyRound, LogOut, UserPlus } from 'lucide-react';
import { useState } from 'react';

export default function Setup() {
    const { auth } = usePage().props;
    const [mode, setMode] = useState('create');

    const createForm = useForm({
        family_name: '',
        gender: 'male',
    });

    const joinForm = useForm({
        invite_code: '',
        gender: 'female',
    });

    const handleCreateSubmit = (e) => {
        e.preventDefault();
        createForm.post(route('family.store'));
    };

    const handleJoinSubmit = (e) => {
        e.preventDefault();
        joinForm.post(route('family.join'));
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Head title="Pengaturan Keluarga" />

            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3 sm:px-6">
                    <span className="text-base font-semibold tracking-tight text-slate-900">
                        Family Apps
                    </span>
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        <span>Keluar</span>
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-lg px-4 py-6 pb-16 sm:px-6 sm:py-10">
                <div className="mb-6">
                    <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                        Siapkan Ruang Keluarga Anda
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        Halo, {auth.user.name}. Buat keluarga baru untuk mulai mencatat keuangan dan kesehatan bersama, atau gabung dengan kode undangan dari pasangan Anda.
                    </p>
                </div>

                <div
                    role="tablist"
                    aria-label="Pilihan pengaturan keluarga"
                    className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-1.5"
                >
                    <button
                        type="button"
                        role="tab"
                        id="tab-create"
                        aria-selected={mode === 'create'}
                        aria-controls="panel-create"
                        onClick={() => setMode('create')}
                        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                            mode === 'create'
                                ? 'bg-teal-700 text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                        }`}
                    >
                        <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Buat Keluarga</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        id="tab-join"
                        aria-selected={mode === 'join'}
                        aria-controls="panel-join"
                        onClick={() => setMode('join')}
                        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                            mode === 'join'
                                ? 'bg-teal-700 text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                        }`}
                    >
                        <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Gabung Keluarga</span>
                    </button>
                </div>

                {mode === 'create' ? (
                    <section
                        id="panel-create"
                        role="tabpanel"
                        aria-labelledby="tab-create"
                        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                    >
                        <form onSubmit={handleCreateSubmit} className="space-y-5">
                            <div>
                                <label
                                    htmlFor="family_name"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Nama Keluarga
                                </label>
                                <input
                                    id="family_name"
                                    type="text"
                                    value={createForm.data.family_name}
                                    onChange={(e) =>
                                        createForm.setData('family_name', e.target.value)
                                    }
                                    placeholder="Contoh: Keluarga Pratama"
                                    autoComplete="organization"
                                    required
                                    className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                />
                                {createForm.errors.family_name && (
                                    <p
                                        role="alert"
                                        className="mt-1.5 text-sm font-medium text-red-700"
                                    >
                                        {createForm.errors.family_name}
                                    </p>
                                )}
                            </div>

                            <fieldset>
                                <legend className="block text-sm font-medium text-slate-900">
                                    Jenis Kelamin (Profil Kesehatan Anda)
                                </legend>
                                <div className="mt-2 grid grid-cols-2 gap-3">
                                    {[
                                        { value: 'male', label: 'Laki-laki' },
                                        { value: 'female', label: 'Perempuan' },
                                    ].map((option) => (
                                        <label
                                            key={option.value}
                                            className={`flex min-h-[44px] items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                                                createForm.data.gender === option.value
                                                    ? 'border-teal-700 bg-teal-50 text-teal-900'
                                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="create_gender"
                                                value={option.value}
                                                checked={createForm.data.gender === option.value}
                                                onChange={(e) =>
                                                    createForm.setData('gender', e.target.value)
                                                }
                                                className="h-4 w-4 border-slate-400 text-teal-700 focus:ring-teal-700"
                                            />
                                            <span>{option.label}</span>
                                        </label>
                                    ))}
                                </div>
                                {createForm.errors.gender && (
                                    <p
                                        role="alert"
                                        className="mt-1.5 text-sm font-medium text-red-700"
                                    >
                                        {createForm.errors.gender}
                                    </p>
                                )}
                            </fieldset>

                            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                                <p className="font-medium text-slate-900">
                                    Disiapkan otomatis saat keluarga dibuat:
                                </p>
                                <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600">
                                    <li>Kode undangan 8 karakter untuk pasangan Anda</li>
                                    <li>Profil anggota keluarga atas nama {auth.user.name}</li>
                                    <li>3 dompet awal: Rekening Utama, Tabungan, dan Tunai</li>
                                    <li>Kategori pemasukan dan pengeluaran standar Indonesia</li>
                                </ul>
                            </div>

                            <button
                                type="submit"
                                disabled={createForm.processing}
                                className="inline-flex min-h-[48px] w-full items-center justify-center rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:bg-slate-400"
                            >
                                {createForm.processing
                                    ? 'Menyiapkan keluarga...'
                                    : 'Buat Keluarga & Lanjutkan'}
                            </button>
                        </form>
                    </section>
                ) : (
                    <section
                        id="panel-join"
                        role="tabpanel"
                        aria-labelledby="tab-join"
                        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                    >
                        <form onSubmit={handleJoinSubmit} className="space-y-5">
                            <div>
                                <label
                                    htmlFor="invite_code"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Kode Undangan Keluarga (8 Karakter)
                                </label>
                                <div className="relative mt-1.5">
                                    <KeyRound
                                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                                        aria-hidden="true"
                                    />
                                    <input
                                        id="invite_code"
                                        type="text"
                                        maxLength={8}
                                        value={joinForm.data.invite_code}
                                        onChange={(e) =>
                                            joinForm.setData(
                                                'invite_code',
                                                e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                                            )
                                        }
                                        placeholder="Contoh: AB12CD34"
                                        autoComplete="off"
                                        spellCheck="false"
                                        required
                                        className="block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 font-mono text-base tracking-widest text-slate-900 placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                </div>
                                <p className="mt-1.5 text-xs text-slate-600">
                                    Minta kode 8 karakter dari halaman Profil akun pasangan yang sudah membuat keluarga.
                                </p>
                                {joinForm.errors.invite_code && (
                                    <p
                                        role="alert"
                                        className="mt-1.5 text-sm font-medium text-red-700"
                                    >
                                        {joinForm.errors.invite_code}
                                    </p>
                                )}
                            </div>

                            <fieldset>
                                <legend className="block text-sm font-medium text-slate-900">
                                    Jenis Kelamin (Profil Kesehatan Anda)
                                </legend>
                                <div className="mt-2 grid grid-cols-2 gap-3">
                                    {[
                                        { value: 'male', label: 'Laki-laki' },
                                        { value: 'female', label: 'Perempuan' },
                                    ].map((option) => (
                                        <label
                                            key={option.value}
                                            className={`flex min-h-[44px] items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                                                joinForm.data.gender === option.value
                                                    ? 'border-teal-700 bg-teal-50 text-teal-900'
                                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="join_gender"
                                                value={option.value}
                                                checked={joinForm.data.gender === option.value}
                                                onChange={(e) =>
                                                    joinForm.setData('gender', e.target.value)
                                                }
                                                className="h-4 w-4 border-slate-400 text-teal-700 focus:ring-teal-700"
                                            />
                                            <span>{option.label}</span>
                                        </label>
                                    ))}
                                </div>
                                {joinForm.errors.gender && (
                                    <p
                                        role="alert"
                                        className="mt-1.5 text-sm font-medium text-red-700"
                                    >
                                        {joinForm.errors.gender}
                                    </p>
                                )}
                            </fieldset>

                            <button
                                type="submit"
                                disabled={joinForm.processing}
                                className="inline-flex min-h-[48px] w-full items-center justify-center rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:bg-slate-400"
                            >
                                {joinForm.processing
                                    ? 'Memeriksa kode...'
                                    : 'Gabung ke Keluarga'}
                            </button>
                        </form>
                    </section>
                )}
            </main>
        </div>
    );
}
