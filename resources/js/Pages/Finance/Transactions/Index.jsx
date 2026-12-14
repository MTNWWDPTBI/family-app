import AnimatedNumber from '@/Components/AnimatedNumber';
import CategoryIcon from '@/Components/CategoryIcon';
import FinanceTabs from '@/Components/FinanceTabs';
import QuickAddTransactionDrawer from '@/Components/QuickAddTransactionDrawer';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatDateId, formatRupiah } from '@/utils/format';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeftRight,
    Image as ImageIcon,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const TYPE_LABELS = {
    '': 'Semua',
    expense: 'Pengeluaran',
    income: 'Pemasukan',
    transfer: 'Transfer',
};

export default function TransactionsIndex({
    transactions,
    wallets,
    categories,
    filters,
    filteredSummary,
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState(null);
    const [previewTrx, setPreviewTrx] = useState(null);
    const isFirstRender = useRef(true);

    const applyFilter = (nextParams) => {
        const merged = {
            type: filters.type || undefined,
            wallet_id: filters.wallet_id || undefined,
            category_id: filters.category_id || undefined,
            date_from: filters.date_from || undefined,
            date_to: filters.date_to || undefined,
            search: search || undefined,
            ...nextParams,
        };

        router.get(route('transactions.index'), merged, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    // Real-time debounced search
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timer = window.setTimeout(() => {
            applyFilter({ search: search || undefined });
        }, 350);

        return () => window.clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        if (!previewTrx) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setPreviewTrx(null);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [previewTrx]);

    const hasActiveFilter = Boolean(
        filters.type ||
            filters.wallet_id ||
            filters.category_id ||
            filters.date_from ||
            filters.date_to ||
            filters.search,
    );

    const resetFilters = () => {
        setSearch('');
        router.get(
            route('transactions.index'),
            {},
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const openCreate = () => {
        setEditingTransaction(null);
        setDrawerOpen(true);
    };

    const openEdit = (trx) => {
        setEditingTransaction(trx);
        setDrawerOpen(true);
    };

    const handleDelete = (trx) => {
        if (
            !window.confirm(
                `Hapus transaksi sebesar ${formatRupiah(trx.amount)}? Saldo dompet dan target terkait akan otomatis dikalkulasi ulang.`,
            )
        ) {
            return;
        }

        router.delete(route('transactions.destroy', trx.id), {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                            Riwayat Transaksi
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Filter real-time pemasukan, pengeluaran, dan transfer antar-dompet keluarga.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openCreate}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Catat Transaksi</span>
                    </button>
                </div>
            }
        >
            <Head title="Transaksi" />

            <div className="space-y-5">
                <FinanceTabs />

                {/* Filtered Summary Bar */}
                <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                        <p className="text-xs font-medium text-slate-600">
                            Total Pemasukan ({filteredSummary.count} transaksi)
                        </p>
                        <p className="mt-1 text-lg font-bold text-emerald-800">
                            <AnimatedNumber
                                value={filteredSummary.total_income}
                                format="rupiah"
                            />
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                        <p className="text-xs font-medium text-slate-600">
                            Total Pengeluaran (Hasil Filter)
                        </p>
                        <p className="mt-1 text-lg font-bold text-rose-800">
                            <AnimatedNumber
                                value={filteredSummary.total_expense}
                                format="rupiah"
                            />
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                        <p className="text-xs font-medium text-slate-600">
                            Selisih Arus Kas (Tanpa Transfer)
                        </p>
                        <p
                            className={`mt-1 text-lg font-bold ${
                                filteredSummary.net_cashflow >= 0
                                    ? 'text-teal-800'
                                    : 'text-rose-800'
                            }`}
                        >
                            <AnimatedNumber
                                value={filteredSummary.net_cashflow}
                                format="rupiah"
                            />
                        </p>
                    </div>
                </section>

                {/* Real-Time Filter Bar */}
                <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                            {Object.entries(TYPE_LABELS).map(([value, label]) => {
                                const active = (filters.type || '') === value;
                                return (
                                    <button
                                        key={label}
                                        type="button"
                                        onClick={() =>
                                            applyFilter({ type: value || undefined })
                                        }
                                        className={`min-h-[40px] rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                            active
                                                ? 'bg-teal-700 text-white'
                                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                        }`}
                                    >
                                        {label}
                                    </button>
                                );
                            })}
                        </div>

                        {hasActiveFilter && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Reset Filter</span>
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                        <select
                            aria-label="Filter berdasarkan dompet"
                            value={filters.wallet_id || ''}
                            onChange={(e) =>
                                applyFilter({
                                    wallet_id: e.target.value || undefined,
                                })
                            }
                            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                        >
                            <option value="">Semua Dompet</option>
                            {wallets.map((w) => (
                                <option key={w.id} value={w.id}>
                                    {w.name}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Filter berdasarkan kategori"
                            value={filters.category_id || ''}
                            onChange={(e) =>
                                applyFilter({
                                    category_id: e.target.value || undefined,
                                })
                            }
                            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                        >
                            <option value="">Semua Kategori</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>

                        <input
                            type="date"
                            aria-label="Dari tanggal"
                            value={filters.date_from || ''}
                            onChange={(e) =>
                                applyFilter({
                                    date_from: e.target.value || undefined,
                                })
                            }
                            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                        />

                        <input
                            type="date"
                            aria-label="Sampai tanggal"
                            value={filters.date_to || ''}
                            onChange={(e) =>
                                applyFilter({
                                    date_to: e.target.value || undefined,
                                })
                            }
                            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                        />

                        <div className="relative">
                            <Search
                                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari catatan..."
                                aria-label="Cari catatan transaksi"
                                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                            />
                        </div>
                    </div>
                </section>

                {/* Transaction List */}
                <section className="rounded-2xl border border-slate-200 bg-white">
                    {transactions.data.length === 0 ? (
                        <div className="p-8 text-center">
                            <p className="text-base font-semibold text-slate-900">
                                Tidak ada transaksi ditemukan
                            </p>
                            <p className="mt-1 text-sm text-slate-600">
                                Ubah filter pencarian atau catat transaksi baru untuk melihat riwayat di sini.
                            </p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-slate-200">
                            {transactions.data.map((trx) => (
                                <li
                                    key={trx.id}
                                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                                >
                                    <div className="flex min-w-0 items-start gap-3">
                                        {trx.type === 'transfer' ? (
                                            <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                                                <ArrowLeftRight
                                                    className="h-5 w-5"
                                                    aria-hidden="true"
                                                />
                                            </span>
                                        ) : (
                                            <span
                                                className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                                                style={{
                                                    backgroundColor:
                                                        trx.category_color ||
                                                        '#0F766E',
                                                }}
                                            >
                                                <CategoryIcon
                                                    name={trx.category_icon}
                                                    className="h-5 w-5"
                                                />
                                            </span>
                                        )}

                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <p className="text-sm font-semibold text-slate-900">
                                                    {trx.type === 'transfer'
                                                        ? trx.destination_wallet_name
                                                            ? `Transfer: ${trx.wallet_name} ke ${trx.destination_wallet_name}`
                                                            : `Alokasi Target (${trx.wallet_name})`
                                                        : trx.category_name || 'Tanpa Kategori'}
                                                </p>
                                                {trx.goal_title && (
                                                    <span className="rounded-md border border-teal-200 bg-teal-50 px-1.5 py-0.5 text-[11px] font-semibold text-teal-900">
                                                        Target: {trx.goal_title}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-0.5 text-xs text-slate-600">
                                                {formatDateId(trx.transaction_date)} ·{' '}
                                                {trx.wallet_name} · Diinput oleh{' '}
                                                <span className="font-medium text-slate-800">
                                                    {trx.user_name}
                                                </span>
                                            </p>
                                            {trx.note && (
                                                <p className="mt-1 text-xs text-slate-600">
                                                    {trx.note}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2 sm:border-0 sm:pt-0">
                                        <p
                                            className={`text-base font-bold tabular-nums ${
                                                trx.type === 'income'
                                                    ? 'text-emerald-800'
                                                    : trx.type === 'expense'
                                                      ? 'text-rose-800'
                                                      : 'text-slate-800'
                                            }`}
                                        >
                                            {trx.type === 'income'
                                                ? '+'
                                                : trx.type === 'expense'
                                                  ? '-'
                                                  : ''}
                                            {formatRupiah(trx.amount)}
                                        </p>

                                        <div className="flex items-center gap-1">
                                            {trx.attachment_url && (
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewTrx(trx)}
                                                    aria-label="Lihat foto struk"
                                                    className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                                >
                                                    <ImageIcon
                                                        className="h-4 w-4"
                                                        aria-hidden="true"
                                                    />
                                                    <span>Struk</span>
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => openEdit(trx)}
                                                aria-label="Edit transaksi"
                                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                            >
                                                <Pencil
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(trx)}
                                                aria-label="Hapus transaksi"
                                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                                            >
                                                <Trash2
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}

                    {/* Pagination */}
                    {transactions.links && transactions.links.length > 3 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
                            <p className="text-xs text-slate-600">
                                Menampilkan {transactions.from ?? 0} sampai{' '}
                                {transactions.to ?? 0} dari {transactions.total} transaksi
                            </p>
                            <div className="flex flex-wrap gap-1">
                                {transactions.links.map((link, idx) =>
                                    link.url ? (
                                        <Link
                                            key={idx}
                                            href={link.url}
                                            preserveScroll
                                            className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg px-2.5 text-xs font-medium ${
                                                link.active
                                                    ? 'bg-teal-700 text-white'
                                                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                            }`}
                                            dangerouslySetInnerHTML={{
                                                __html: link.label,
                                            }}
                                        />
                                    ) : (
                                        <span
                                            key={idx}
                                            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg px-2.5 text-xs text-slate-400"
                                            dangerouslySetInnerHTML={{
                                                __html: link.label,
                                            }}
                                        />
                                    ),
                                )}
                            </div>
                        </div>
                    )}
                </section>
            </div>

            <QuickAddTransactionDrawer
                isOpen={drawerOpen}
                onClose={() => {
                    setDrawerOpen(false);
                    setEditingTransaction(null);
                }}
                editingTransaction={editingTransaction}
            />

            {/* Receipt Attachment Preview Modal */}
            {previewTrx && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Pratinjau foto struk transaksi"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setPreviewTrx(null);
                        }
                    }}
                >
                    <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                            <div>
                                <p className="text-sm font-semibold text-slate-900">
                                    {previewTrx.category_name || 'Foto Struk Transaksi'}
                                </p>
                                <p className="text-xs text-slate-600">
                                    {formatDateId(previewTrx.transaction_date)} ·{' '}
                                    {formatRupiah(previewTrx.amount)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewTrx(null)}
                                aria-label="Tutup pratinjau struk"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>
                        <div className="bg-slate-100 p-3">
                            <img
                                src={previewTrx.attachment_url}
                                alt={`Struk transaksi ${previewTrx.category_name || ''} tanggal ${formatDateId(previewTrx.transaction_date)}`}
                                width="800"
                                height="1000"
                                className="max-h-[72dvh] w-full rounded-lg object-contain"
                            />
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
