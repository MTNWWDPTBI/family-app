import AnimatedNumber from '@/Components/AnimatedNumber';
import FinanceTabs from '@/Components/FinanceTabs';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    formatDateId,
    formatRupiah,
    MONTHS_LONG_ID,
} from '@/utils/format';
import { Head, router } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowLeftRight,
    ArrowUpRight,
    Info,
} from 'lucide-react';

const PERIOD_TABS = [
    { value: 'daily', label: 'Harian' },
    { value: 'weekly', label: 'Mingguan' },
    { value: 'monthly', label: 'Bulanan' },
];

export default function FinanceSummaryIndex({
    filters,
    summary,
    expenseByCategory,
    transactions,
}) {
    const currentYear = new Date().getFullYear();
    const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear - 3 + i);

    const updateFilters = (patch) => {
        router.get(
            route('summary.index'),
            {
                period: filters.period,
                date: filters.date,
                week_date: filters.week_date,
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

    const cashflowStatus =
        summary.net_cashflow > 0
            ? 'Surplus'
            : summary.net_cashflow < 0
              ? 'Defisit'
              : 'Seimbang';

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                        Rekap Keuangan
                    </h1>
                    <p className="mt-0.5 text-sm text-slate-600">
                        Periode {formatDateId(filters.range_start)} s.d.{' '}
                        {formatDateId(filters.range_end)}
                    </p>
                </div>
            }
        >
            <Head title="Rekap Keuangan" />

            <div className="space-y-6">
                <FinanceTabs />
                {/* Period Tabs & Date Picker */}
                <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div
                            role="tablist"
                            aria-label="Filter periode rekap"
                            className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 sm:w-auto"
                        >
                            {PERIOD_TABS.map((tab) => {
                                const active = filters.period === tab.value;
                                return (
                                    <button
                                        key={tab.value}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() =>
                                            updateFilters({ period: tab.value })
                                        }
                                        className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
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

                        <div className="flex flex-wrap items-center gap-2">
                            {filters.period === 'daily' && (
                                <div className="w-full sm:w-auto">
                                    <label
                                        htmlFor="summary-date"
                                        className="sr-only"
                                    >
                                        Pilih tanggal
                                    </label>
                                    <input
                                        id="summary-date"
                                        type="date"
                                        value={filters.date}
                                        onChange={(e) =>
                                            updateFilters({ date: e.target.value })
                                        }
                                        className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                </div>
                            )}

                            {filters.period === 'weekly' && (
                                <div className="w-full sm:w-auto">
                                    <label
                                        htmlFor="summary-week"
                                        className="mb-1 block text-xs font-medium text-slate-600 sm:sr-only"
                                    >
                                        Pilih tanggal dalam minggu
                                    </label>
                                    <input
                                        id="summary-week"
                                        type="date"
                                        value={filters.week_date}
                                        onChange={(e) =>
                                            updateFilters({
                                                week_date: e.target.value,
                                            })
                                        }
                                        className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                </div>
                            )}

                            {filters.period === 'monthly' && (
                                <>
                                    <select
                                        aria-label="Pilih bulan"
                                        value={filters.month}
                                        onChange={(e) =>
                                            updateFilters({
                                                month: Number(e.target.value),
                                            })
                                        }
                                        className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 sm:flex-none"
                                    >
                                        {MONTHS_LONG_ID.map((name, index) => (
                                            <option key={name} value={index + 1}>
                                                {name}
                                            </option>
                                        ))}
                                    </select>
                                    <select
                                        aria-label="Pilih tahun"
                                        value={filters.year}
                                        onChange={(e) =>
                                            updateFilters({
                                                year: Number(e.target.value),
                                            })
                                        }
                                        className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    >
                                        {yearOptions.map((yr) => (
                                            <option key={yr} value={yr}>
                                                {yr}
                                            </option>
                                        ))}
                                    </select>
                                </>
                            )}
                        </div>
                    </div>

                    <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
                        <Info className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                        <span>
                            Transaksi transfer antar-dompet tidak dihitung ke dalam total pemasukan maupun pengeluaran.
                        </span>
                    </p>
                </section>

                {/* Summary Cards */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-600">
                            Total Pemasukan
                        </p>
                        <p className="mt-1.5 text-2xl font-bold tracking-tight text-emerald-800">
                            <AnimatedNumber value={summary.total_income} format="rupiah" />
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-600">
                            Total Pengeluaran
                        </p>
                        <p className="mt-1.5 text-2xl font-bold tracking-tight text-rose-800">
                            <AnimatedNumber value={summary.total_expense} format="rupiah" />
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-slate-600">
                                Selisih Arus Kas
                            </p>
                            <span
                                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                                    summary.net_cashflow > 0
                                        ? 'bg-emerald-50 text-emerald-800'
                                        : summary.net_cashflow < 0
                                          ? 'bg-rose-50 text-rose-800'
                                          : 'bg-slate-100 text-slate-700'
                                }`}
                            >
                                {cashflowStatus}
                            </span>
                        </div>
                        <p
                            className={`mt-1.5 text-2xl font-bold tracking-tight ${
                                summary.net_cashflow >= 0
                                    ? 'text-teal-800'
                                    : 'text-rose-800'
                            }`}
                        >
                            <AnimatedNumber value={summary.net_cashflow} format="rupiah" />
                        </p>
                    </div>
                </section>

                {/* Expense Breakdown by Category */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <h2 className="text-base font-semibold text-slate-900">
                        Rincian Pengeluaran per Kategori
                    </h2>

                    {expenseByCategory.length === 0 ? (
                        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                            Belum ada pengeluaran pada periode ini.
                        </div>
                    ) : (
                        <div className="mt-5 space-y-4">
                            {expenseByCategory.map((item) => (
                                <div key={item.category_id ?? item.name}>
                                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                                        <div className="flex items-center gap-2">
                                            <span
                                                className="inline-block h-3 w-3 rounded-sm"
                                                style={{
                                                    backgroundColor: item.color,
                                                }}
                                                aria-hidden="true"
                                            />
                                            <span className="font-medium text-slate-900">
                                                {item.name}
                                            </span>
                                            <span className="text-xs text-slate-500">
                                                ({item.count}x)
                                            </span>
                                        </div>
                                        <div className="flex items-baseline gap-2">
                                            <span className="font-semibold text-slate-900">
                                                {formatRupiah(item.total)}
                                            </span>
                                            <span className="w-12 text-right text-xs font-medium text-slate-600">
                                                {item.percentage}%
                                            </span>
                                        </div>
                                    </div>
                                    <div
                                        className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                                        role="progressbar"
                                        aria-label={`Pengeluaran kategori ${item.name}`}
                                        aria-valuenow={item.percentage}
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                    >
                                        <div
                                            className="h-full rounded-full"
                                            style={{
                                                width: `${Math.min(100, item.percentage)}%`,
                                                backgroundColor: item.color,
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Period Activity */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <h2 className="text-base font-semibold text-slate-900">
                        Aktivitas pada Periode Ini
                    </h2>

                    {transactions.length === 0 ? (
                        <p className="mt-3 text-sm text-slate-600">
                            Belum ada transaksi pada rentang tanggal yang dipilih.
                        </p>
                    ) : (
                        <ul className="mt-4 divide-y divide-slate-200">
                            {transactions.map((trx) => (
                                <li
                                    key={trx.id}
                                    className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="flex min-w-0 items-start gap-3">
                                        <span
                                            className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                                trx.type === 'income'
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : trx.type === 'expense'
                                                      ? 'bg-rose-50 text-rose-700'
                                                      : 'bg-slate-100 text-slate-700'
                                            }`}
                                        >
                                            {trx.type === 'income' ? (
                                                <ArrowDownLeft
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                            ) : trx.type === 'expense' ? (
                                                <ArrowUpRight
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                            ) : (
                                                <ArrowLeftRight
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-slate-900">
                                                {trx.type === 'transfer'
                                                    ? `Transfer: ${trx.wallet_name} ke ${trx.destination_wallet_name}`
                                                    : trx.category_name || 'Tanpa Kategori'}
                                            </p>
                                            <p className="mt-0.5 text-xs text-slate-600">
                                                {formatDateId(trx.transaction_date)} ·{' '}
                                                {trx.wallet_name} · oleh {trx.user_name}
                                                {trx.type === 'transfer'
                                                    ? ' · Tidak masuk rekap'
                                                    : ''}
                                            </p>
                                        </div>
                                    </div>

                                    <p
                                        className={`shrink-0 text-sm font-semibold ${
                                            trx.type === 'income'
                                                ? 'text-emerald-800'
                                                : trx.type === 'expense'
                                                  ? 'text-rose-800'
                                                  : 'text-slate-700'
                                        }`}
                                    >
                                        {trx.type === 'income'
                                            ? '+'
                                            : trx.type === 'expense'
                                              ? '-'
                                              : ''}
                                        {formatRupiah(trx.amount)}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
