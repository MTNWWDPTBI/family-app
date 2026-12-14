import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatDateId, formatRupiah } from '@/utils/format';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowLeftRight,
    ArrowUpRight,
    CalendarClock,
    Droplets,
    HeartPulse,
    Plus,
    Target,
    Zap,
} from 'lucide-react';

const BILL_STATUS_STYLE = {
    overdue: 'border-rose-200 bg-rose-50 text-rose-800',
    due_today: 'border-amber-300 bg-amber-50 text-amber-900',
    due_soon: 'border-amber-200 bg-amber-50 text-amber-900',
    upcoming: 'border-slate-200 bg-slate-100 text-slate-700',
};

function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 11) return 'Selamat pagi';
    if (hour < 15) return 'Selamat siang';
    if (hour < 18) return 'Selamat sore';
    return 'Selamat malam';
}

function formatUnit(value) {
    return new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: 2,
    }).format(Number(value ?? 0));
}

export default function Dashboard({
    overview,
    budgetSummary,
    upcomingBills,
    activeGoals,
    utilitySummary,
    memberWeights,
    recentTransactions,
}) {
    const { auth } = usePage().props;
    const familyName = auth.family?.name || 'Keluarga Anda';

    const openQuickTransaction = () => {
        window.dispatchEvent(new CustomEvent('open-quick-add'));
    };

    const budgetBarColor =
        budgetSummary.percentage >= 100
            ? 'bg-rose-600'
            : budgetSummary.percentage >= 75
              ? 'bg-amber-500'
              : 'bg-emerald-600';

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                            {getGreeting()}, {auth.user.name}
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Pusat kendali {familyName}
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={openQuickTransaction}
                            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:flex-none sm:text-sm"
                        >
                            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Catat Transaksi</span>
                        </button>

                        <Link
                            href={route('utilities.index', { action: 'record' })}
                            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:flex-none sm:text-sm"
                        >
                            <Plus className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                            <span>Catat Meteran</span>
                        </Link>

                        <Link
                            href={route('health.index', { action: 'record' })}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:w-auto sm:text-sm"
                        >
                            <Plus className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                            <span>Catat Berat Badan</span>
                        </Link>
                    </div>
                </div>
            }
        >
            <Head title="Dashboard" />

            <div className="space-y-6">
                {/* 1. Ringkasan Keuangan Bulan Ini */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-600">
                                Total Saldo Seluruh Dompet
                            </p>
                            <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                                {formatRupiah(overview.net_worth)}
                            </p>
                        </div>
                        <Link
                            href={route('wallets.index')}
                            className="inline-flex min-h-[40px] items-center text-sm font-medium text-teal-800 hover:underline"
                        >
                            Kelola dompet
                        </Link>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-200 pt-5 sm:grid-cols-3">
                        <div className="rounded-xl bg-slate-50 p-4">
                            <p className="text-xs font-medium text-slate-600">
                                Pemasukan Bulan Ini
                            </p>
                            <p className="mt-1 text-lg font-bold text-emerald-800">
                                {formatRupiah(overview.monthly_income)}
                            </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                            <p className="text-xs font-medium text-slate-600">
                                Pengeluaran Bulan Ini
                            </p>
                            <p className="mt-1 text-lg font-bold text-rose-800">
                                {formatRupiah(overview.monthly_expense)}
                            </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-medium text-slate-600">
                                    Sisa Budget Bulan Ini
                                </p>
                                {budgetSummary.has_budget && (
                                    <span className="text-xs font-semibold text-slate-700">
                                        {budgetSummary.percentage}%
                                    </span>
                                )}
                            </div>
                            {budgetSummary.has_budget ? (
                                <>
                                    <p
                                        className={`mt-1 text-lg font-bold ${
                                            budgetSummary.remaining >= 0
                                                ? 'text-teal-800'
                                                : 'text-rose-800'
                                        }`}
                                    >
                                        {formatRupiah(budgetSummary.remaining)}
                                    </p>
                                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                                        <div
                                            className={`h-full rounded-full ${budgetBarColor}`}
                                            style={{
                                                width: `${Math.min(100, budgetSummary.percentage)}%`,
                                            }}
                                        />
                                    </div>
                                </>
                            ) : (
                                <Link
                                    href={route('budgets.index')}
                                    className="mt-1.5 inline-block text-sm font-semibold text-teal-800 hover:underline"
                                >
                                    Atur pos anggaran
                                </Link>
                            )}
                        </div>
                    </div>
                </section>

                {/* 2. Tagihan Tetap Terdekat & Progres Target Tabungan */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Tagihan Tetap Terdekat */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <CalendarClock
                                    className="h-4 w-4 text-teal-700"
                                    aria-hidden="true"
                                />
                                <h2 className="text-base font-semibold text-slate-900">
                                    Tagihan Tetap Terdekat
                                </h2>
                            </div>
                            <Link
                                href={route('recurring-expenses.index')}
                                className="text-xs font-semibold text-teal-800 hover:underline"
                            >
                                Lihat semua
                            </Link>
                        </div>

                        {upcomingBills.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
                                Belum ada tagihan rutin. Tambahkan tagihan bulanan agar tidak terlewat.
                            </p>
                        ) : (
                            <ul className="divide-y divide-slate-200">
                                {upcomingBills.map((bill) => (
                                    <li
                                        key={bill.id}
                                        className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <p className="truncate text-sm font-semibold text-slate-900">
                                                    {bill.title}
                                                </p>
                                                <span
                                                    className={`rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${
                                                        BILL_STATUS_STYLE[bill.status] ||
                                                        BILL_STATUS_STYLE.upcoming
                                                    }`}
                                                >
                                                    {bill.status_label}
                                                </span>
                                            </div>
                                            <p className="mt-0.5 text-xs text-slate-600">
                                                {formatDateId(bill.next_due_date)} · {bill.wallet_name}
                                            </p>
                                        </div>
                                        <p className="shrink-0 text-sm font-bold text-slate-900">
                                            {formatRupiah(bill.amount)}
                                        </p>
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
                                <h2 className="text-base font-semibold text-slate-900">
                                    Target Tabungan Aktif
                                </h2>
                            </div>
                            <Link
                                href={route('saving-goals.index')}
                                className="text-xs font-semibold text-teal-800 hover:underline"
                            >
                                Lihat semua
                            </Link>
                        </div>

                        {activeGoals.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
                                Belum ada target tabungan aktif. Buat target untuk dana darurat atau pendidikan anak.
                            </p>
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
                                        <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                                            <div
                                                className="h-full rounded-full bg-teal-700"
                                                style={{
                                                    width: `${goal.progress_percentage}%`,
                                                }}
                                            />
                                        </div>
                                        <p className="mt-1 text-xs text-slate-600">
                                            {formatRupiah(goal.current_amount)} dari{' '}
                                            {formatRupiah(goal.target_amount)}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                {/* 3. Utilitas Listrik & Air + Berat Badan Anggota Keluarga */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Ringkasan Utilitas */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Zap
                                    className="h-4 w-4 text-teal-700"
                                    aria-hidden="true"
                                />
                                <h2 className="text-base font-semibold text-slate-900">
                                    Utilitas Bulan Berjalan
                                </h2>
                            </div>
                            <Link
                                href={route('utilities.index')}
                                className="text-xs font-semibold text-teal-800 hover:underline"
                            >
                                Detail meteran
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
                                    {formatUnit(utilitySummary.electricity.usage)} kWh
                                </p>
                                <p className="mt-0.5 text-xs text-slate-600">
                                    Est. {formatRupiah(utilitySummary.electricity.cost)}
                                </p>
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
                                    {formatUnit(utilitySummary.water.usage)} m³
                                </p>
                                <p className="mt-0.5 text-xs text-slate-600">
                                    Est. {formatRupiah(utilitySummary.water.cost)}
                                </p>
                            </Link>
                        </div>
                    </section>

                    {/* Ringkasan Berat Badan Anggota Keluarga */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <HeartPulse
                                    className="h-4 w-4 text-teal-700"
                                    aria-hidden="true"
                                />
                                <h2 className="text-base font-semibold text-slate-900">
                                    Berat Badan Anggota Keluarga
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
                                                {member.bmi_label && (
                                                    <p className="text-xs font-medium text-teal-800">
                                                        {member.bmi_label}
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

                {/* 4. Transaksi Terbaru */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="mb-4 flex items-center justify-between gap-2">
                        <h2 className="text-base font-semibold text-slate-900">
                            Transaksi Terbaru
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
                            Belum ada transaksi tercatat. Klik Catat Transaksi untuk memulai.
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
