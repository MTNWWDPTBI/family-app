import FormErrorSummary from '@/Components/FormErrorSummary';
import PlanningTabs from '@/Components/PlanningTabs';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    formatNumericInput,
    formatRupiah,
    MONTHS_LONG_ID,
    parseCurrencyForSubmit,
    stripNonDigits,
} from '@/utils/format';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { AlertTriangle, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const STATUS_BADGE = {
    safe: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-50 text-amber-900 border-amber-200',
    danger: 'bg-rose-50 text-rose-800 border-rose-200',
};

const BAR_COLOR = {
    safe: 'bg-emerald-600',
    warning: 'bg-amber-500',
    danger: 'bg-rose-600',
};

export default function BudgetsIndex({ filters, budgets, categories, summary }) {
    const currentYear = new Date().getFullYear();
    const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear - 2 + i);

    const [modalOpen, setModalOpen] = useState(false);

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
        category_id: categories[0]?.id ? String(categories[0].id) : '',
        period_month: filters.month,
        period_year: filters.year,
        amount_limit: '',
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

    const updatePeriod = (patch) => {
        router.get(
            route('budgets.index'),
            {
                month: filters.month,
                year: filters.year,
                ...patch,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const openCreateModal = () => {
        clearErrors();
        const usedIds = new Set(budgets.map((b) => b.category_id));
        const unused = categories.find((c) => !usedIds.has(c.id)) ?? categories[0];
        setData({
            category_id: unused ? String(unused.id) : '',
            period_month: filters.month,
            period_year: filters.year,
            amount_limit: '',
        });
        setModalOpen(true);
    };

    const openEditModal = (budget) => {
        clearErrors();
        setData({
            category_id: String(budget.category_id),
            period_month: budget.period_month,
            period_year: budget.period_year,
            amount_limit: String(Math.round(Number(budget.amount_limit ?? 0))),
        });
        setModalOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        transform((payload) => ({
            ...payload,
            amount_limit: parseCurrencyForSubmit(payload.amount_limit),
        }));
        post(route('budgets.store'), {
            preserveScroll: true,
            onSuccess: () => {
                reset('amount_limit');
                setModalOpen(false);
            },
        });
    };

    const handleDelete = (budget) => {
        if (
            !window.confirm(
                `Hapus batas anggaran untuk kategori "${budget.category_name}"?`,
            )
        ) {
            return;
        }

        router.delete(route('budgets.destroy', budget.id), {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                            Pos Anggaran Bulanan
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Bandingkan batas pengeluaran per kategori dengan realisasi bulan{' '}
                            {MONTHS_LONG_ID[filters.month - 1]} {filters.year}.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Atur Anggaran</span>
                    </button>
                </div>
            }
        >
            <Head title="Pos Anggaran Bulanan" />

            <div className="space-y-5">
                <PlanningTabs />

                {/* Period & Legend */}
                <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                            <select
                                aria-label="Pilih bulan anggaran"
                                value={filters.month}
                                onChange={(e) =>
                                    updatePeriod({ month: Number(e.target.value) })
                                }
                                className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 sm:flex-none"
                            >
                                {MONTHS_LONG_ID.map((name, idx) => (
                                    <option key={name} value={idx + 1}>
                                        {name}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label="Pilih tahun anggaran"
                                value={filters.year}
                                onChange={(e) =>
                                    updatePeriod({ year: Number(e.target.value) })
                                }
                                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                            >
                                {yearOptions.map((yr) => (
                                    <option key={yr} value={yr}>
                                        {yr}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" aria-hidden="true" />
                                Aman (&lt;70%)
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" aria-hidden="true" />
                                Waspada (70%-90%)
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-rose-600" aria-hidden="true" />
                                Peringatan (&gt;90%)
                            </span>
                        </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3">
                        <div className="rounded-xl bg-slate-50 p-3.5">
                            <p className="text-xs font-medium text-slate-600">
                                Total Anggaran
                            </p>
                            <p className="mt-1 text-lg font-bold text-slate-900">
                                {formatRupiah(summary.total_limit)}
                            </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3.5">
                            <p className="text-xs font-medium text-slate-600">
                                Terpakai ({summary.overall_percentage}%)
                            </p>
                            <p className="mt-1 text-lg font-bold text-slate-900">
                                {formatRupiah(summary.total_spent)}
                            </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3.5">
                            <p className="text-xs font-medium text-slate-600">
                                Sisa Anggaran
                            </p>
                            <p
                                className={`mt-1 text-lg font-bold ${
                                    summary.total_remaining >= 0
                                        ? 'text-teal-800'
                                        : 'text-rose-800'
                                }`}
                            >
                                {formatRupiah(summary.total_remaining)}
                            </p>
                        </div>
                    </div>
                </section>

                {/* Budget Items */}
                {budgets.length === 0 ? (
                    <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                        <p className="text-base font-semibold text-slate-900">
                            Belum ada pos anggaran pada bulan ini
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                            Tetapkan batas pengeluaran per kategori agar pengeluaran keluarga tetap terkendali.
                        </p>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>Atur Anggaran Pertama</span>
                        </button>
                    </section>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {budgets.map((budget) => (
                            <article
                                key={budget.id}
                                className="rounded-2xl border border-slate-200 bg-white p-5"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h2 className="truncate text-base font-semibold text-slate-900">
                                            {budget.category_name}
                                        </h2>
                                        <span
                                            className={`mt-1.5 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${
                                                STATUS_BADGE[budget.status]
                                            }`}
                                        >
                                            {budget.status === 'danger' && (
                                                <AlertTriangle
                                                    className="h-3.5 w-3.5 shrink-0"
                                                    aria-hidden="true"
                                                />
                                            )}
                                            <span>
                                                {budget.status_label} ({budget.percentage}%)
                                            </span>
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(budget)}
                                            aria-label={`Ubah anggaran ${budget.category_name}`}
                                            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                                        >
                                            <Pencil className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(budget)}
                                            aria-label={`Hapus anggaran ${budget.category_name}`}
                                            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
                                        >
                                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </div>
                                </div>

                                <div
                                    className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100"
                                    role="progressbar"
                                    aria-label={`Pemakaian anggaran ${budget.category_name}`}
                                    aria-valuenow={Math.min(100, budget.percentage)}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                >
                                    <div
                                        className={`h-full rounded-full transition-all ${
                                            BAR_COLOR[budget.status]
                                        }`}
                                        style={{
                                            width: `${Math.min(100, budget.percentage)}%`,
                                        }}
                                    />
                                </div>

                                <div className="mt-3 flex items-baseline justify-between text-sm">
                                    <div>
                                        <span className="text-xs text-slate-600">Terpakai</span>
                                        <p className="font-semibold text-slate-900">
                                            {formatRupiah(budget.spent_amount)}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-xs text-slate-600">
                                            Batas Bulanan
                                        </span>
                                        <p className="font-semibold text-slate-900">
                                            {formatRupiah(budget.amount_limit)}
                                        </p>
                                    </div>
                                </div>

                                <p
                                    className={`mt-2 text-xs font-medium ${
                                        budget.remaining_amount >= 0
                                            ? 'text-slate-600'
                                            : 'text-rose-800'
                                    }`}
                                >
                                    {budget.remaining_amount >= 0
                                        ? `Sisa anggaran: ${formatRupiah(budget.remaining_amount)}`
                                        : `Melebihi batas sebesar ${formatRupiah(Math.abs(budget.remaining_amount))}`}
                                </p>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal Set Budget */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="budget-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setModalOpen(false);
                        }
                    }}
                >
                    <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:max-w-md sm:rounded-2xl sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <h2
                                id="budget-modal-title"
                                className="text-lg font-semibold text-slate-900"
                            >
                                Atur Pos Anggaran
                            </h2>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                aria-label="Tutup modal anggaran"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        {categories.length === 0 ? (
                            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                                <p className="font-semibold">
                                    Belum ada kategori pengeluaran
                                </p>
                                <p className="text-xs text-amber-900">
                                    Buat kategori pengeluaran terlebih dahulu di Pengaturan Keluarga sebelum menetapkan pos anggaran bulanan.
                                </p>
                                <Link
                                    href={route('family.settings')}
                                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                                >
                                    Kelola Kategori
                                </Link>
                            </div>
                        ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <FormErrorSummary errors={errors} />
                            <div>
                                <label
                                    htmlFor="budget-category"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Kategori Pengeluaran
                                </label>
                                <select
                                    id="budget-category"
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

                            <div>
                                <label
                                    htmlFor="budget-limit"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Batas Maksimal ({MONTHS_LONG_ID[data.period_month - 1]}{' '}
                                    {data.period_year})
                                </label>
                                <div className="relative mt-1.5">
                                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-600">
                                        Rp
                                    </span>
                                    <input
                                        id="budget-limit"
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="off"
                                        value={formatNumericInput(data.amount_limit)}
                                        onChange={(e) =>
                                            setData(
                                                'amount_limit',
                                                stripNonDigits(e.target.value),
                                            )
                                        }
                                        placeholder="0"
                                        required
                                        className="block min-h-[44px] w-full rounded-lg border border-slate-300 py-2 pl-11 pr-3.5 text-sm font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                </div>
                                {errors.amount_limit && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {errors.amount_limit}
                                    </p>
                                )}
                            </div>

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
                                    disabled={processing || categories.length === 0}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-400"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan Anggaran'}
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
