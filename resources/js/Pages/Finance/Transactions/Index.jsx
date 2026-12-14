import FinanceTabs from '@/Components/FinanceTabs';
import QuickAddTransactionDrawer from '@/Components/QuickAddTransactionDrawer';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatDateId, formatRupiah } from '@/utils/format';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowLeftRight,
    ArrowUpRight,
    Pencil,
    Plus,
    Search,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';

const TYPE_LABELS = {
    '': 'Semua',
    expense: 'Pengeluaran',
    income: 'Pemasukan',
    transfer: 'Transfer',
};

export default function TransactionsIndex({ transactions, wallets, filters }) {
    const [search, setSearch] = useState(filters.search || '');
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState(null);

    const applyFilter = (nextParams) => {
        router.get(
            route('transactions.index'),
            {
                type: filters.type || undefined,
                wallet_id: filters.wallet_id || undefined,
                search: search || undefined,
                ...nextParams,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        applyFilter({ search: search || undefined });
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
                `Hapus transaksi sebesar ${formatRupiah(trx.amount)}? Saldo dompet akan otomatis dikalkulasi ulang.`,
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
                            Semua pemasukan, pengeluaran, dan transfer antar-dompet keluarga.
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
                {/* Filter Bar */}
                <section className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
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

                        <div className="flex flex-col gap-2 sm:flex-row">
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

                            <form onSubmit={handleSearchSubmit} className="relative">
                                <Search
                                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                                    aria-hidden="true"
                                />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari catatan atau kategori..."
                                    aria-label="Cari transaksi"
                                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 sm:w-56"
                                />
                            </form>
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
                                        <span
                                            className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                                trx.type === 'income'
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : trx.type === 'expense'
                                                      ? 'bg-rose-50 text-rose-700'
                                                      : 'bg-slate-100 text-slate-700'
                                            }`}
                                        >
                                            {trx.type === 'income' ? (
                                                <ArrowDownLeft
                                                    className="h-5 w-5"
                                                    aria-hidden="true"
                                                />
                                            ) : trx.type === 'expense' ? (
                                                <ArrowUpRight
                                                    className="h-5 w-5"
                                                    aria-hidden="true"
                                                />
                                            ) : (
                                                <ArrowLeftRight
                                                    className="h-5 w-5"
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </span>

                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-slate-900">
                                                {trx.type === 'transfer'
                                                    ? `Transfer: ${trx.wallet_name} ke ${trx.destination_wallet_name}`
                                                    : trx.category_name || 'Tanpa Kategori'}
                                            </p>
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
                                            className={`text-base font-bold ${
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
        </AuthenticatedLayout>
    );
}
