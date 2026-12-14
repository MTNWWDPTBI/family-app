import CategoryIcon from '@/Components/CategoryIcon';
import {
    formatNumericInput,
    formatRupiah,
    stripNonDigits,
    todayIso,
} from '@/utils/format';
import { router, useForm, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    ArrowDownLeft,
    ArrowLeftRight,
    ArrowUpRight,
    Camera,
    HeartPulse,
    Wallet,
    X,
    Zap,
} from 'lucide-react';
import { useEffect, useMemo } from 'react';

const TYPE_OPTIONS = [
    { value: 'expense', label: 'Pengeluaran', icon: ArrowUpRight },
    { value: 'income', label: 'Pemasukan', icon: ArrowDownLeft },
    { value: 'transfer', label: 'Transfer', icon: ArrowLeftRight },
];

export default function QuickAddTransactionDrawer({
    isOpen,
    onClose,
    editingTransaction = null,
}) {
    const { quickAdd } = usePage().props;
    const wallets = quickAdd?.wallets ?? [];
    const categories = quickAdd?.categories ?? [];

    const isEditing = Boolean(editingTransaction);

    const { data, setData, post, processing, errors, reset, clearErrors, transform } =
        useForm({
            type: 'expense',
            wallet_id: wallets[0]?.id ? String(wallets[0].id) : '',
            destination_wallet_id: wallets[1]?.id ? String(wallets[1].id) : '',
            category_id: '',
            amount: '',
            transaction_date: todayIso(),
            note: '',
            attachment: null,
        });

    const filteredCategories = useMemo(
        () => categories.filter((cat) => cat.type === data.type),
        [categories, data.type],
    );

    useEffect(() => {
        if (!isOpen) return;

        clearErrors();

        if (editingTransaction) {
            setData({
                type: editingTransaction.type,
                wallet_id: String(editingTransaction.wallet_id ?? ''),
                destination_wallet_id: editingTransaction.destination_wallet_id
                    ? String(editingTransaction.destination_wallet_id)
                    : '',
                category_id: editingTransaction.category_id
                    ? String(editingTransaction.category_id)
                    : '',
                amount: String(Math.round(Number(editingTransaction.amount ?? 0))),
                transaction_date: editingTransaction.transaction_date || todayIso(),
                note: editingTransaction.note || '',
                attachment: null,
            });
        } else {
            const defaultExpenseCat = categories.find((c) => c.type === 'expense');
            setData({
                type: 'expense',
                wallet_id: wallets[0]?.id ? String(wallets[0].id) : '',
                destination_wallet_id: wallets[1]?.id ? String(wallets[1].id) : '',
                category_id: defaultExpenseCat ? String(defaultExpenseCat.id) : '',
                amount: '',
                transaction_date: todayIso(),
                note: '',
                attachment: null,
            });
        }
    }, [isOpen, editingTransaction]);

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const handleTypeChange = (nextType) => {
        const nextCategory =
            nextType === 'transfer'
                ? ''
                : String(categories.find((c) => c.type === nextType)?.id ?? '');

        let nextDestination = data.destination_wallet_id;
        if (
            nextType === 'transfer' &&
            (!nextDestination || nextDestination === data.wallet_id)
        ) {
            const otherWallet = wallets.find(
                (w) => String(w.id) !== String(data.wallet_id),
            );
            nextDestination = otherWallet ? String(otherWallet.id) : '';
        }

        setData((prev) => ({
            ...prev,
            type: nextType,
            category_id: nextCategory,
            destination_wallet_id: nextType === 'transfer' ? nextDestination : '',
        }));
    };

    const handleQuickNavigate = (href) => {
        onClose();
        router.visit(href);
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const options = {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onClose();
            },
        };

        if (isEditing) {
            transform((payload) => ({
                ...payload,
                _method: 'patch',
            }));
            post(route('transactions.update', editingTransaction.id), options);
        } else {
            transform((payload) => payload);
            post(route('transactions.store'), options);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="quick-add-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            onClose();
                        }
                    }}
                >
                    <motion.div
                        initial={{ y: '100%', opacity: 0.9 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: '100%', opacity: 0.85 }}
                        transition={{
                            type: 'spring',
                            damping: 30,
                            stiffness: 340,
                        }}
                        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-6"
                    >
                        {/* Mobile sheet handle */}
                        <div
                            className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden"
                            aria-hidden="true"
                        />

                        <div className="mb-4 flex items-center justify-between gap-3">
                            <div>
                                <h2
                                    id="quick-add-title"
                                    className="text-lg font-semibold text-slate-900"
                                >
                                    {isEditing ? 'Edit Transaksi' : 'Aksi Cepat Family Apps'}
                                </h2>
                                <p className="text-xs text-slate-600">
                                    {isEditing
                                        ? 'Perbarui data transaksi dan saldo dompet otomatis.'
                                        : 'Catat transaksi langsung di sini atau pilih modul lainnya.'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Tutup drawer aksi cepat"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        {/* 3 Quick Action Shortcuts (visible when not editing) */}
                        {!isEditing && (
                            <div className="mb-5 grid grid-cols-3 gap-2">
                                <div className="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border-2 border-teal-700 bg-teal-50 px-2 py-2 text-center text-teal-900">
                                    <Wallet
                                        className="h-4 w-4 text-teal-700"
                                        aria-hidden="true"
                                    />
                                    <span className="text-[11px] font-semibold leading-tight">
                                        Catat Transaksi
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleQuickNavigate(
                                            route('utilities.index', {
                                                action: 'record',
                                            }),
                                        )
                                    }
                                    className="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-center text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                >
                                    <Zap
                                        className="h-4 w-4 text-amber-600"
                                        aria-hidden="true"
                                    />
                                    <span className="text-[11px] font-semibold leading-tight">
                                        Catat Meteran
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleQuickNavigate(
                                            route('health.index', {
                                                action: 'record',
                                            }),
                                        )
                                    }
                                    className="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-center text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                >
                                    <HeartPulse
                                        className="h-4 w-4 text-rose-600"
                                        aria-hidden="true"
                                    />
                                    <span className="text-[11px] font-semibold leading-tight">
                                        Catat Kesehatan
                                    </span>
                                </button>
                            </div>
                        )}

                        {wallets.length === 0 ? (
                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                                Belum ada dompet aktif. Tambahkan dompet terlebih dahulu di menu Keuangan agar bisa mencatat transaksi.
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div
                                    role="tablist"
                                    aria-label="Tipe transaksi"
                                    className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1"
                                >
                                    {TYPE_OPTIONS.map((opt) => {
                                        const Icon = opt.icon;
                                        const active = data.type === opt.value;
                                        return (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                role="tab"
                                                aria-selected={active}
                                                onClick={() => handleTypeChange(opt.value)}
                                                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                                    active
                                                        ? 'bg-teal-700 text-white'
                                                        : 'text-slate-700 hover:bg-white'
                                                }`}
                                            >
                                                <Icon
                                                    className="h-4 w-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <span>{opt.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div>
                                    <label
                                        htmlFor="trx-amount"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Nominal (Rupiah)
                                    </label>
                                    <div className="relative mt-1.5">
                                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-600">
                                            Rp
                                        </span>
                                        <input
                                            id="trx-amount"
                                            type="text"
                                            inputMode="numeric"
                                            autoComplete="off"
                                            value={formatNumericInput(data.amount)}
                                            onChange={(e) =>
                                                setData(
                                                    'amount',
                                                    stripNonDigits(e.target.value),
                                                )
                                            }
                                            placeholder="0"
                                            required
                                            className="block min-h-[48px] w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-11 pr-3.5 text-lg font-bold text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                        />
                                    </div>
                                    {errors.amount && (
                                        <p
                                            role="alert"
                                            className="mt-1 text-sm font-medium text-red-700"
                                        >
                                            {errors.amount}
                                        </p>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <label
                                            htmlFor="trx-wallet"
                                            className="block text-sm font-medium text-slate-900"
                                        >
                                            {data.type === 'income'
                                                ? 'Dompet Tujuan'
                                                : 'Dompet Sumber'}
                                        </label>
                                        <select
                                            id="trx-wallet"
                                            value={data.wallet_id}
                                            onChange={(e) =>
                                                setData('wallet_id', e.target.value)
                                            }
                                            required
                                            className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                        >
                                            <option value="">Pilih dompet</option>
                                            {wallets.map((w) => (
                                                <option key={w.id} value={w.id}>
                                                    {w.name} ({formatRupiah(w.current_balance)})
                                                </option>
                                            ))}
                                        </select>
                                        {errors.wallet_id && (
                                            <p
                                                role="alert"
                                                className="mt-1 text-sm font-medium text-red-700"
                                            >
                                                {errors.wallet_id}
                                            </p>
                                        )}
                                    </div>

                                    {data.type === 'transfer' ? (
                                        <div>
                                            <label
                                                htmlFor="trx-dest-wallet"
                                                className="block text-sm font-medium text-slate-900"
                                            >
                                                Dompet Tujuan Transfer
                                            </label>
                                            <select
                                                id="trx-dest-wallet"
                                                value={data.destination_wallet_id}
                                                onChange={(e) =>
                                                    setData(
                                                        'destination_wallet_id',
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                                className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                            >
                                                <option value="">Pilih dompet tujuan</option>
                                                {wallets
                                                    .filter(
                                                        (w) =>
                                                            String(w.id) !==
                                                            String(data.wallet_id),
                                                    )
                                                    .map((w) => (
                                                        <option key={w.id} value={w.id}>
                                                            {w.name} (
                                                            {formatRupiah(w.current_balance)})
                                                        </option>
                                                    ))}
                                            </select>
                                            {errors.destination_wallet_id && (
                                                <p
                                                    role="alert"
                                                    className="mt-1 text-sm font-medium text-red-700"
                                                >
                                                    {errors.destination_wallet_id}
                                                </p>
                                            )}
                                        </div>
                                    ) : (
                                        <div>
                                            <label
                                                htmlFor="trx-date"
                                                className="block text-sm font-medium text-slate-900"
                                            >
                                                Tanggal
                                            </label>
                                            <input
                                                id="trx-date"
                                                type="date"
                                                value={data.transaction_date}
                                                onChange={(e) =>
                                                    setData(
                                                        'transaction_date',
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                                className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                            />
                                            {errors.transaction_date && (
                                                <p
                                                    role="alert"
                                                    className="mt-1 text-sm font-medium text-red-700"
                                                >
                                                    {errors.transaction_date}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Visual Category Picker with Icon & Color from `categories` */}
                                {data.type !== 'transfer' && (
                                    <fieldset>
                                        <legend className="block text-sm font-medium text-slate-900">
                                            Pilih Kategori
                                        </legend>
                                        <div className="mt-2 grid max-h-44 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                                            {filteredCategories.map((cat) => {
                                                const selected =
                                                    String(data.category_id) ===
                                                    String(cat.id);
                                                return (
                                                    <button
                                                        key={cat.id}
                                                        type="button"
                                                        aria-pressed={selected}
                                                        onClick={() =>
                                                            setData(
                                                                'category_id',
                                                                String(cat.id),
                                                            )
                                                        }
                                                        className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                                            selected
                                                                ? 'border-teal-700 bg-teal-50 font-semibold text-teal-950 ring-1 ring-teal-700'
                                                                : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                                                        }`}
                                                    >
                                                        <span
                                                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                                                            style={{
                                                                backgroundColor:
                                                                    cat.color || '#0F766E',
                                                            }}
                                                        >
                                                            <CategoryIcon
                                                                name={cat.icon}
                                                                className="h-3.5 w-3.5"
                                                            />
                                                        </span>
                                                        <span className="truncate">
                                                            {cat.name}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        {errors.category_id && (
                                            <p
                                                role="alert"
                                                className="mt-1 text-sm font-medium text-red-700"
                                            >
                                                {errors.category_id}
                                            </p>
                                        )}
                                    </fieldset>
                                )}

                                {data.type === 'transfer' && (
                                    <div>
                                        <label
                                            htmlFor="trx-date-transfer"
                                            className="block text-sm font-medium text-slate-900"
                                        >
                                            Tanggal Transfer
                                        </label>
                                        <input
                                            id="trx-date-transfer"
                                            type="date"
                                            value={data.transaction_date}
                                            onChange={(e) =>
                                                setData(
                                                    'transaction_date',
                                                    e.target.value,
                                                )
                                            }
                                            required
                                            className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                        />
                                    </div>
                                )}

                                <div>
                                    <label
                                        htmlFor="trx-note"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Catatan (Opsional)
                                    </label>
                                    <input
                                        id="trx-note"
                                        type="text"
                                        value={data.note}
                                        onChange={(e) => setData('note', e.target.value)}
                                        placeholder="Contoh: Belanja sayur mingguan"
                                        maxLength={500}
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {errors.note && (
                                        <p
                                            role="alert"
                                            className="mt-1 text-sm font-medium text-red-700"
                                        >
                                            {errors.note}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="trx-attachment"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Foto Struk (Opsional)
                                    </label>
                                    <div className="mt-1.5">
                                        <label
                                            htmlFor="trx-attachment"
                                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                                        >
                                            <Camera
                                                className="h-4 w-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            <span className="truncate">
                                                {data.attachment
                                                    ? data.attachment.name
                                                    : 'Ambil / Pilih Foto Struk'}
                                            </span>
                                        </label>
                                        <input
                                            id="trx-attachment"
                                            type="file"
                                            accept="image/*"
                                            capture="environment"
                                            onChange={(e) =>
                                                setData(
                                                    'attachment',
                                                    e.target.files?.[0] ?? null,
                                                )
                                            }
                                            className="sr-only"
                                        />
                                    </div>
                                    {errors.attachment && (
                                        <p
                                            role="alert"
                                            className="mt-1 text-sm font-medium text-red-700"
                                        >
                                            {errors.attachment}
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:bg-slate-400"
                                    >
                                        {processing
                                            ? 'Menyimpan...'
                                            : isEditing
                                              ? 'Simpan Perubahan'
                                              : 'Simpan Transaksi'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
