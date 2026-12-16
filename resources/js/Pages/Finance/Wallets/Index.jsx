import AnimatedNumber from '@/Components/AnimatedNumber';
import FinanceTabs from '@/Components/FinanceTabs';
import FormErrorSummary from '@/Components/FormErrorSummary';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    formatNumericInput,
    formatRupiah,
    normalizeDateForSubmit,
    parseCurrencyForSubmit,
    stripNonDigits,
    todayIso,
    WALLET_TYPE_LABELS,
} from '@/utils/format';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeftRight,
    Banknote,
    Building2,
    Pencil,
    PiggyBank,
    Plus,
    Smartphone,
    Trash2,
    User,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

const WALLET_TYPE_ICONS = {
    bank: Building2,
    ewallet: Smartphone,
    cash: Banknote,
    saving: PiggyBank,
};

export default function WalletsIndex({ wallets, summary }) {
    const { errors: pageErrors } = usePage().props;
    const [modalOpen, setModalOpen] = useState(false);
    const [editingWallet, setEditingWallet] = useState(null);
    const [transferModalOpen, setTransferModalOpen] = useState(false);

    const activeWallets = wallets.filter((w) => w.is_active);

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
        name: '',
        type: 'bank',
        ownership: 'shared',
        initial_balance: '0',
        is_active: true,
    });

    const transferForm = useForm({
        type: 'transfer',
        wallet_id: activeWallets[0]?.id ? String(activeWallets[0].id) : '',
        destination_wallet_id: activeWallets[1]?.id
            ? String(activeWallets[1].id)
            : '',
        amount: '',
        transaction_date: todayIso(),
        note: '',
    });

    useEffect(() => {
        if (!modalOpen && !transferModalOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setModalOpen(false);
                setTransferModalOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [modalOpen, transferModalOpen]);

    const openTransferModal = () => {
        transferForm.clearErrors();
        transferForm.setData({
            type: 'transfer',
            wallet_id: activeWallets[0]?.id ? String(activeWallets[0].id) : '',
            destination_wallet_id: activeWallets[1]?.id
                ? String(activeWallets[1].id)
                : '',
            amount: '',
            transaction_date: todayIso(),
            note: '',
        });
        setTransferModalOpen(true);
    };

    const handleTransferSubmit = (e) => {
        e.preventDefault();
        transferForm.transform((payload) => ({
            ...payload,
            type: 'transfer',
            amount: parseCurrencyForSubmit(payload.amount),
            transaction_date: normalizeDateForSubmit(payload.transaction_date),
        }));
        transferForm.post(route('transactions.store'), {
            preserveScroll: true,
            onSuccess: () => {
                transferForm.reset('amount', 'note');
                setTransferModalOpen(false);
            },
        });
    };

    const openCreateModal = () => {
        clearErrors();
        setEditingWallet(null);
        setData({
            name: '',
            type: 'bank',
            ownership: 'shared',
            initial_balance: '0',
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEditModal = (wallet) => {
        clearErrors();
        setEditingWallet(wallet);
        setData({
            name: wallet.name,
            type: wallet.type,
            ownership: wallet.is_shared ? 'shared' : 'personal',
            initial_balance: String(Math.round(Number(wallet.initial_balance ?? 0))),
            is_active: Boolean(wallet.is_active),
        });
        setModalOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        transform((payload) => ({
            ...payload,
            initial_balance: parseCurrencyForSubmit(payload.initial_balance, {
                defaultValue: 0,
            }),
        }));

        const payload = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setModalOpen(false);
            },
        };

        if (editingWallet) {
            patch(route('wallets.update', editingWallet.id), payload);
        } else {
            post(route('wallets.store'), payload);
        }
    };

    const handleDelete = (wallet) => {
        if (
            !window.confirm(
                `Hapus dompet "${wallet.name}"? Dompet yang sudah punya transaksi sebaiknya dinonaktifkan saja.`,
            )
        ) {
            return;
        }

        router.delete(route('wallets.destroy', wallet.id), {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                            Dompet Keluarga
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Kelola rekening bank, e-wallet, tunai, dan tabungan bersama maupun pribadi.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {activeWallets.length >= 2 && (
                            <button
                                type="button"
                                onClick={openTransferModal}
                                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                            >
                                <ArrowLeftRight
                                    className="h-4 w-4 text-teal-700"
                                    aria-hidden="true"
                                />
                                <span>Transfer Antar Dompet</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>Tambah Dompet</span>
                        </button>
                    </div>
                </div>
            }
        >
            <Head title="Dompet Keluarga" />

            <div className="space-y-6">
                <FinanceTabs />
                {pageErrors?.wallet && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                    >
                        {pageErrors.wallet}
                    </div>
                )}

                {/* Net Worth Summary */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <p className="text-sm font-medium text-slate-600">
                        Total Kekayaan Bersih Keluarga ({summary.active_count} dompet aktif)
                    </p>
                    <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                        <AnimatedNumber value={summary.net_worth} format="rupiah" />
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
                        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                            <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                                <Users className="h-4 w-4 text-teal-700" aria-hidden="true" />
                                Dompet Bersama
                            </span>
                            <span className="text-sm font-semibold text-slate-900">
                                {formatRupiah(summary.shared_total)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                            <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                                <User className="h-4 w-4 text-slate-600" aria-hidden="true" />
                                Dompet Pribadi
                            </span>
                            <span className="text-sm font-semibold text-slate-900">
                                {formatRupiah(summary.personal_total)}
                            </span>
                        </div>
                    </div>
                </section>

                {/* Wallet Cards */}
                {wallets.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                        <p className="text-base font-semibold text-slate-900">
                            Belum ada dompet
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                            Tambahkan dompet pertama Anda untuk mulai mencatat saldo keluarga.
                        </p>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>Tambah Dompet</span>
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {wallets.map((wallet) => {
                            const Icon = WALLET_TYPE_ICONS[wallet.type] || Building2;
                            return (
                                <article
                                    key={wallet.id}
                                    className={`rounded-2xl border bg-white p-5 ${
                                        wallet.is_active
                                            ? 'border-slate-200'
                                            : 'border-slate-200 bg-slate-50/80 opacity-80'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                                                <Icon className="h-5 w-5" aria-hidden="true" />
                                            </span>
                                            <div className="min-w-0">
                                                <h2 className="truncate text-base font-semibold text-slate-900">
                                                    {wallet.name}
                                                </h2>
                                                <p className="text-xs text-slate-600">
                                                    {WALLET_TYPE_LABELS[wallet.type] || wallet.type} ·{' '}
                                                    {wallet.is_shared
                                                        ? 'Dompet Bersama'
                                                        : `Pribadi (${wallet.owner_name || 'Anggota'})`}
                                                </p>
                                            </div>
                                        </div>

                                        {!wallet.is_active && (
                                            <span className="shrink-0 rounded-md bg-slate-200 px-2 py-1 text-xs font-medium text-slate-700">
                                                Nonaktif
                                            </span>
                                        )}
                                    </div>

                                    <div className="mt-4">
                                        <p className="text-xs text-slate-600">Saldo Saat Ini</p>
                                        <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
                                            {formatRupiah(wallet.current_balance)}
                                        </p>
                                    </div>

                                    <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(wallet)}
                                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                        >
                                            <Pencil className="h-4 w-4" aria-hidden="true" />
                                            <span>Edit</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(wallet)}
                                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                                        >
                                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                                            <span>Hapus</span>
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Create / Edit Wallet Modal */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="wallet-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setModalOpen(false);
                        }
                    }}
                >
                    <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:max-w-md sm:rounded-2xl sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <h2
                                id="wallet-modal-title"
                                className="text-lg font-semibold text-slate-900"
                            >
                                {editingWallet ? 'Edit Dompet' : 'Tambah Dompet Baru'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                aria-label="Tutup modal dompet"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <FormErrorSummary errors={errors} />
                            <div>
                                <label
                                    htmlFor="wallet-name"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Nama Dompet
                                </label>
                                <input
                                    id="wallet-name"
                                    type="text"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="Contoh: BCA Utama atau GoPay"
                                    required
                                    className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                />
                                {errors.name && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {errors.name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="wallet-type"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Jenis Dompet
                                </label>
                                <select
                                    id="wallet-type"
                                    value={data.type}
                                    onChange={(e) => setData('type', e.target.value)}
                                    className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                >
                                    <option value="bank">Bank</option>
                                    <option value="ewallet">E-Wallet</option>
                                    <option value="cash">Tunai</option>
                                    <option value="saving">Tabungan</option>
                                </select>
                            </div>

                            <fieldset>
                                <legend className="block text-sm font-medium text-slate-900">
                                    Kepemilikan Dompet
                                </legend>
                                <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                                    {[
                                        { value: 'shared', label: 'Dompet Bersama' },
                                        { value: 'personal', label: 'Dompet Pribadi' },
                                    ].map((opt) => (
                                        <label
                                            key={opt.value}
                                            className={`flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${
                                                data.ownership === opt.value
                                                    ? 'border-teal-700 bg-teal-50 text-teal-900'
                                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="ownership"
                                                value={opt.value}
                                                checked={data.ownership === opt.value}
                                                onChange={(e) =>
                                                    setData('ownership', e.target.value)
                                                }
                                                className="h-4 w-4 border-slate-400 text-teal-700 focus:ring-teal-700"
                                            />
                                            <span>{opt.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>

                            <div>
                                <label
                                    htmlFor="wallet-balance"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Saldo Awal (Rupiah)
                                </label>
                                <div className="relative mt-1.5">
                                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-600">
                                        Rp
                                    </span>
                                    <input
                                        id="wallet-balance"
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="off"
                                        value={formatNumericInput(data.initial_balance)}
                                        onChange={(e) =>
                                            setData(
                                                'initial_balance',
                                                stripNonDigits(e.target.value) || '0',
                                            )
                                        }
                                        required
                                        className="block min-h-[44px] w-full rounded-lg border border-slate-300 py-2 pl-11 pr-3.5 text-sm font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                </div>
                                {errors.initial_balance && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {errors.initial_balance}
                                    </p>
                                )}
                            </div>

                            {editingWallet && (
                                <label className="flex min-h-[44px] items-center gap-2.5 text-sm font-medium text-slate-800">
                                    <input
                                        type="checkbox"
                                        checked={data.is_active}
                                        onChange={(e) =>
                                            setData('is_active', e.target.checked)
                                        }
                                        className="h-4 w-4 rounded border-slate-400 text-teal-700 focus:ring-teal-700"
                                    />
                                    <span>Dompet aktif (dihitung dalam kekayaan bersih)</span>
                                </label>
                            )}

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
                                        : editingWallet
                                          ? 'Simpan Perubahan'
                                          : 'Tambah Dompet'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Transfer Antar Dompet Modal */}
            {transferModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="transfer-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setTransferModalOpen(false);
                        }
                    }}
                >
                    <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:max-w-md sm:rounded-2xl sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2
                                    id="transfer-modal-title"
                                    className="text-lg font-semibold text-slate-900"
                                >
                                    Transfer Antar Dompet
                                </h2>
                                <p className="text-xs text-slate-600">
                                    Saldo kedua dompet diperbarui otomatis tanpa mempengaruhi rekap pemasukan/pengeluaran.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setTransferModalOpen(false)}
                                aria-label="Tutup modal transfer"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleTransferSubmit} className="space-y-4">
                            <FormErrorSummary errors={transferForm.errors} />
                            <div>
                                <label
                                    htmlFor="tf-source"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Dompet Asal
                                </label>
                                <select
                                    id="tf-source"
                                    value={transferForm.data.wallet_id}
                                    onChange={(e) => {
                                        const nextSource = e.target.value;
                                        let nextDest =
                                            transferForm.data
                                                .destination_wallet_id;
                                        if (
                                            String(nextDest) ===
                                            String(nextSource)
                                        ) {
                                            const other = activeWallets.find(
                                                (w) =>
                                                    String(w.id) !==
                                                    String(nextSource),
                                            );
                                            nextDest = other
                                                ? String(other.id)
                                                : '';
                                        }
                                        transferForm.setData((prev) => ({
                                            ...prev,
                                            wallet_id: nextSource,
                                            destination_wallet_id: nextDest,
                                        }));
                                    }}
                                    required
                                    className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                >
                                    <option value="">Pilih dompet asal</option>
                                    {activeWallets.map((w) => (
                                        <option key={w.id} value={w.id}>
                                            {w.name} ({formatRupiah(w.current_balance)})
                                        </option>
                                    ))}
                                </select>
                                {transferForm.errors.wallet_id && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {transferForm.errors.wallet_id}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="tf-dest"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Dompet Tujuan
                                </label>
                                <select
                                    id="tf-dest"
                                    value={transferForm.data.destination_wallet_id}
                                    onChange={(e) =>
                                        transferForm.setData(
                                            'destination_wallet_id',
                                            e.target.value,
                                        )
                                    }
                                    required
                                    className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                >
                                    <option value="">Pilih dompet tujuan</option>
                                    {activeWallets
                                        .filter(
                                            (w) =>
                                                String(w.id) !==
                                                String(transferForm.data.wallet_id),
                                        )
                                        .map((w) => (
                                            <option key={w.id} value={w.id}>
                                                {w.name} ({formatRupiah(w.current_balance)})
                                            </option>
                                        ))}
                                </select>
                                {transferForm.errors.destination_wallet_id && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {transferForm.errors.destination_wallet_id}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="tf-amount"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Nominal Transfer (Rupiah)
                                </label>
                                <div className="relative mt-1.5">
                                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-600">
                                        Rp
                                    </span>
                                    <input
                                        id="tf-amount"
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="off"
                                        value={formatNumericInput(
                                            transferForm.data.amount,
                                        )}
                                        onChange={(e) =>
                                            transferForm.setData(
                                                'amount',
                                                stripNonDigits(e.target.value),
                                            )
                                        }
                                        placeholder="0"
                                        required
                                        className="block min-h-[48px] w-full rounded-lg border border-slate-300 py-2 pl-11 pr-3.5 text-base font-bold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                </div>
                                {transferForm.errors.amount && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {transferForm.errors.amount}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="tf-date"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Tanggal
                                    </label>
                                    <input
                                        id="tf-date"
                                        type="date"
                                        value={transferForm.data.transaction_date}
                                        onChange={(e) =>
                                            transferForm.setData(
                                                'transaction_date',
                                                e.target.value,
                                            )
                                        }
                                        required
                                        className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {transferForm.errors.transaction_date && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {transferForm.errors.transaction_date}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="tf-note"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Catatan (Opsional)
                                    </label>
                                    <input
                                        id="tf-note"
                                        type="text"
                                        value={transferForm.data.note}
                                        onChange={(e) =>
                                            transferForm.setData('note', e.target.value)
                                        }
                                        placeholder="Contoh: Top-up GoPay"
                                        className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {transferForm.errors.note && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {transferForm.errors.note}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setTransferModalOpen(false)}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={transferForm.processing}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-400"
                                >
                                    {transferForm.processing
                                        ? 'Memproses...'
                                        : 'Proses Transfer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
