import FormErrorSummary from '@/Components/FormErrorSummary';
import PlanningTabs from '@/Components/PlanningTabs';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    formatDateId,
    formatNumericInput,
    formatRupiah,
    normalizeDateForSubmit,
    parseCurrencyForSubmit,
    stripNonDigits,
    todayIso,
} from '@/utils/format';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CalendarClock,
    CheckCircle2,
    Pencil,
    Plus,
    Trash2,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

const FREQUENCY_LABELS = {
    weekly: 'Mingguan',
    monthly: 'Bulanan',
    yearly: 'Tahunan',
};

const STATUS_STYLES = {
    overdue: 'border-rose-200 bg-rose-50 text-rose-800',
    due_today: 'border-amber-300 bg-amber-50 text-amber-900',
    due_soon: 'border-amber-200 bg-amber-50 text-amber-900',
    upcoming: 'border-slate-200 bg-slate-100 text-slate-700',
};

export default function RecurringExpensesIndex({
    recurringExpenses,
    wallets,
    categories,
    summary,
}) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [payingId, setPayingId] = useState(null);

    const {
        data,
        setData,
        post,
        patch,
        processing,
        errors,
        reset,
        clearErrors,
        transform,
    } = useForm({
        title: '',
        wallet_id: wallets[0]?.id ? String(wallets[0].id) : '',
        category_id: categories[0]?.id ? String(categories[0].id) : '',
        amount: '',
        frequency: 'monthly',
        next_due_date: todayIso(),
        auto_record: false,
    });

    useEffect(() => {
        if (!modalOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setModalOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [modalOpen]);

    const openCreateModal = () => {
        clearErrors();
        setEditingItem(null);
        setData({
            title: '',
            wallet_id: wallets[0]?.id ? String(wallets[0].id) : '',
            category_id: categories[0]?.id ? String(categories[0].id) : '',
            amount: '',
            frequency: 'monthly',
            next_due_date: todayIso(),
            auto_record: false,
        });
        setModalOpen(true);
    };

    const openEditModal = (item) => {
        clearErrors();
        setEditingItem(item);
        setData({
            title: item.title,
            wallet_id: String(item.wallet_id),
            category_id: String(item.category_id),
            amount: String(Math.round(Number(item.amount ?? 0))),
            frequency: item.frequency,
            next_due_date: item.next_due_date,
            auto_record: Boolean(item.auto_record),
        });
        setModalOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        transform((payload) => ({
            ...payload,
            amount: parseCurrencyForSubmit(payload.amount),
            next_due_date: normalizeDateForSubmit(payload.next_due_date),
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setModalOpen(false);
            },
        };

        if (editingItem) {
            patch(route('recurring-expenses.update', editingItem.id), options);
        } else {
            post(route('recurring-expenses.store'), options);
        }
    };

    const handlePayNow = (item) => {
        setPayingId(item.id);
        router.post(
            route('recurring-expenses.pay-now', item.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => setPayingId(null),
            },
        );
    };

    const handleDelete = (item) => {
        if (!window.confirm(`Hapus tagihan rutin "${item.title}"?`)) {
            return;
        }

        router.delete(route('recurring-expenses.destroy', item.id), {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                            Pengeluaran Tetap
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Pantau tagihan rutin keluarga dan catat pembayaran dalam satu klik.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Tambah Tagihan</span>
                    </button>
                </div>
            }
        >
            <Head title="Pengeluaran Tetap" />

            <div className="space-y-5">
                <PlanningTabs />

                {/* Summary */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-600">
                            Estimasi Tagihan Rutin per Bulan
                        </p>
                        <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                            {formatRupiah(summary.estimated_monthly_total)}
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                            Dari {summary.total_count} tagihan aktif
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-600">
                            Perlu Perhatian Segera (H-3 s.d. Lewat)
                        </p>
                        <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                            {summary.due_attention_count} tagihan
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                            Diurutkan dari tanggal jatuh tempo terdekat
                        </p>
                    </div>
                </section>

                {/* List */}
                {recurringExpenses.length === 0 ? (
                    <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                        <p className="text-base font-semibold text-slate-900">
                            Belum ada tagihan rutin
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                            Tambahkan tagihan seperti Listrik, Internet, Cicilan, atau Iuran agar tidak terlewat.
                        </p>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>Tambah Tagihan Pertama</span>
                        </button>
                    </section>
                ) : (
                    <div className="space-y-3">
                        {recurringExpenses.map((item) => (
                            <article
                                key={item.id}
                                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
                            >
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="min-w-0 space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="text-base font-semibold text-slate-900">
                                                {item.title}
                                            </h2>
                                            <span
                                                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${
                                                    STATUS_STYLES[item.status] ||
                                                    STATUS_STYLES.upcoming
                                                }`}
                                            >
                                                {item.status_label}
                                            </span>
                                        </div>

                                        <p className="text-sm text-slate-600">
                                            {FREQUENCY_LABELS[item.frequency] || item.frequency} ·{' '}
                                            {item.category_name} · {item.wallet_name}
                                        </p>

                                        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                                            <CalendarClock
                                                className="h-3.5 w-3.5 text-slate-500"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                Jatuh tempo: {formatDateId(item.next_due_date)} (
                                                {item.days_label})
                                            </span>
                                        </p>
                                    </div>

                                    <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 sm:items-end sm:border-0 sm:pt-0">
                                        <p className="text-lg font-bold text-slate-900">
                                            {formatRupiah(item.amount)}
                                        </p>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={payingId === item.id}
                                                onClick={() => handlePayNow(item)}
                                                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:bg-slate-400 sm:flex-none"
                                            >
                                                <CheckCircle2
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    {payingId === item.id
                                                        ? 'Memproses...'
                                                        : 'Bayar Sekarang'}
                                                </span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => openEditModal(item)}
                                                aria-label={`Edit ${item.title}`}
                                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                            >
                                                <Pencil className="h-4 w-4" aria-hidden="true" />
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => handleDelete(item)}
                                                aria-label={`Hapus ${item.title}`}
                                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-red-700 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                                            >
                                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal Create / Edit */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="recurring-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setModalOpen(false);
                        }
                    }}
                >
                    <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <h2
                                id="recurring-modal-title"
                                className="text-lg font-semibold text-slate-900"
                            >
                                {editingItem
                                    ? 'Edit Pengeluaran Tetap'
                                    : 'Tambah Pengeluaran Tetap'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                aria-label="Tutup modal tagihan rutin"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        {wallets.length === 0 || categories.length === 0 ? (
                            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                                <p className="font-semibold">
                                    Data dompet atau kategori belum tersedia
                                </p>
                                <p className="text-xs text-amber-900">
                                    Pastikan Anda sudah memiliki minimal 1 dompet aktif dan 1 kategori pengeluaran sebelum menambahkan tagihan rutin.
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {wallets.length === 0 && (
                                        <Link
                                            href={route('wallets.index')}
                                            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                                        >
                                            Buat Dompet
                                        </Link>
                                    )}
                                    {categories.length === 0 && (
                                        <Link
                                            href={route('family.settings')}
                                            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                                        >
                                            Buat Kategori
                                        </Link>
                                    )}
                                </div>
                            </div>
                        ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <FormErrorSummary errors={errors} />
                            <div>
                                <label
                                    htmlFor="rec-title"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Nama Tagihan
                                </label>
                                <input
                                    id="rec-title"
                                    type="text"
                                    value={data.title}
                                    onChange={(e) => setData('title', e.target.value)}
                                    placeholder="Contoh: Internet Rumah atau Iuran RT"
                                    required
                                    className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                />
                                {errors.title && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {errors.title}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="rec-amount"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Nominal (Rupiah)
                                    </label>
                                    <div className="relative mt-1.5">
                                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-600">
                                            Rp
                                        </span>
                                        <input
                                            id="rec-amount"
                                            type="text"
                                            inputMode="numeric"
                                            autoComplete="off"
                                            value={formatNumericInput(data.amount)}
                                            onChange={(e) =>
                                                setData('amount', stripNonDigits(e.target.value))
                                            }
                                            placeholder="0"
                                            required
                                            className="block min-h-[44px] w-full rounded-lg border border-slate-300 py-2 pl-11 pr-3.5 text-sm font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                        />
                                    </div>
                                    {errors.amount && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {errors.amount}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="rec-frequency"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Frekuensi
                                    </label>
                                    <select
                                        id="rec-frequency"
                                        value={data.frequency}
                                        onChange={(e) => setData('frequency', e.target.value)}
                                        className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    >
                                        <option value="weekly">Mingguan</option>
                                        <option value="monthly">Bulanan</option>
                                        <option value="yearly">Tahunan</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="rec-wallet"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Dompet Pembayaran
                                    </label>
                                    <select
                                        id="rec-wallet"
                                        value={data.wallet_id}
                                        onChange={(e) => setData('wallet_id', e.target.value)}
                                        required
                                        className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    >
                                        <option value="">Pilih dompet</option>
                                        {wallets.map((w) => (
                                            <option key={w.id} value={w.id}>
                                                {w.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.wallet_id && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {errors.wallet_id}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="rec-category"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Kategori Pengeluaran
                                    </label>
                                    <select
                                        id="rec-category"
                                        value={data.category_id}
                                        onChange={(e) => setData('category_id', e.target.value)}
                                        required
                                        className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    >
                                        <option value="">Pilih kategori</option>
                                        {categories.map((cat) => (
                                            <option key={cat.id} value={cat.id}>
                                                {cat.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.category_id && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {errors.category_id}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="rec-due-date"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Tanggal Jatuh Tempo Berikutnya
                                </label>
                                <input
                                    id="rec-due-date"
                                    type="date"
                                    value={data.next_due_date}
                                    onChange={(e) => setData('next_due_date', e.target.value)}
                                    required
                                    className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                />
                                {errors.next_due_date && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {errors.next_due_date}
                                    </p>
                                )}
                            </div>

                            <label className="flex min-h-[44px] items-center gap-2.5 text-sm font-medium text-slate-800">
                                <input
                                    type="checkbox"
                                    checked={data.auto_record}
                                    onChange={(e) => setData('auto_record', e.target.checked)}
                                    className="h-4 w-4 rounded border-slate-400 text-teal-700 focus:ring-teal-700"
                                />
                                <span>Tandai sebagai tagihan autodebet / catat otomatis</span>
                            </label>

                            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-400"
                                >
                                    {processing
                                        ? 'Menyimpan...'
                                        : editingItem
                                          ? 'Simpan Perubahan'
                                          : 'Simpan Tagihan'}
                                </button>
                            </div>
                        </form>
                        )}
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
