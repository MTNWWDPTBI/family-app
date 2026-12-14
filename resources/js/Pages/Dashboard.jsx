import AnimatedNumber from '@/Components/AnimatedNumber';
import DashboardCharts from '@/Components/DashboardCharts';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    formatDateId,
    formatRupiah,
    MONTHS_LONG_ID,
    WALLET_TYPE_LABELS,
} from '@/utils/format';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import {
    ArrowDownLeft,
    ArrowLeftRight,
    ArrowUpRight,
    CalendarClock,
    CheckCircle2,
    Droplets,
    Eye,
    EyeOff,
    HeartPulse,
    Plus,
    Target,
    Wallet,
    Zap,
} from 'lucide-react';
import { useState } from 'react';

const BILL_STATUS_STYLE = {
    overdue: 'border-rose-200 bg-rose-50 text-rose-800',
    due_today: 'border-amber-300 bg-amber-50 text-amber-900',
    due_soon: 'border-amber-200 bg-amber-50 text-amber-900',
};

function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 11) return 'Selamat pagi';
    if (hour < 15) return 'Selamat siang';
    if (hour < 18) return 'Selamat sore';
    return 'Selamat malam';
}

export default function Dashboard({
    filters,
    wallets,
    overview,
    budgetSummary,
    expenseByCategory,
    sixMonthTrend,
    dueBills,
    activeGoals,
    utilitySummary,
    memberWeights,
    recentTransactions,
}) {
    const { auth } = usePage().props;
    const familyName = auth.family?.name || 'Keluarga Anda';

    const [hideBalance, setHideBalance] = useState(false);
    const [payingBillId, setPayingBillId] = useState(null);

    const currentYear = new Date().getFullYear();
    const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear - 3 + i);

    const handlePeriodChange = (patch) => {
        router.get(
            route('dashboard'),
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

    const handleMarkBillPaid = (bill) => {
        setPayingBillId(bill.id);
        router.post(
            route('recurring-expenses.pay-now', bill.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => setPayingBillId(null),
            },
        );
    };

    const openQuickTransaction = () => {
        window.dispatchEvent(new CustomEvent('open-quick-add'));
    };

    const cashflowStatus =
        overview.net_cashflow > 0
            ? 'Surplus'
            : overview.net_cashflow < 0
              ? 'Defisit'
              : 'Seimbang';

    const monthName = MONTHS_LONG_ID[(filters.month || 1) - 1] || '';

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                            {getGreeting()}, {auth.user.name}
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Ringkasan {familyName} · {monthName} {filters.year}
                        </p>
                    </div>

                    {/* Zero-Reload Period Filter + Quick Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5">
                            <select
                                aria-label="Pilih bulan dashboard"
                                value={filters.month}
                                onChange={(e) =>
                                    handlePeriodChange({
                                        month: Number(e.target.value),
                                    })
                                }
                                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                            >
                                {MONTHS_LONG_ID.map((label, idx) => (
                                    <option key={label} value={idx + 1}>
                                        {label}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label="Pilih tahun dashboard"
                                value={filters.year}
                                onChange={(e) =>
                                    handlePeriodChange({
                                        year: Number(e.target.value),
                                    })
                                }
                                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                            >
                                {yearOptions.map((yr) => (
                                    <option key={yr} value={yr}>
                                        {yr}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <button
                            type="button"
                            onClick={openQuickTransaction}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:text-sm"
                        >
                            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Catat Transaksi</span>
                        </button>
                    </div>
                </div>
            }
        >
            <Head title="Dashboard" />

            <div className="space-y-6">
                {/* 1. Total Saldo Gabungan + Privacy Toggle + Rincian Dompet */}
                <motion.section
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
                >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <p className="text-sm font-medium text-slate-600">
                                    Total Saldo Gabungan ({wallets.length} dompet aktif)
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setHideBalance((prev) => !prev)}
                                    aria-pressed={hideBalance}
                                    aria-label={
                                        hideBalance
                                            ? 'Tampilkan nominal saldo'
                                            : 'Sembunyikan nominal saldo'
                                    }
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                >
                                    {hideBalance ? (
                                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                                    ) : (
                                        <Eye className="h-4 w-4" aria-hidden="true" />
                                    )}
                                </button>
                            </div>

                            <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                                {hideBalance ? (
                                    <span className="tracking-wider">Rp ••••••••</span>
                                ) : (
                                    <AnimatedNumber
                                        value={overview.net_worth}
                                        format="rupiah"
                                    />
                                )}
                            </p>
                        </div>

                        <Link
                            href={route('wallets.index')}
                            className="inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 sm:text-sm"
                        >
                            <Wallet className="h-4 w-4" aria-hidden="true" />
                            <span>Kelola Dompet</span>
                        </Link>
                    </div>

                    {/* Rincian Saldo per Dompet */}
                    {wallets.length > 0 && (
                        <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                            {wallets.map((w) => (
                                <div
                                    key={w.id}
                                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-slate-900">
                                            {w.name}
                                        </p>
                                        <p className="text-[11px] text-slate-600">
                                            {WALLET_TYPE_LABELS[w.type] || w.type} ·{' '}
                                            {w.is_shared ? 'Bersama' : 'Pribadi'}
                                        </p>
                                    </div>
                                    <p className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
                                        {hideBalance
                                            ? 'Rp •••••'
                                            : formatRupiah(w.current_balance)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </motion.section>

                {/* 2. Ringkasan Pemasukan, Pengeluaran & Selisih Arus Kas Bulan Terpilih */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-xs font-medium text-slate-600">
                            Total Pemasukan ({monthName})
                        </p>
                        <p className="mt-1.5 text-2xl font-bold text-emerald-800">
                            {hideBalance ? (
                                'Rp ••••••••'
                            ) : (
                                <AnimatedNumber
                                    value={overview.monthly_income}
                                    format="rupiah"
                                />
                            )}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-xs font-medium text-slate-600">
                            Total Pengeluaran ({monthName})
                        </p>
                        <p className="mt-1.5 text-2xl font-bold text-rose-800">
                            {hideBalance ? (
                                'Rp ••••••••'
                            ) : (
                                <AnimatedNumber
                                    value={overview.monthly_expense}
                                    format="rupiah"
                                />
                            )}
                        </p>
                        {budgetSummary.has_budget && (
                            <p className="mt-1 text-xs text-slate-600">
                                Terpakai {budgetSummary.percentage}% dari budget
                            </p>
                        )}
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-slate-600">
                                Selisih Arus Kas
                            </p>
                            <span
                                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                                    overview.net_cashflow > 0
                                        ? 'bg-emerald-50 text-emerald-800'
                                        : overview.net_cashflow < 0
                                          ? 'bg-rose-50 text-rose-800'
                                          : 'bg-slate-100 text-slate-700'
                                }`}
                            >
                                {cashflowStatus}
                            </span>
                        </div>
                        <p
                            className={`mt-1.5 text-2xl font-bold ${
                                overview.net_cashflow >= 0
                                    ? 'text-teal-800'
                                    : 'text-rose-800'
                            }`}
                        >
                            {hideBalance ? (
                                'Rp ••••••••'
                            ) : (
                                <AnimatedNumber
                                    value={overview.net_cashflow}
                                    format="rupiah"
                                />
                            )}
                        </p>
                    </div>
                </section>

                {/* 3. Grafik Interaktif Recharts (Donut Kategori + Bar Tren 6 Bulan) */}
                <DashboardCharts
                    expenseByCategory={expenseByCategory}
                    sixMonthTrend={sixMonthTrend}
                    month={filters.month}
                    year={filters.year}
                />

                {/* 4. Pengingat Tagihan Rutin (<= 7 hari / lewat) + Target Tabungan Aktif */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Pengingat Tagihan Rutin dengan 1-klik "Catat Lunas" */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <CalendarClock
                                    className="h-4 w-4 text-teal-700"
                                    aria-hidden="true"
                                />
                                <div>
                                    <h2 className="text-base font-semibold text-slate-900">
                                        Pengingat Tagihan Rutin
                                    </h2>
                                    <p className="text-xs text-slate-600">
                                        Jatuh tempo dalam 7 hari ke depan atau terlewat
                                    </p>
                                </div>
                            </div>
                            <Link
                                href={route('recurring-expenses.index')}
                                className="text-xs font-semibold text-teal-800 hover:underline"
                            >
                                Kelola semua
                            </Link>
                        </div>

                        {dueBills.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm text-slate-600">
                                Tidak ada tagihan rutin yang jatuh tempo dalam 7 hari ke depan.
                            </div>
                        ) : (
                            <ul className="divide-y divide-slate-200">
                                {dueBills.map((bill) => (
                                    <li
                                        key={bill.id}
                                        className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <p className="truncate text-sm font-semibold text-slate-900">
                                                    {bill.title}
                                                </p>
                                                <span
                                                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                                                        BILL_STATUS_STYLE[bill.status] ||
                                                        BILL_STATUS_STYLE.due_soon
                                                    }`}
                                                >
                                                    {bill.status_label}
                                                </span>
                                            </div>
                                            <p className="mt-0.5 text-xs text-slate-600">
                                                {formatDateId(bill.next_due_date)} ·{' '}
                                                {bill.wallet_name} ·{' '}
                                                <span className="font-semibold text-slate-900">
                                                    {formatRupiah(bill.amount)}
                                                </span>
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={payingBillId === bill.id}
                                            onClick={() => handleMarkBillPaid(bill)}
                                            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:bg-slate-400"
                                        >
                                            <CheckCircle2
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                {payingBillId === bill.id
                                                    ? 'Memproses...'
                                                    : 'Catat Lunas'}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    {/* Progres Target Tabungan Aktif */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Target
                                    className="h-4 w-4 text-teal-700"
                                    aria-hidden="true"
                                />
                                <div>
                                    <h2 className="text-base font-semibold text-slate-900">
                                        Target Tabungan Aktif
                                    </h2>
                                    <p className="text-xs text-slate-600">
                                        Progres dana tujuan keluarga saat ini
                                    </p>
                                </div>
                            </div>
                            <Link
                                href={route('saving-goals.index')}
                                className="text-xs font-semibold text-teal-800 hover:underline"
                            >
                                Lihat semua
                            </Link>
                        </div>

                        {activeGoals.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm text-slate-600">
                                Belum ada target tabungan aktif. Buat target untuk dana darurat atau pendidikan anak.
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {activeGoals.map((goal) => (
                                    <div key={goal.id}>
                                        <div className="flex items-baseline justify-between gap-2 text-sm">
                                            <span className="truncate font-semibold text-slate-900">
                                                {goal.title}
                                            </span>
                                            <span className="shrink-0 text-xs font-semibold text-teal-800">
                                                {goal.progress_percentage}%
                                            </span>
                                        </div>
                                        <div
                                            className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                                            role="progressbar"
                                            aria-label={`Progres ${goal.title}`}
                                            aria-valuenow={goal.progress_percentage}
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                        >
                                            <div
                                                className="h-full rounded-full bg-teal-700"
                                                style={{
                                                    width: `${goal.progress_percentage}%`,
                                                }}
                                            />
                                        </div>
                                        <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
                                            <span>
                                                {hideBalance
                                                    ? 'Rp •••••'
                                                    : `${formatRupiah(goal.current_amount)} / ${formatRupiah(goal.target_amount)}`}
                                            </span>
                                            {goal.deadline_date && (
                                                <span>
                                                    Tenggat {formatDateId(goal.deadline_date)}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                {/* 5. Utilitas Listrik & Air + Kesehatan Anggota Keluarga */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <section className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Zap
                                    className="h-4 w-4 text-teal-700"
                                    aria-hidden="true"
                                />
                                <h2 className="text-base font-semibold text-slate-900">
                                    Listrik & Air ({monthName})
                                </h2>
                            </div>
                            <Link
                                href={route('utilities.index')}
                                className="text-xs font-semibold text-teal-800 hover:underline"
                            >
                                Catat meteran
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <Link
                                href={route('utilities.index', { tab: 'electricity' })}
                                className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors hover:border-teal-300"
                            >
                                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                    <Zap className="h-4 w-4 text-amber-600" aria-hidden="true" />
                                    <span>Listrik</span>
                                </div>
                                <p className="mt-2 text-xl font-bold text-slate-900">
                                    <AnimatedNumber
                                        value={utilitySummary.electricity.usage}
                                        format="number"
                                        decimals={1}
                                        suffix=" kWh"
                                    />
                                </p>
                                <p className="mt-0.5 text-xs text-slate-600">
                                    Est. {formatRupiah(utilitySummary.electricity.cost)}
                                </p>
                                {utilitySummary.electricity.latest_stand !== null && (
                                    <p className="mt-1 text-[11px] text-slate-500">
                                        Stand terakhir: {utilitySummary.electricity.latest_stand} kWh
                                    </p>
                                )}
                            </Link>

                            <Link
                                href={route('utilities.index', { tab: 'water' })}
                                className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors hover:border-teal-300"
                            >
                                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                    <Droplets
                                        className="h-4 w-4 text-sky-600"
                                        aria-hidden="true"
                                    />
                                    <span>Air</span>
                                </div>
                                <p className="mt-2 text-xl font-bold text-slate-900">
                                    <AnimatedNumber
                                        value={utilitySummary.water.usage}
                                        format="number"
                                        decimals={1}
                                        suffix=" m³"
                                    />
                                </p>
                                <p className="mt-0.5 text-xs text-slate-600">
                                    Est. {formatRupiah(utilitySummary.water.cost)}
                                </p>
                                {utilitySummary.water.latest_stand !== null && (
                                    <p className="mt-1 text-[11px] text-slate-500">
                                        Stand terakhir: {utilitySummary.water.latest_stand} m³
                                    </p>
                                )}
                            </Link>
                        </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <HeartPulse
                                    className="h-4 w-4 text-teal-700"
                                    aria-hidden="true"
                                />
                                <h2 className="text-base font-semibold text-slate-900">
                                    Berat Badan & BMI Anggota Keluarga
                                </h2>
                            </div>
                            <Link
                                href={route('health.index')}
                                className="text-xs font-semibold text-teal-800 hover:underline"
                            >
                                Buka kesehatan
                            </Link>
                        </div>

                        {memberWeights.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
                                Belum ada profil anggota keluarga tercatat.
                            </p>
                        ) : (
                            <ul className="divide-y divide-slate-200">
                                {memberWeights.map((member) => (
                                    <li key={member.id} className="py-2.5 first:pt-0 last:pb-0">
                                        <Link
                                            href={route('health.index', {
                                                member_id: member.id,
                                            })}
                                            className="flex min-h-[44px] items-center justify-between gap-3 rounded-lg px-2 py-1 hover:bg-slate-50"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold text-slate-900">
                                                    {member.name}
                                                    {member.age_label
                                                        ? ` (${member.age_label})`
                                                        : ''}
                                                </p>
                                                <p className="text-xs text-slate-600">
                                                    {member.latest_weight_date
                                                        ? `Terakhir ${formatDateId(member.latest_weight_date)}`
                                                        : 'Belum ada catatan timbang'}
                                                </p>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <p className="text-sm font-bold text-slate-900">
                                                    {member.latest_weight_kg !== null
                                                        ? `${member.latest_weight_kg} kg`
                                                        : '-'}
                                                </p>
                                                {member.bmi !== null && (
                                                    <p className="text-xs font-medium text-teal-800">
                                                        BMI {member.bmi}
                                                        {member.bmi_label
                                                            ? ` (${member.bmi_label})`
                                                            : ''}
                                                    </p>
                                                )}
                                            </div>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>

                {/* 6. Transaksi Terbaru Bulan Terpilih */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="mb-4 flex items-center justify-between gap-2">
                        <h2 className="text-base font-semibold text-slate-900">
                            Transaksi Terbaru ({monthName} {filters.year})
                        </h2>
                        <Link
                            href={route('transactions.index')}
                            className="text-xs font-semibold text-teal-800 hover:underline"
                        >
                            Semua transaksi
                        </Link>
                    </div>

                    {recentTransactions.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm text-slate-600">
                            Belum ada transaksi tercatat pada {monthName} {filters.year}.
                        </p>
                    ) : (
                        <ul className="divide-y divide-slate-200">
                            {recentTransactions.map((trx) => (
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
                                            </p>
                                        </div>
                                    </div>
                                    <p
                                        className={`shrink-0 text-sm font-semibold tabular-nums ${
                                            trx.type === 'income'
                                                ? 'text-emerald-800'
                                                : trx.type === 'expense'
                                                  ? 'text-rose-800'
                                                  : 'text-slate-700'
                                        }`}
                                    >
                                        {hideBalance
                                            ? 'Rp •••••'
                                            : `${
                                                  trx.type === 'income'
                                                      ? '+'
                                                      : trx.type === 'expense'
                                                        ? '-'
                                                        : ''
                                              }${formatRupiah(trx.amount)}`}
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
