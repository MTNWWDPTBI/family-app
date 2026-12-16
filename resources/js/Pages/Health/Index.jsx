import BmiGauge from '@/Components/BmiGauge';
import FormErrorSummary from '@/Components/FormErrorSummary';
import HealthTrendsChart from '@/Components/HealthTrendsChart';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    formatDateId,
    normalizeDateForSubmit,
    normalizeDecimalForSubmit,
    sanitizeDecimalInput,
    todayIso,
} from '@/utils/format';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Activity,
    Pencil,
    Plus,
    Stethoscope,
    Thermometer,
    Trash2,
    UserPlus,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

const CONDITION_META = {
    routine_check: {
        label: 'Pemeriksaan Rutin',
        style: 'border-teal-200 bg-teal-50 text-teal-900',
    },
    sick: {
        label: 'Sedang Sakit',
        style: 'border-rose-200 bg-rose-50 text-rose-800',
    },
    checkup: {
        label: 'Kontrol Dokter',
        style: 'border-sky-200 bg-sky-50 text-sky-900',
    },
};

const BMI_STYLES = {
    underweight: 'border-sky-200 bg-sky-50 text-sky-900',
    normal: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    overweight: 'border-amber-300 bg-amber-50 text-amber-900',
    obese: 'border-rose-200 bg-rose-50 text-rose-800',
};

export default function HealthIndex({
    members,
    activeProfile,
    conditionFilter,
    weightSeries,
    heightSeries,
    bmiSeries = [],
    logs,
}) {
    const { errors: pageErrors } = usePage().props;
    const { url: currentUrl } = usePage();

    const [memberModalOpen, setMemberModalOpen] = useState(false);
    const [editingMember, setEditingMember] = useState(null);
    const [logModalOpen, setLogModalOpen] = useState(false);
    const [emptyMemberNotice, setEmptyMemberNotice] = useState(false);

    const memberForm = useForm({
        name: '',
        birth_date: '',
        gender: 'male',
        height_cm: '',
        target_weight_kg: '',
    });

    const logForm = useForm({
        member_id: activeProfile?.id ? String(activeProfile.id) : '',
        log_date: todayIso(),
        condition_type: 'routine_check',
        weight_kg: '',
        height_cm: '',
        blood_pressure: '',
        body_temp: '',
        notes: '',
    });

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('action') === 'record') {
            if (activeProfile) {
                openLogModal();
            } else {
                setEmptyMemberNotice(true);
                openCreateMemberModal();
            }
            params.delete('action');
            const cleanQuery = params.toString();
            window.history.replaceState(
                window.history.state,
                '',
                `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}`,
            );
        }
    }, [currentUrl]);

    useEffect(() => {
        const handleOpenHealthModal = () => {
            if (activeProfile) {
                openLogModal();
            } else {
                setEmptyMemberNotice(true);
                openCreateMemberModal();
            }
        };
        window.addEventListener('open-health-modal', handleOpenHealthModal);
        return () =>
            window.removeEventListener(
                'open-health-modal',
                handleOpenHealthModal,
            );
    }, [activeProfile]);

    useEffect(() => {
        if (!memberModalOpen && !logModalOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setMemberModalOpen(false);
                setLogModalOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [memberModalOpen, logModalOpen]);

    const selectMember = (memberId) => {
        router.get(
            route('health.index'),
            { member_id: memberId, condition: 'all' },
            { preserveScroll: true, replace: true },
        );
    };

    const updateConditionFilter = (condition) => {
        if (!activeProfile) return;
        router.get(
            route('health.index'),
            { member_id: activeProfile.id, condition },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const openCreateMemberModal = () => {
        memberForm.clearErrors();
        setEditingMember(null);
        memberForm.setData({
            name: '',
            birth_date: '',
            gender: 'male',
            height_cm: '',
            target_weight_kg: '',
        });
        setMemberModalOpen(true);
    };

    const openEditMemberModal = (member) => {
        memberForm.clearErrors();
        setEditingMember(member);
        memberForm.setData({
            name: member.name,
            birth_date: member.birth_date || '',
            gender: member.gender,
            height_cm: member.height_cm !== null ? String(member.height_cm) : '',
            target_weight_kg:
                member.target_weight_kg !== null
                    ? String(member.target_weight_kg)
                    : '',
        });
        setMemberModalOpen(true);
    };

    const handleMemberSubmit = (e) => {
        e.preventDefault();

        memberForm.transform((payload) => ({
            ...payload,
            birth_date: payload.birth_date
                ? normalizeDateForSubmit(payload.birth_date)
                : null,
            height_cm: payload.height_cm
                ? normalizeDecimalForSubmit(payload.height_cm)
                : null,
            target_weight_kg: payload.target_weight_kg
                ? normalizeDecimalForSubmit(payload.target_weight_kg)
                : null,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                memberForm.reset();
                setEmptyMemberNotice(false);
                setMemberModalOpen(false);
            },
        };

        if (editingMember) {
            memberForm.patch(
                route('health.members.update', editingMember.id),
                options,
            );
        } else {
            memberForm.post(route('health.members.store'), options);
        }
    };

    const handleDeleteMember = (member) => {
        if (
            !window.confirm(
                `Hapus profil "${member.name}" beserta seluruh catatan kesehatannya?`,
            )
        ) {
            return;
        }

        router.delete(route('health.members.destroy', member.id), {
            preserveScroll: true,
        });
    };

    const openLogModal = () => {
        if (!activeProfile) {
            setEmptyMemberNotice(true);
            openCreateMemberModal();
            return;
        }
        logForm.clearErrors();
        logForm.setData({
            member_id: String(activeProfile.id),
            log_date: todayIso(),
            condition_type: 'routine_check',
            weight_kg: '',
            height_cm: '',
            blood_pressure: '',
            body_temp: '',
            notes: '',
        });
        setLogModalOpen(true);
    };

    const handleLogSubmit = (e) => {
        e.preventDefault();

        logForm.transform((payload) => ({
            ...payload,
            log_date: normalizeDateForSubmit(payload.log_date),
            weight_kg: payload.weight_kg
                ? normalizeDecimalForSubmit(payload.weight_kg)
                : null,
            height_cm: payload.height_cm
                ? normalizeDecimalForSubmit(payload.height_cm)
                : null,
            body_temp: payload.body_temp
                ? normalizeDecimalForSubmit(payload.body_temp)
                : null,
        }));

        logForm.post(route('health.logs.store'), {
            preserveScroll: true,
            onSuccess: () => {
                logForm.reset(
                    'weight_kg',
                    'height_cm',
                    'blood_pressure',
                    'body_temp',
                    'notes',
                );
                setLogModalOpen(false);
            },
        });
    };

    const handleDeleteLog = (log) => {
        if (
            !window.confirm(
                `Hapus catatan kesehatan tanggal ${formatDateId(log.log_date)}?`,
            )
        ) {
            return;
        }

        router.delete(route('health.logs.destroy', log.id), {
            preserveScroll: true,
        });
    };

    const selectedLogMember = useMemo(
        () =>
            members.find(
                (m) => String(m.id) === String(logForm.data.member_id),
            ) ?? activeProfile,
        [members, logForm.data.member_id, activeProfile],
    );

    const liveBmiPreview = useMemo(() => {
        const w = parseFloat(normalizeDecimalForSubmit(logForm.data.weight_kg));
        const h = parseFloat(
            normalizeDecimalForSubmit(logForm.data.height_cm) ||
                String(
                    selectedLogMember?.height_cm ??
                        activeProfile?.effective_height_cm ??
                        '',
                ),
        );
        if (Number.isNaN(w) || Number.isNaN(h) || w <= 0 || h <= 0) {
            return null;
        }
        return Number((w / (h / 100) ** 2).toFixed(1));
    }, [
        logForm.data.weight_kg,
        logForm.data.height_cm,
        selectedLogMember?.height_cm,
        activeProfile?.effective_height_cm,
    ]);

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                            Kesehatan & Pertumbuhan Keluarga
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Pantau berat badan, tinggi anak, gauge BMI otomatis, dan riwayat medis keluarga.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={openCreateMemberModal}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                        >
                            <UserPlus className="h-4 w-4" aria-hidden="true" />
                            <span>Tambah Anggota</span>
                        </button>
                        {activeProfile && (
                            <button
                                type="button"
                                onClick={openLogModal}
                                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                            >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                <span>Catat Kesehatan</span>
                            </button>
                        )}
                    </div>
                </div>
            }
        >
            <Head title="Kesehatan Keluarga" />

            <div className="space-y-6">
                {pageErrors?.member && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                    >
                        {pageErrors.member}
                    </div>
                )}

                {/* Member Card Switcher */}
                <section aria-label="Pilih anggota keluarga">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                        {members.map((member) => {
                            const active = activeProfile?.id === member.id;
                            return (
                                <button
                                    key={member.id}
                                    type="button"
                                    onClick={() => selectMember(member.id)}
                                    aria-pressed={active}
                                    className={`flex min-h-[72px] flex-col justify-between rounded-2xl border p-3.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                        active
                                            ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                                            : 'border-slate-200 bg-white text-slate-900 hover:border-teal-300 hover:bg-slate-50'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="truncate text-sm font-semibold">
                                            {member.name}
                                        </span>
                                        {member.age_label && (
                                            <span
                                                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                                                    active
                                                        ? 'bg-teal-800 text-teal-50'
                                                        : 'bg-slate-100 text-slate-600'
                                                }`}
                                            >
                                                {member.age_label}
                                            </span>
                                        )}
                                    </div>
                                    <p
                                        className={`mt-1.5 text-xs ${
                                            active
                                                ? 'text-teal-50'
                                                : 'text-slate-600'
                                        }`}
                                    >
                                        TB:{' '}
                                        {member.height_cm !== null
                                            ? `${member.height_cm} cm`
                                            : '-'}{' '}
                                        · Target:{' '}
                                        {member.target_weight_kg !== null
                                            ? `${member.target_weight_kg} kg`
                                            : '-'}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {!activeProfile ? (
                    <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                        <p className="text-base font-semibold text-slate-900">
                            Belum ada profil anggota keluarga
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                            Tambahkan profil anggota keluarga terlebih dahulu untuk mencatat berat badan dan riwayat kesehatan.
                        </p>
                        <button
                            type="button"
                            onClick={openCreateMemberModal}
                            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                        >
                            <UserPlus className="h-4 w-4" aria-hidden="true" />
                            <span>Tambah Anggota Pertama</span>
                        </button>
                    </section>
                ) : (
                    <>
                        {/* Active Member Summary Card + Visual BMI Gauge */}
                        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <h2 className="text-lg font-semibold text-slate-900">
                                        {activeProfile.name}
                                    </h2>
                                    <p className="mt-0.5 text-sm text-slate-600">
                                        {activeProfile.gender === 'male'
                                            ? 'Laki-laki'
                                            : 'Perempuan'}
                                        {activeProfile.age_label
                                            ? ` · Usia ${activeProfile.age_label}`
                                            : ' · Tanggal lahir belum diisi'}
                                        {activeProfile.target_weight_kg !== null
                                            ? ` · Target BB: ${activeProfile.target_weight_kg} kg`
                                            : ''}
                                    </p>
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            openEditMemberModal(activeProfile)
                                        }
                                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                    >
                                        <Pencil className="h-4 w-4" aria-hidden="true" />
                                        <span>Edit Profil</span>
                                    </button>
                                    {!activeProfile.is_current_user && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDeleteMember(activeProfile)
                                            }
                                            aria-label={`Hapus profil ${activeProfile.name}`}
                                            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-red-700 hover:bg-red-50"
                                        >
                                            <Trash2
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 lg:grid-cols-3">
                                <div className="grid grid-cols-2 gap-3 lg:col-span-1 lg:grid-cols-1">
                                    <div className="rounded-xl bg-slate-50 p-4">
                                        <p className="text-xs font-medium text-slate-600">
                                            Berat Badan Terkini
                                        </p>
                                        <p className="mt-1 text-2xl font-bold text-slate-900">
                                            {activeProfile.latest_weight_kg !== null
                                                ? `${activeProfile.latest_weight_kg} kg`
                                                : '-'}
                                        </p>
                                        {activeProfile.latest_weight_date && (
                                            <p className="mt-0.5 text-xs text-slate-600">
                                                {formatDateId(
                                                    activeProfile.latest_weight_date,
                                                )}
                                            </p>
                                        )}
                                    </div>

                                    <div className="rounded-xl bg-slate-50 p-4">
                                        <p className="text-xs font-medium text-slate-600">
                                            Tinggi Badan Terkini
                                        </p>
                                        <p className="mt-1 text-2xl font-bold text-slate-900">
                                            {activeProfile.effective_height_cm !== null
                                                ? `${activeProfile.effective_height_cm} cm`
                                                : '-'}
                                        </p>
                                        <p className="mt-0.5 text-xs text-slate-600">
                                            Diperbarui otomatis saat catat tinggi
                                        </p>
                                    </div>
                                </div>

                                <div className="lg:col-span-2">
                                    {activeProfile.bmi !== null ? (
                                        <BmiGauge
                                            bmi={activeProfile.bmi}
                                            weightKg={activeProfile.latest_weight_kg}
                                            targetWeightKg={
                                                activeProfile.target_weight_kg
                                            }
                                            isChild={activeProfile.is_child}
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                                            Isi berat badan & tinggi badan untuk menampilkan Gauge BMI otomatis dan progres target berat badan.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </section>

                        {/* Recharts Health Trends */}
                        <HealthTrendsChart
                            memberName={activeProfile.name}
                            isChild={activeProfile.is_child}
                            targetWeightKg={activeProfile.target_weight_kg}
                            weightSeries={weightSeries}
                            heightSeries={heightSeries}
                            bmiSeries={bmiSeries}
                        />

                        {/* Medical & Health Timeline */}
                        <section className="rounded-2xl border border-slate-200 bg-white">
                            <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                                <h2 className="text-base font-semibold text-slate-900">
                                    Linimasa Riwayat Kesehatan
                                </h2>

                                <div className="flex flex-wrap gap-1.5">
                                    {[
                                        { value: 'all', label: 'Semua' },
                                        {
                                            value: 'routine_check',
                                            label: 'Pemeriksaan Rutin',
                                        },
                                        { value: 'sick', label: 'Sedang Sakit' },
                                        { value: 'checkup', label: 'Kontrol Dokter' },
                                    ].map((tab) => {
                                        const active = conditionFilter === tab.value;
                                        return (
                                            <button
                                                key={tab.value}
                                                type="button"
                                                onClick={() =>
                                                    updateConditionFilter(tab.value)
                                                }
                                                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                                    active
                                                        ? 'bg-teal-700 text-white'
                                                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                                }`}
                                            >
                                                {tab.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {logs.length === 0 ? (
                                <div className="p-8 text-center">
                                    <p className="text-base font-semibold text-slate-900">
                                        Belum ada riwayat kesehatan
                                    </p>
                                    <p className="mt-1 text-sm text-slate-600">
                                        Catat pemeriksaan rutin, keluhan sakit, atau jadwal kontrol dokter untuk {activeProfile.name}.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={openLogModal}
                                        className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                                    >
                                        <Plus className="h-4 w-4" aria-hidden="true" />
                                        <span>Catat Kesehatan Sekarang</span>
                                    </button>
                                </div>
                            ) : (
                                <ul className="divide-y divide-slate-200">
                                    {logs.map((log) => {
                                        const meta =
                                            CONDITION_META[log.condition_type] ||
                                            CONDITION_META.routine_check;
                                        return (
                                            <li
                                                key={log.id}
                                                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:px-5"
                                            >
                                                <div className="min-w-0 space-y-2">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-sm font-semibold text-slate-900">
                                                            {formatDateId(log.log_date)}
                                                        </span>
                                                        <span
                                                            className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${meta.style}`}
                                                        >
                                                            {meta.label}
                                                        </span>
                                                        {log.bmi_category && (
                                                            <span
                                                                className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${
                                                                    BMI_STYLES[
                                                                        log.bmi_category
                                                                            .status
                                                                    ]
                                                                }`}
                                                            >
                                                                BMI {log.bmi} (
                                                                {log.bmi_category.label})
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-700">
                                                        {log.weight_kg !== null && (
                                                            <span>BB: {log.weight_kg} kg</span>
                                                        )}
                                                        {log.height_cm !== null && (
                                                            <span>TB: {log.height_cm} cm</span>
                                                        )}
                                                        {log.blood_pressure && (
                                                            <span className="inline-flex items-center gap-1">
                                                                <Activity
                                                                    className="h-3.5 w-3.5 text-slate-500"
                                                                    aria-hidden="true"
                                                                />
                                                                Tensi: {log.blood_pressure}
                                                            </span>
                                                        )}
                                                        {log.body_temp !== null && (
                                                            <span className="inline-flex items-center gap-1">
                                                                <Thermometer
                                                                    className="h-3.5 w-3.5 text-slate-500"
                                                                    aria-hidden="true"
                                                                />
                                                                Suhu: {log.body_temp} °C
                                                            </span>
                                                        )}
                                                    </div>

                                                    {log.notes && (
                                                        <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                                                            {log.notes}
                                                        </p>
                                                    )}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteLog(log)}
                                                    aria-label="Hapus catatan kesehatan"
                                                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center self-end rounded-lg text-red-700 hover:bg-red-50 sm:self-start"
                                                >
                                                    <Trash2
                                                        className="h-4 w-4"
                                                        aria-hidden="true"
                                                    />
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </section>
                    </>
                )}
            </div>

            {/* Modal Add / Edit Member */}
            {memberModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="member-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setMemberModalOpen(false);
                        }
                    }}
                >
                    <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:max-w-md sm:rounded-2xl sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <h2
                                id="member-modal-title"
                                className="text-lg font-semibold text-slate-900"
                            >
                                {editingMember
                                    ? 'Edit Profil Anggota'
                                    : 'Tambah Anggota Keluarga'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setMemberModalOpen(false)}
                                aria-label="Tutup modal anggota"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleMemberSubmit} className="space-y-4">
                            {emptyMemberNotice && !editingMember && (
                                <div
                                    role="status"
                                    className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950"
                                >
                                    Belum ada profil anggota keluarga. Buat profil anggota terlebih dahulu agar Anda bisa mencatat data kesehatan.
                                </div>
                            )}
                            <FormErrorSummary errors={memberForm.errors} />
                            <div>
                                <label
                                    htmlFor="member-name"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Nama Anggota
                                </label>
                                <input
                                    id="member-name"
                                    type="text"
                                    value={memberForm.data.name}
                                    onChange={(e) =>
                                        memberForm.setData('name', e.target.value)
                                    }
                                    placeholder="Contoh: Adik Rafi"
                                    required
                                    className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                />
                                {memberForm.errors.name && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {memberForm.errors.name}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="member-birth"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Tanggal Lahir
                                    </label>
                                    <input
                                        id="member-birth"
                                        type="date"
                                        value={memberForm.data.birth_date}
                                        onChange={(e) =>
                                            memberForm.setData(
                                                'birth_date',
                                                e.target.value,
                                            )
                                        }
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {memberForm.errors.birth_date && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {memberForm.errors.birth_date}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="member-gender"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Jenis Kelamin
                                    </label>
                                    <select
                                        id="member-gender"
                                        value={memberForm.data.gender}
                                        onChange={(e) =>
                                            memberForm.setData('gender', e.target.value)
                                        }
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    >
                                        <option value="male">Laki-laki</option>
                                        <option value="female">Perempuan</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="member-height"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Tinggi Badan (cm)
                                    </label>
                                    <input
                                        id="member-height"
                                        type="text"
                                        inputMode="decimal"
                                        autoComplete="off"
                                        value={memberForm.data.height_cm}
                                        onChange={(e) =>
                                            memberForm.setData(
                                                'height_cm',
                                                sanitizeDecimalInput(
                                                    e.target.value,
                                                ),
                                            )
                                        }
                                        placeholder="Contoh: 168,5"
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {memberForm.errors.height_cm && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {memberForm.errors.height_cm}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="member-target"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Target Berat (kg)
                                    </label>
                                    <input
                                        id="member-target"
                                        type="text"
                                        inputMode="decimal"
                                        autoComplete="off"
                                        value={memberForm.data.target_weight_kg}
                                        onChange={(e) =>
                                            memberForm.setData(
                                                'target_weight_kg',
                                                sanitizeDecimalInput(
                                                    e.target.value,
                                                ),
                                            )
                                        }
                                        placeholder="Opsional (contoh: 65,5)"
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {memberForm.errors.target_weight_kg && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {memberForm.errors.target_weight_kg}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setMemberModalOpen(false)}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={memberForm.processing}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-400"
                                >
                                    {memberForm.processing
                                        ? 'Menyimpan...'
                                        : editingMember
                                          ? 'Simpan Perubahan'
                                          : 'Tambah Anggota'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Quick Health Log with Live BMI Gauge */}
            {logModalOpen && activeProfile && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="health-log-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setLogModalOpen(false);
                        }
                    }}
                >
                    <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2
                                    id="health-log-modal-title"
                                    className="text-lg font-semibold text-slate-900"
                                >
                                    Catat Kesehatan: {activeProfile.name}
                                </h2>
                                <p className="text-xs text-slate-600">
                                    Isi kolom yang diperlukan; tinggi badan otomatis memperbarui profil.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setLogModalOpen(false)}
                                aria-label="Tutup form catatan kesehatan"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleLogSubmit} className="space-y-4">
                            <FormErrorSummary errors={logForm.errors} />

                            {members.length > 1 && (
                                <div>
                                    <label
                                        htmlFor="log-member"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Anggota Keluarga
                                    </label>
                                    <select
                                        id="log-member"
                                        value={logForm.data.member_id}
                                        onChange={(e) =>
                                            logForm.setData(
                                                'member_id',
                                                e.target.value,
                                            )
                                        }
                                        required
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    >
                                        {members.map((m) => (
                                            <option key={m.id} value={m.id}>
                                                {m.name}
                                            </option>
                                        ))}
                                    </select>
                                    {logForm.errors.member_id && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {logForm.errors.member_id}
                                        </p>
                                    )}
                                </div>
                            )}

                            <fieldset>
                                <legend className="block text-sm font-medium text-slate-900">
                                    Jenis Kondisi
                                </legend>
                                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                                    {[
                                        {
                                            value: 'routine_check',
                                            label: 'Pemeriksaan Rutin',
                                        },
                                        { value: 'sick', label: 'Sedang Sakit' },
                                        { value: 'checkup', label: 'Kontrol Dokter' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() =>
                                                logForm.setData(
                                                    'condition_type',
                                                    opt.value,
                                                )
                                            }
                                            className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-semibold transition-colors ${
                                                logForm.data.condition_type === opt.value
                                                    ? 'border-teal-700 bg-teal-700 text-white'
                                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </fieldset>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="log-date"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Tanggal
                                    </label>
                                    <input
                                        id="log-date"
                                        type="date"
                                        value={logForm.data.log_date}
                                        onChange={(e) =>
                                            logForm.setData('log_date', e.target.value)
                                        }
                                        required
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {logForm.errors.log_date && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {logForm.errors.log_date}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="log-weight"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Berat Badan (kg)
                                    </label>
                                    <input
                                        id="log-weight"
                                        type="text"
                                        inputMode="decimal"
                                        autoComplete="off"
                                        value={logForm.data.weight_kg}
                                        onChange={(e) =>
                                            logForm.setData(
                                                'weight_kg',
                                                sanitizeDecimalInput(
                                                    e.target.value,
                                                ),
                                            )
                                        }
                                        placeholder="Contoh: 64,5"
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {logForm.errors.weight_kg && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {logForm.errors.weight_kg}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Live BMI Visual Gauge */}
                            {liveBmiPreview !== null && (
                                <BmiGauge
                                    bmi={liveBmiPreview}
                                    weightKg={normalizeDecimalForSubmit(
                                        logForm.data.weight_kg,
                                    )}
                                    targetWeightKg={
                                        selectedLogMember?.target_weight_kg ??
                                        activeProfile.target_weight_kg
                                    }
                                    isChild={
                                        selectedLogMember?.is_child ??
                                        activeProfile.is_child
                                    }
                                    compact
                                />
                            )}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div>
                                    <label
                                        htmlFor="log-height"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Tinggi (cm)
                                    </label>
                                    <input
                                        id="log-height"
                                        type="text"
                                        inputMode="decimal"
                                        autoComplete="off"
                                        value={logForm.data.height_cm}
                                        onChange={(e) =>
                                            logForm.setData(
                                                'height_cm',
                                                sanitizeDecimalInput(
                                                    e.target.value,
                                                ),
                                            )
                                        }
                                        placeholder={
                                            activeProfile.effective_height_cm
                                                ? String(activeProfile.effective_height_cm)
                                                : 'Opsional'
                                        }
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {logForm.errors.height_cm && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {logForm.errors.height_cm}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="log-bp"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Tekanan Darah
                                    </label>
                                    <input
                                        id="log-bp"
                                        type="text"
                                        value={logForm.data.blood_pressure}
                                        onChange={(e) =>
                                            logForm.setData(
                                                'blood_pressure',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="120/80"
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {logForm.errors.blood_pressure && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {logForm.errors.blood_pressure}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="log-temp"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Suhu (°C)
                                    </label>
                                    <input
                                        id="log-temp"
                                        type="text"
                                        inputMode="decimal"
                                        autoComplete="off"
                                        value={logForm.data.body_temp}
                                        onChange={(e) =>
                                            logForm.setData(
                                                'body_temp',
                                                sanitizeDecimalInput(
                                                    e.target.value,
                                                ),
                                            )
                                        }
                                        placeholder="36,5"
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {logForm.errors.body_temp && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {logForm.errors.body_temp}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="log-notes"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Catatan Obat / Gejala / Jadwal Kontrol
                                </label>
                                <textarea
                                    id="log-notes"
                                    rows={3}
                                    value={logForm.data.notes}
                                    onChange={(e) =>
                                        logForm.setData('notes', e.target.value)
                                    }
                                    placeholder="Contoh: Demam malam 38.2°C, diberikan parasetamol sirup 5ml"
                                    className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                />
                                {logForm.errors.notes && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {logForm.errors.notes}
                                    </p>
                                )}
                            </div>

                            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setLogModalOpen(false)}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={logForm.processing}
                                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-400"
                                >
                                    <Stethoscope className="h-4 w-4" aria-hidden="true" />
                                    <span>
                                        {logForm.processing
                                            ? 'Menyimpan...'
                                            : 'Simpan Catatan'}
                                    </span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
