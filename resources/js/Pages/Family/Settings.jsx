import CategoryIcon, { CATEGORY_ICON_OPTIONS } from '@/Components/CategoryIcon';
import FormErrorSummary from '@/Components/FormErrorSummary';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Check,
    Copy,
    KeyRound,
    Pencil,
    Plus,
    Trash2,
    UserCog,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

const COLOR_PRESETS = [
    '#0F766E',
    '#059669',
    '#16A34A',
    '#0284C7',
    '#2563EB',
    '#4F46E5',
    '#7C3AED',
    '#D97706',
    '#EA580C',
    '#CA8A04',
    '#DC2626',
    '#BE123C',
    '#475569',
    '#334155',
];

export default function FamilySettings({ family, categories = [] }) {
    const { auth, errors: pageErrors } = usePage().props;
    const isAdmin = auth.user?.role === 'admin';

    const [copied, setCopied] = useState(false);
    const [activeCatTab, setActiveCatTab] = useState('expense');
    const [catModalOpen, setCatModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [resetTarget, setResetTarget] = useState(null);

    const familyForm = useForm({
        name: family?.name || '',
    });

    const resetPasswordForm = useForm({
        password: '',
        password_confirmation: '',
    });

    const catForm = useForm({
        name: '',
        type: 'expense',
        icon: 'shopping-basket',
        color: '#0F766E',
    });

    useEffect(() => {
        if (!catModalOpen && !resetTarget) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setCatModalOpen(false);
                setResetTarget(null);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [catModalOpen, resetTarget]);

    const openResetPasswordModal = (member) => {
        resetPasswordForm.clearErrors();
        resetPasswordForm.reset();
        setResetTarget(member);
    };

    const handleResetPasswordSubmit = (e) => {
        e.preventDefault();
        if (!resetTarget) return;

        resetPasswordForm.post(
            route('family.members.reset-password', resetTarget.id),
            {
                preserveScroll: true,
                onSuccess: () => {
                    resetPasswordForm.reset();
                    setResetTarget(null);
                },
            },
        );
    };

    const filteredCategories = useMemo(
        () => categories.filter((c) => c.type === activeCatTab),
        [categories, activeCatTab],
    );

    const handleCopyInvite = async () => {
        if (!family?.invite_code) return;

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(family.invite_code);
            } else {
                const input = document.createElement('input');
                input.value = family.invite_code;
                document.body.appendChild(input);
                input.select();
                document.execCommand('copy');
                document.body.removeChild(input);
            }
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2200);
        } catch {
            setCopied(false);
        }
    };

    const handleFamilyUpdate = (e) => {
        e.preventDefault();
        familyForm.patch(route('family.settings.update'), {
            preserveScroll: true,
        });
    };

    const openCreateCategory = () => {
        catForm.clearErrors();
        setEditingCategory(null);
        catForm.setData({
            name: '',
            type: activeCatTab,
            icon: activeCatTab === 'income' ? 'briefcase' : 'shopping-basket',
            color: activeCatTab === 'income' ? '#059669' : '#0F766E',
        });
        setCatModalOpen(true);
    };

    const openEditCategory = (cat) => {
        catForm.clearErrors();
        setEditingCategory(cat);
        catForm.setData({
            name: cat.name,
            type: cat.type,
            icon: cat.icon || 'tag',
            color: cat.color || '#0F766E',
        });
        setCatModalOpen(true);
    };

    const handleCategorySubmit = (e) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                catForm.reset();
                setCatModalOpen(false);
            },
        };

        if (editingCategory) {
            catForm.patch(
                route('family.categories.update', editingCategory.id),
                options,
            );
        } else {
            catForm.post(route('family.categories.store'), options);
        }
    };

    const handleDeleteCategory = (cat) => {
        if (
            !window.confirm(
                `Hapus kategori "${cat.name}"? Kategori yang sudah dipakai transaksi tidak dapat dihapus.`,
            )
        ) {
            return;
        }

        router.delete(route('family.categories.destroy', cat.id), {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                            Pengaturan Keluarga & Kategori
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Bagikan kode undangan keluarga dan atur kategori pemasukan maupun pengeluaran.
                        </p>
                    </div>
                    <Link
                        href={route('profile.edit')}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <UserCog className="h-4 w-4 text-teal-700" aria-hidden="true" />
                        <span>Profil & Password Akun</span>
                    </Link>
                </div>
            }
        >
            <Head title="Pengaturan Keluarga" />

            <div className="space-y-6">
                {pageErrors?.category && (
                    <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
                    >
                        {pageErrors.category}
                    </div>
                )}

                {/* 1. Kode Undangan & Identitas Keluarga */}
                {family && (
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            {/* Invite Code Block */}
                            <div>
                                <h2 className="text-base font-semibold text-slate-900">
                                    Kode Undangan Keluarga
                                </h2>
                                <p className="mt-1 text-sm text-slate-600">
                                    Bagikan kode 8 karakter ini agar pasangan atau anggota keluarga lain dapat bergabung ke ruang keluarga yang sama.
                                </p>

                                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                                    <div className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2 font-mono text-xl font-bold tracking-[0.22em] text-teal-950 select-all sm:justify-start">
                                        {family.invite_code}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleCopyInvite}
                                        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                    >
                                        {copied ? (
                                            <>
                                                <Check
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                                <span>Kode Tersalin</span>
                                            </>
                                        ) : (
                                            <>
                                                <Copy
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                                <span>Salin Kode</span>
                                            </>
                                        )}
                                    </button>
                                </div>

                                <form
                                    onSubmit={handleFamilyUpdate}
                                    className="mt-5 border-t border-slate-200 pt-5"
                                >
                                    <label
                                        htmlFor="settings-family-name"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Nama Keluarga
                                    </label>
                                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                                        <input
                                            id="settings-family-name"
                                            type="text"
                                            value={familyForm.data.name}
                                            onChange={(e) =>
                                                familyForm.setData('name', e.target.value)
                                            }
                                            required
                                            className="min-h-[44px] flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                        />
                                        <button
                                            type="submit"
                                            disabled={familyForm.processing}
                                            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                                        >
                                            {familyForm.processing
                                                ? 'Menyimpan...'
                                                : 'Simpan Nama'}
                                        </button>
                                    </div>
                                    {familyForm.errors.name && (
                                        <p
                                            role="alert"
                                            className="mt-1 text-sm font-medium text-red-700"
                                        >
                                            {familyForm.errors.name}
                                        </p>
                                    )}
                                </form>
                            </div>

                            {/* Connected Accounts */}
                            <div>
                                <div className="flex items-center gap-2">
                                    <Users
                                        className="h-4 w-4 text-teal-700"
                                        aria-hidden="true"
                                    />
                                    <h2 className="text-base font-semibold text-slate-900">
                                        Akun Tergabung ({family.members.length})
                                    </h2>
                                </div>
                                <p className="mt-1 text-sm text-slate-600">
                                    Semua akun berikut berbagi data keuangan, utilitas, dan kesehatan keluarga ini.
                                </p>

                                <ul className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50">
                                    {family.members.map((member) => {
                                        const canResetPassword =
                                            isAdmin &&
                                            member.user_id !== null &&
                                            member.id !== auth.user?.id;

                                        return (
                                            <li
                                                key={member.id}
                                                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                                            >
                                                <div className="min-w-0">
                                                    <p className="truncate font-semibold text-slate-900">
                                                        {member.name}
                                                    </p>
                                                    <p className="truncate text-xs text-slate-600">
                                                        {member.email}
                                                    </p>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-2">
                                                    <span className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                                        {member.role === 'admin'
                                                            ? 'Admin'
                                                            : 'Anggota'}
                                                    </span>

                                                    {canResetPassword && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openResetPasswordModal(
                                                                    member,
                                                                )
                                                            }
                                                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                                        >
                                                            <KeyRound
                                                                className="h-3.5 w-3.5 text-teal-700"
                                                                aria-hidden="true"
                                                            />
                                                            <span>Reset Password</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        </div>
                    </section>
                )}

                {/* 2. Pengelolaan Kategori Pemasukan & Pengeluaran */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900">
                                Kelola Kategori Keuangan
                            </h2>
                            <p className="mt-0.5 text-sm text-slate-600">
                                Sesuaikan nama, ikon, dan warna kategori untuk pencatatan & grafik keluarga.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={openCreateCategory}
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>Tambah Kategori</span>
                        </button>
                    </div>

                    <div
                        role="tablist"
                        aria-label="Filter jenis kategori"
                        className="mt-4 grid max-w-sm grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1"
                    >
                        {[
                            { value: 'expense', label: 'Pengeluaran' },
                            { value: 'income', label: 'Pemasukan' },
                        ].map((tab) => {
                            const active = activeCatTab === tab.value;
                            return (
                                <button
                                    key={tab.value}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => setActiveCatTab(tab.value)}
                                    className={`min-h-[40px] rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                                        active
                                            ? 'bg-teal-700 text-white'
                                            : 'text-slate-700 hover:bg-white'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    {filteredCategories.length === 0 ? (
                        <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                            Belum ada kategori pada kelompok ini.
                        </div>
                    ) : (
                        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredCategories.map((cat) => (
                                <article
                                    key={cat.id}
                                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span
                                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                                            style={{
                                                backgroundColor: cat.color || '#0F766E',
                                            }}
                                        >
                                            <CategoryIcon
                                                name={cat.icon}
                                                className="h-5 w-5"
                                            />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-slate-900">
                                                {cat.name}
                                            </p>
                                            <p className="text-xs text-slate-600">
                                                {cat.usage_count} catatan terkait
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-0.5">
                                        <button
                                            type="button"
                                            onClick={() => openEditCategory(cat)}
                                            aria-label={`Ubah kategori ${cat.name}`}
                                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                                        >
                                            <Pencil
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteCategory(cat)}
                                            aria-label={`Hapus kategori ${cat.name}`}
                                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50"
                                        >
                                            <Trash2
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {/* Modal Tambah / Edit Kategori */}
            {catModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="category-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setCatModalOpen(false);
                        }
                    }}
                >
                    <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <h2
                                id="category-modal-title"
                                className="text-lg font-semibold text-slate-900"
                            >
                                {editingCategory
                                    ? 'Ubah Kategori'
                                    : 'Tambah Kategori Baru'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setCatModalOpen(false)}
                                aria-label="Tutup modal kategori"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleCategorySubmit} className="space-y-4">
                            <FormErrorSummary errors={catForm.errors} />
                            {/* Live Preview */}
                            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                                <span
                                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
                                    style={{ backgroundColor: catForm.data.color }}
                                >
                                    <CategoryIcon
                                        name={catForm.data.icon}
                                        className="h-5 w-5"
                                    />
                                </span>
                                <div>
                                    <p className="text-sm font-semibold text-slate-900">
                                        {catForm.data.name || 'Pratinjau Nama Kategori'}
                                    </p>
                                    <p className="text-xs text-slate-600">
                                        {catForm.data.type === 'income'
                                            ? 'Kategori Pemasukan'
                                            : 'Kategori Pengeluaran'}
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="cat-name"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Nama Kategori
                                    </label>
                                    <input
                                        id="cat-name"
                                        type="text"
                                        value={catForm.data.name}
                                        onChange={(e) =>
                                            catForm.setData('name', e.target.value)
                                        }
                                        placeholder="Contoh: Susu & Popok"
                                        required
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {catForm.errors.name && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {catForm.errors.name}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="cat-type"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Jenis
                                    </label>
                                    <select
                                        id="cat-type"
                                        value={catForm.data.type}
                                        onChange={(e) =>
                                            catForm.setData('type', e.target.value)
                                        }
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    >
                                        <option value="expense">Pengeluaran</option>
                                        <option value="income">Pemasukan</option>
                                    </select>
                                </div>
                            </div>

                            {/* Icon Picker */}
                            <fieldset>
                                <legend className="block text-sm font-medium text-slate-900">
                                    Pilih Ikon
                                </legend>
                                <div className="mt-2 grid grid-cols-7 gap-2">
                                    {CATEGORY_ICON_OPTIONS.map((iconKey) => {
                                        const selected = catForm.data.icon === iconKey;
                                        return (
                                            <button
                                                key={iconKey}
                                                type="button"
                                                aria-label={`Ikon ${iconKey}`}
                                                aria-pressed={selected}
                                                onClick={() =>
                                                    catForm.setData('icon', iconKey)
                                                }
                                                className={`inline-flex h-11 w-full items-center justify-center rounded-xl border transition-colors ${
                                                    selected
                                                        ? 'border-teal-700 bg-teal-50 text-teal-900 ring-1 ring-teal-700'
                                                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                                }`}
                                            >
                                                <CategoryIcon
                                                    name={iconKey}
                                                    className="h-4 w-4"
                                                />
                                            </button>
                                        );
                                    })}
                                </div>
                            </fieldset>

                            {/* Color Picker */}
                            <fieldset>
                                <legend className="block text-sm font-medium text-slate-900">
                                    Pilih Warna
                                </legend>
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                    {COLOR_PRESETS.map((hex) => {
                                        const selected =
                                            catForm.data.color.toLowerCase() ===
                                            hex.toLowerCase();
                                        return (
                                            <button
                                                key={hex}
                                                type="button"
                                                aria-label={`Warna ${hex}`}
                                                aria-pressed={selected}
                                                onClick={() =>
                                                    catForm.setData('color', hex)
                                                }
                                                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform ${
                                                    selected
                                                        ? 'scale-110 border-slate-900'
                                                        : 'border-white ring-1 ring-slate-200'
                                                }`}
                                                style={{ backgroundColor: hex }}
                                            >
                                                {selected && (
                                                    <Check
                                                        className="h-4 w-4 text-white"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}

                                    <input
                                        type="color"
                                        aria-label="Pilih warna kustom"
                                        value={catForm.data.color}
                                        onChange={(e) =>
                                            catForm.setData(
                                                'color',
                                                e.target.value.toUpperCase(),
                                            )
                                        }
                                        className="h-9 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5"
                                    />
                                </div>
                            </fieldset>

                            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setCatModalOpen(false)}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={catForm.processing}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-400"
                                >
                                    {catForm.processing
                                        ? 'Menyimpan...'
                                        : editingCategory
                                          ? 'Simpan Perubahan'
                                          : 'Simpan Kategori'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Reset Password Anggota oleh Admin */}
            {resetTarget && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="reset-member-pw-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setResetTarget(null);
                        }
                    }}
                >
                    <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:max-w-md sm:rounded-2xl sm:p-6">
                        <div className="mb-4 flex items-center justify-between gap-3">
                            <div>
                                <h2
                                    id="reset-member-pw-title"
                                    className="text-lg font-semibold text-slate-900"
                                >
                                    Reset Password Anggota
                                </h2>
                                <p className="text-xs text-slate-600">
                                    Buat password baru untuk akun{' '}
                                    <span className="font-semibold text-slate-900">
                                        {resetTarget.name}
                                    </span>{' '}
                                    ({resetTarget.email}).
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setResetTarget(null)}
                                aria-label="Tutup modal reset password"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleResetPasswordSubmit}
                            className="space-y-4"
                        >
                            <FormErrorSummary errors={resetPasswordForm.errors} />
                            <div>
                                <label
                                    htmlFor="member-new-password"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Password Baru
                                </label>
                                <input
                                    id="member-new-password"
                                    type="password"
                                    value={resetPasswordForm.data.password}
                                    onChange={(e) =>
                                        resetPasswordForm.setData(
                                            'password',
                                            e.target.value,
                                        )
                                    }
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                    placeholder="Minimal 8 karakter"
                                    className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                />
                                {resetPasswordForm.errors.password && (
                                    <p
                                        role="alert"
                                        className="mt-1 text-sm font-medium text-red-700"
                                    >
                                        {resetPasswordForm.errors.password}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="member-confirm-password"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Konfirmasi Password Baru
                                </label>
                                <input
                                    id="member-confirm-password"
                                    type="password"
                                    value={
                                        resetPasswordForm.data
                                            .password_confirmation
                                    }
                                    onChange={(e) =>
                                        resetPasswordForm.setData(
                                            'password_confirmation',
                                            e.target.value,
                                        )
                                    }
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                    placeholder="Ulangi password baru"
                                    className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                />
                                {resetPasswordForm.errors
                                    .password_confirmation && (
                                    <p
                                        role="alert"
                                        className="mt-1 text-sm font-medium text-red-700"
                                    >
                                        {
                                            resetPasswordForm.errors
                                                .password_confirmation
                                        }
                                    </p>
                                )}
                            </div>

                            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setResetTarget(null)}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={resetPasswordForm.processing}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-400"
                                >
                                    {resetPasswordForm.processing
                                        ? 'Menyimpan...'
                                        : 'Simpan Password Baru'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
