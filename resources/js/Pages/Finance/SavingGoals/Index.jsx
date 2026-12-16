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
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import confetti from 'canvas-confetti';
import {
    CheckCircle2,
    Pencil,
    PiggyBank,
    Plus,
    Trash2,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

const GOAL_STATUS = {
    in_progress: {
        label: 'Sedang Berjalan',
        style: 'border-teal-200 bg-teal-50 text-teal-900',
    },
    achieved: {
        label: 'Tercapai',
        style: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    },
    cancelled: {
        label: 'Dibatalkan',
        style: 'border-slate-200 bg-slate-100 text-slate-700',
    },
};

export default function SavingGoalsIndex({ goals, wallets, summary }) {
    const { flash } = usePage().props;
    const [goalModalOpen, setGoalModalOpen] = useState(false);
    const [editingGoal, setEditingGoal] = useState(null);

    const [depositGoal, setDepositGoal] = useState(null);

    useEffect(() => {
        if (!flash?.goal_achieved) return;
        const prefersReducedMotion = window.matchMedia?.(
            '(prefers-reduced-motion: reduce)',
        )?.matches;
        if (prefersReducedMotion) return;

        confetti({
            particleCount: 85,
            spread: 70,
            origin: { y: 0.65 },
            colors: ['#0F766E', '#10B981', '#F59E0B', '#0284C7'],
        });
    }, [flash?.goal_achieved]);

    const goalForm = useForm({
        title: '',
        target_amount: '',
        current_amount: '0',
        start_date: todayIso(),
        deadline_date: '',
        linked_wallet_id: '',
        status: 'in_progress',
    });

    const depositForm = useForm({
        mode: 'transfer',
        amount: '',
        wallet_id: wallets[0]?.id ? String(wallets[0].id) : '',
        destination_wallet_id: wallets[1]?.id ? String(wallets[1].id) : '',
        transaction_date: todayIso(),
        note: '',
    });

    useEffect(() => {
        if (!goalModalOpen && !depositGoal) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setGoalModalOpen(false);
                setDepositGoal(null);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [goalModalOpen, depositGoal]);

    const openCreateModal = () => {
        goalForm.clearErrors();
        setEditingGoal(null);
        const savingWallet = wallets.find((w) => w.type === 'saving');
        goalForm.setData({
            title: '',
            target_amount: '',
            current_amount: '0',
            start_date: todayIso(),
            deadline_date: '',
            linked_wallet_id: savingWallet ? String(savingWallet.id) : '',
            status: 'in_progress',
        });
        setGoalModalOpen(true);
    };

    const openEditModal = (goal) => {
        goalForm.clearErrors();
        setEditingGoal(goal);
        goalForm.setData({
            title: goal.title,
            target_amount: String(Math.round(Number(goal.target_amount ?? 0))),
            current_amount: String(Math.round(Number(goal.current_amount ?? 0))),
            start_date: goal.start_date || todayIso(),
            deadline_date: goal.deadline_date || '',
            linked_wallet_id: goal.linked_wallet_id ? String(goal.linked_wallet_id) : '',
            status: goal.status,
        });
        setGoalModalOpen(true);
    };

    const openDepositModal = (goal) => {
        depositForm.clearErrors();
        const destId = goal.linked_wallet_id
            ? String(goal.linked_wallet_id)
            : String(wallets.find((w) => w.type === 'saving')?.id ?? wallets[1]?.id ?? '');
        const sourceWallet =
            wallets.find((w) => String(w.id) !== destId) ?? wallets[0];

        depositForm.setData({
            mode: wallets.length >= 2 ? 'transfer' : 'direct',
            amount: '',
            wallet_id: sourceWallet ? String(sourceWallet.id) : '',
            destination_wallet_id: destId,
            transaction_date: todayIso(),
            note: '',
        });
        setDepositGoal(goal);
    };

    const handleGoalSubmit = (e) => {
        e.preventDefault();

        goalForm.transform((payload) => ({
            ...payload,
            target_amount: parseCurrencyForSubmit(payload.target_amount),
            current_amount: parseCurrencyForSubmit(payload.current_amount, {
                defaultValue: 0,
            }),
            start_date: normalizeDateForSubmit(payload.start_date),
            deadline_date: payload.deadline_date
                ? normalizeDateForSubmit(payload.deadline_date)
                : null,
            linked_wallet_id: payload.linked_wallet_id || null,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                goalForm.reset();
                setGoalModalOpen(false);
            },
        };

        if (editingGoal) {
            goalForm.patch(route('saving-goals.update', editingGoal.id), options);
        } else {
            goalForm.post(route('saving-goals.store'), options);
        }
    };

    const handleDepositSubmit = (e) => {
        e.preventDefault();
        if (!depositGoal) return;

        depositForm.transform((payload) => {
            const cleaned = {
                mode: payload.mode,
                amount: parseCurrencyForSubmit(payload.amount),
                wallet_id: payload.wallet_id,
                transaction_date: normalizeDateForSubmit(
                    payload.transaction_date,
                ),
                note: payload.note ?? '',
            };
            if (payload.mode === 'transfer') {
                cleaned.destination_wallet_id = payload.destination_wallet_id;
            }
            return cleaned;
        });

        depositForm.post(route('saving-goals.contribute', depositGoal.id), {
            preserveScroll: true,
            onSuccess: () => {
                depositForm.reset('amount', 'note');
                setDepositGoal(null);
            },
        });
    };

    const handleDelete = (goal) => {
        if (!window.confirm(`Hapus target tabungan "${goal.title}"?`)) {
            return;
        }

        router.delete(route('saving-goals.destroy', goal.id), {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                            Target Nabung Berjangka
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Rencanakan dana darurat, pendidikan anak, atau liburan keluarga beserta rekomendasi setoran rutin.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Buat Target</span>
                    </button>
                </div>
            }
        >
            <Head title="Target Nabung Berjangka" />

            <div className="space-y-5">
                <PlanningTabs />

                {/* Summary */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-600">
                            Total Terkumpul
                        </p>
                        <p className="mt-1 text-2xl font-bold text-teal-800">
                            {formatRupiah(summary.total_saved)}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-600">
                            Total Target Aktif
                        </p>
                        <p className="mt-1 text-2xl font-bold text-slate-900">
                            {formatRupiah(summary.total_target)}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-600">
                            Status Target
                        </p>
                        <p className="mt-1 text-2xl font-bold text-slate-900">
                            {summary.achieved_count} tercapai
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                            {summary.active_count} sedang berjalan
                        </p>
                    </div>
                </section>

                {/* Goal Cards */}
                {goals.length === 0 ? (
                    <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                        <p className="text-base font-semibold text-slate-900">
                            Belum ada target tabungan
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                            Buat target tabungan pertama Anda untuk melihat rekomendasi setoran mingguan dan bulanan secara otomatis.
                        </p>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>Buat Target Pertama</span>
                        </button>
                    </section>
                ) : (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {goals.map((goal) => {
                            const statusMeta =
                                GOAL_STATUS[goal.status] || GOAL_STATUS.in_progress;

                            return (
                                <article
                                    key={goal.id}
                                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h2 className="text-base font-semibold text-slate-900">
                                                        {goal.title}
                                                    </h2>
                                                    <span
                                                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${statusMeta.style}`}
                                                    >
                                                        {statusMeta.label}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-xs text-slate-600">
                                                    Mulai {formatDateId(goal.start_date)}
                                                    {goal.deadline_date
                                                        ? ` · Tenggat ${formatDateId(goal.deadline_date)}`
                                                        : ' · Tanpa tenggat'}
                                                    {goal.linked_wallet_name
                                                        ? ` · Dompet: ${goal.linked_wallet_name}`
                                                        : ''}
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(goal)}
                                                    aria-label={`Edit target ${goal.title}`}
                                                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                                                >
                                                    <Pencil className="h-4 w-4" aria-hidden="true" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(goal)}
                                                    aria-label={`Hapus target ${goal.title}`}
                                                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
                                                >
                                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Progress */}
                                        <div className="mt-4">
                                            <div className="flex items-baseline justify-between text-sm">
                                                <span className="font-bold text-slate-900">
                                                    {formatRupiah(goal.current_amount)}
                                                </span>
                                                <span className="text-xs font-medium text-slate-600">
                                                    {goal.progress_percentage}% dari{' '}
                                                    {formatRupiah(goal.target_amount)}
                                                </span>
                                            </div>
                                            <div
                                                className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100"
                                                role="progressbar"
                                                aria-label={`Progres target ${goal.title}`}
                                                aria-valuenow={goal.progress_percentage}
                                                aria-valuemin={0}
                                                aria-valuemax={100}
                                            >
                                                <div
                                                    className={`h-full rounded-full ${
                                                        goal.status === 'achieved'
                                                            ? 'bg-emerald-600'
                                                            : 'bg-teal-700'
                                                    }`}
                                                    style={{
                                                        width: `${goal.progress_percentage}%`,
                                                    }}
                                                />
                                            </div>
                                            <p className="mt-1.5 text-xs text-slate-600">
                                                Sisa target:{' '}
                                                <span className="font-semibold text-slate-900">
                                                    {formatRupiah(goal.remaining_amount)}
                                                </span>
                                            </p>
                                        </div>

                                        {/* Automatic Recommendations */}
                                        {goal.status === 'in_progress' &&
                                            goal.deadline_date &&
                                            goal.remaining_amount > 0 && (
                                                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                                                    <p className="font-semibold text-slate-900">
                                                        {goal.is_overdue
                                                            ? 'Tenggat waktu sudah terlewati'
                                                            : `Sisa waktu: ${goal.days_remaining} hari (${goal.weeks_remaining} minggu / ${goal.months_remaining} bulan)`}
                                                    </p>
                                                    <div className="mt-2 grid grid-cols-2 gap-2">
                                                        <div className="rounded-lg bg-white p-2.5">
                                                            <p className="text-slate-600">
                                                                Rekomendasi / Minggu
                                                            </p>
                                                            <p className="mt-0.5 text-sm font-bold text-teal-800">
                                                                {formatRupiah(
                                                                    goal.recommended_weekly,
                                                                )}
                                                            </p>
                                                        </div>
                                                        <div className="rounded-lg bg-white p-2.5">
                                                            <p className="text-slate-600">
                                                                Rekomendasi / Bulan
                                                            </p>
                                                            <p className="mt-0.5 text-sm font-bold text-teal-800">
                                                                {formatRupiah(
                                                                    goal.recommended_monthly,
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                    </div>

                                    {goal.status !== 'cancelled' && (
                                        <div className="mt-4 border-t border-slate-100 pt-3">
                                            {goal.status === 'achieved' ? (
                                                <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800">
                                                    <CheckCircle2
                                                        className="h-4 w-4"
                                                        aria-hidden="true"
                                                    />
                                                    <span>Target tabungan telah tercapai.</span>
                                                </p>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => openDepositModal(goal)}
                                                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                                >
                                                    <PiggyBank
                                                        className="h-4 w-4"
                                                        aria-hidden="true"
                                                    />
                                                    <span>Tambah Dana</span>
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Modal Create / Edit Goal */}
            {goalModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="goal-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setGoalModalOpen(false);
                        }
                    }}
                >
                    <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <h2
                                id="goal-modal-title"
                                className="text-lg font-semibold text-slate-900"
                            >
                                {editingGoal
                                    ? 'Edit Target Tabungan'
                                    : 'Buat Target Tabungan Baru'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setGoalModalOpen(false)}
                                aria-label="Tutup modal target tabungan"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleGoalSubmit} className="space-y-4">
                            <FormErrorSummary errors={goalForm.errors} />
                            <div>
                                <label
                                    htmlFor="goal-title"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Nama Target
                                </label>
                                <input
                                    id="goal-title"
                                    type="text"
                                    value={goalForm.data.title}
                                    onChange={(e) =>
                                        goalForm.setData('title', e.target.value)
                                    }
                                    placeholder="Contoh: Dana Darurat atau Biaya Masuk Sekolah"
                                    required
                                    className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                />
                                {goalForm.errors.title && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {goalForm.errors.title}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="goal-target"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Nominal Target (Rupiah)
                                    </label>
                                    <div className="relative mt-1.5">
                                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-600">
                                            Rp
                                        </span>
                                        <input
                                            id="goal-target"
                                            type="text"
                                            inputMode="numeric"
                                            autoComplete="off"
                                            value={formatNumericInput(
                                                goalForm.data.target_amount,
                                            )}
                                            onChange={(e) =>
                                                goalForm.setData(
                                                    'target_amount',
                                                    stripNonDigits(e.target.value),
                                                )
                                            }
                                            placeholder="0"
                                            required
                                            className="block min-h-[44px] w-full rounded-lg border border-slate-300 py-2 pl-11 pr-3.5 text-sm font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                        />
                                    </div>
                                    {goalForm.errors.target_amount && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {goalForm.errors.target_amount}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="goal-current"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Dana Terkumpul Awal
                                    </label>
                                    <div className="relative mt-1.5">
                                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-600">
                                            Rp
                                        </span>
                                        <input
                                            id="goal-current"
                                            type="text"
                                            inputMode="numeric"
                                            autoComplete="off"
                                            value={formatNumericInput(
                                                goalForm.data.current_amount,
                                            )}
                                            onChange={(e) =>
                                                goalForm.setData(
                                                    'current_amount',
                                                    stripNonDigits(e.target.value) || '0',
                                                )
                                            }
                                            className="block min-h-[44px] w-full rounded-lg border border-slate-300 py-2 pl-11 pr-3.5 text-sm font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="goal-start"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Tanggal Mulai
                                    </label>
                                    <input
                                        id="goal-start"
                                        type="date"
                                        value={goalForm.data.start_date}
                                        onChange={(e) =>
                                            goalForm.setData('start_date', e.target.value)
                                        }
                                        required
                                        className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {goalForm.errors.start_date && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {goalForm.errors.start_date}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="goal-deadline"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Tenggat Target (Opsional)
                                    </label>
                                    <input
                                        id="goal-deadline"
                                        type="date"
                                        value={goalForm.data.deadline_date}
                                        onChange={(e) =>
                                            goalForm.setData(
                                                'deadline_date',
                                                e.target.value,
                                            )
                                        }
                                        className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {goalForm.errors.deadline_date && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {goalForm.errors.deadline_date}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="goal-wallet"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Dompet Tabungan Terhubung (Opsional)
                                </label>
                                <select
                                    id="goal-wallet"
                                    value={goalForm.data.linked_wallet_id}
                                    onChange={(e) =>
                                        goalForm.setData(
                                            'linked_wallet_id',
                                            e.target.value,
                                        )
                                    }
                                    className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                >
                                    <option value="">Tidak dihubungkan</option>
                                    {wallets.map((w) => (
                                        <option key={w.id} value={w.id}>
                                            {w.name} ({formatRupiah(w.current_balance)})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setGoalModalOpen(false)}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={goalForm.processing}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-400"
                                >
                                    {goalForm.processing
                                        ? 'Menyimpan...'
                                        : editingGoal
                                          ? 'Simpan Perubahan'
                                          : 'Buat Target'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Tambah Setoran Target */}
            {depositGoal && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="deposit-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setDepositGoal(null);
                        }
                    }}
                >
                    <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2
                                    id="deposit-modal-title"
                                    className="text-lg font-semibold text-slate-900"
                                >
                                    Tambah Setoran Target
                                </h2>
                                <p className="text-xs text-slate-600">
                                    {depositGoal.title} · Sisa{' '}
                                    {formatRupiah(depositGoal.remaining_amount)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDepositGoal(null)}
                                aria-label="Tutup modal setoran target"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        {wallets.length === 0 ? (
                            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                                <p className="font-semibold">
                                    Belum ada dompet aktif
                                </p>
                                <p className="text-xs text-amber-900">
                                    Tambahkan dompet terlebih dahulu agar Anda dapat menyetor dana ke target tabungan ini.
                                </p>
                                <Link
                                    href={route('wallets.index')}
                                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                                >
                                    Buat Dompet Sekarang
                                </Link>
                            </div>
                        ) : (
                        <form onSubmit={handleDepositSubmit} className="space-y-4">
                            <FormErrorSummary errors={depositForm.errors} />
                            <fieldset>
                                <legend className="block text-sm font-medium text-slate-900">
                                    Metode Setoran
                                </legend>
                                <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                                    {[
                                        {
                                            value: 'transfer',
                                            label: 'Transfer Antar-Dompet',
                                        },
                                        {
                                            value: 'direct',
                                            label: 'Alokasi Langsung',
                                        },
                                    ].map((opt) => (
                                        <label
                                            key={opt.value}
                                            className={`flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold sm:text-sm ${
                                                depositForm.data.mode === opt.value
                                                    ? 'border-teal-700 bg-teal-50 text-teal-900'
                                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="deposit_mode"
                                                value={opt.value}
                                                checked={depositForm.data.mode === opt.value}
                                                onChange={(e) =>
                                                    depositForm.setData(
                                                        'mode',
                                                        e.target.value,
                                                    )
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
                                    htmlFor="dep-amount"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Nominal Setoran (Rupiah)
                                </label>
                                <div className="relative mt-1.5">
                                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-600">
                                        Rp
                                    </span>
                                    <input
                                        id="dep-amount"
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="off"
                                        value={formatNumericInput(depositForm.data.amount)}
                                        onChange={(e) =>
                                            depositForm.setData(
                                                'amount',
                                                stripNonDigits(e.target.value),
                                            )
                                        }
                                        placeholder="0"
                                        required
                                        className="block min-h-[48px] w-full rounded-lg border border-slate-300 py-2.5 pl-11 pr-3.5 text-lg font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                </div>
                                {depositForm.errors.amount && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {depositForm.errors.amount}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="dep-wallet"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        {depositForm.data.mode === 'transfer'
                                            ? 'Dari Dompet'
                                            : 'Dompet Alokasi'}
                                    </label>
                                    <select
                                        id="dep-wallet"
                                        value={depositForm.data.wallet_id}
                                        onChange={(e) => {
                                            const nextSource = e.target.value;
                                            let nextDest =
                                                depositForm.data
                                                    .destination_wallet_id;
                                            if (
                                                depositForm.data.mode ===
                                                    'transfer' &&
                                                String(nextDest) ===
                                                    String(nextSource)
                                            ) {
                                                const other = wallets.find(
                                                    (w) =>
                                                        String(w.id) !==
                                                        String(nextSource),
                                                );
                                                nextDest = other
                                                    ? String(other.id)
                                                    : '';
                                            }
                                            depositForm.setData((prev) => ({
                                                ...prev,
                                                wallet_id: nextSource,
                                                destination_wallet_id: nextDest,
                                            }));
                                        }}
                                        required
                                        className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    >
                                        <option value="">Pilih dompet</option>
                                        {wallets.map((w) => (
                                            <option key={w.id} value={w.id}>
                                                {w.name} ({formatRupiah(w.current_balance)})
                                            </option>
                                        ))}
                                    </select>
                                    {depositForm.errors.wallet_id && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {depositForm.errors.wallet_id}
                                        </p>
                                    )}
                                </div>

                                {depositForm.data.mode === 'transfer' && (
                                    <div>
                                        <label
                                            htmlFor="dep-dest-wallet"
                                            className="block text-sm font-medium text-slate-900"
                                        >
                                            Ke Dompet Tabungan
                                        </label>
                                        <select
                                            id="dep-dest-wallet"
                                            value={depositForm.data.destination_wallet_id}
                                            onChange={(e) =>
                                                depositForm.setData(
                                                    'destination_wallet_id',
                                                    e.target.value,
                                                )
                                            }
                                            required
                                            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                        >
                                            <option value="">Pilih dompet tujuan</option>
                                            {wallets
                                                .filter(
                                                    (w) =>
                                                        String(w.id) !==
                                                        String(depositForm.data.wallet_id),
                                                )
                                                .map((w) => (
                                                    <option key={w.id} value={w.id}>
                                                        {w.name} (
                                                        {formatRupiah(w.current_balance)})
                                                    </option>
                                                ))}
                                        </select>
                                        {depositForm.errors.destination_wallet_id && (
                                            <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                                {depositForm.errors.destination_wallet_id}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="dep-date"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Tanggal Setoran
                                    </label>
                                    <input
                                        id="dep-date"
                                        type="date"
                                        value={depositForm.data.transaction_date}
                                        onChange={(e) =>
                                            depositForm.setData(
                                                'transaction_date',
                                                e.target.value,
                                            )
                                        }
                                        required
                                        className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {depositForm.errors.transaction_date && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {depositForm.errors.transaction_date}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="dep-note"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Catatan (Opsional)
                                    </label>
                                    <input
                                        id="dep-note"
                                        type="text"
                                        value={depositForm.data.note}
                                        onChange={(e) =>
                                            depositForm.setData('note', e.target.value)
                                        }
                                        placeholder="Contoh: Setoran gaji bulan ini"
                                        className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {depositForm.errors.note && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {depositForm.errors.note}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {depositForm.data.mode === 'transfer' &&
                                wallets.length < 2 && (
                                    <div
                                        role="alert"
                                        className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950"
                                    >
                                        Mode Transfer Antar-Dompet membutuhkan minimal 2 dompet aktif. Pilih mode{' '}
                                        <span className="font-semibold">
                                            Alokasi Langsung
                                        </span>{' '}
                                        atau tambahkan dompet baru terlebih dahulu.
                                    </div>
                                )}

                            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setDepositGoal(null)}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={
                                        depositForm.processing ||
                                        (depositForm.data.mode === 'transfer' &&
                                            wallets.length < 2)
                                    }
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-400"
                                >
                                    {depositForm.processing
                                        ? 'Menyimpan...'
                                        : 'Simpan Setoran'}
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
