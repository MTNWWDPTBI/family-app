import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    formatDateId,
    formatNumericInput,
    formatRupiah,
    stripNonDigits,
    todayIso,
} from '@/utils/format';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Camera,
    Droplets,
    Image as ImageIcon,
    Plus,
    Trash2,
    X,
    Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

function formatUnitValue(value) {
    const num = Number(value ?? 0);
    if (Number.isNaN(num)) return '0';
    return new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: 2,
    }).format(num);
}

export default function UtilitiesIndex({
    activeTab,
    stats,
    monthlyTrend,
    readings,
    defaults,
}) {
    const [modalOpen, setModalOpen] = useState(false);
    const [previewPhoto, setPreviewPhoto] = useState(null);

    const unit = activeTab === 'water' ? 'm³' : 'kWh';
    const currentDefault = defaults[activeTab] || {};

    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm({
            utility_type: activeTab,
            meter_name: currentDefault.meter_name || '',
            reading_type: currentDefault.reading_type || 'postpaid',
            is_topup: false,
            reading_value: '',
            rate_per_unit:
                currentDefault.rate_per_unit !== null &&
                currentDefault.rate_per_unit !== undefined
                    ? String(Math.round(Number(currentDefault.rate_per_unit)))
                    : '',
            reading_date: todayIso(),
            photo: null,
            note: '',
        });

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('action') === 'record') {
            openRecordModal(activeTab);
        }
    }, []);

    useEffect(() => {
        if (!modalOpen && !previewPhoto) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setModalOpen(false);
                setPreviewPhoto(null);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [modalOpen, previewPhoto]);

    const switchTab = (nextTab) => {
        if (nextTab === activeTab) return;
        router.get(
            route('utilities.index'),
            { tab: nextTab },
            {
                preserveState: false,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const openRecordModal = (targetType = activeTab) => {
        clearErrors();
        const def = defaults[targetType] || {};
        setData({
            utility_type: targetType,
            meter_name:
                def.meter_name ||
                (targetType === 'electricity'
                    ? 'Meteran Listrik Utama'
                    : 'Meteran Air PDAM'),
            reading_type:
                targetType === 'water' ? 'postpaid' : def.reading_type || 'postpaid',
            is_topup: false,
            reading_value: '',
            rate_per_unit:
                def.rate_per_unit !== null && def.rate_per_unit !== undefined
                    ? String(Math.round(Number(def.rate_per_unit)))
                    : '',
            reading_date: todayIso(),
            photo: null,
            note: '',
        });
        setModalOpen(true);
    };

    const handleUtilityTypeChange = (nextType) => {
        const def = defaults[nextType] || {};
        setData((prev) => ({
            ...prev,
            utility_type: nextType,
            meter_name:
                def.meter_name ||
                (nextType === 'electricity'
                    ? 'Meteran Listrik Utama'
                    : 'Meteran Air PDAM'),
            reading_type:
                nextType === 'water' ? 'postpaid' : def.reading_type || 'postpaid',
            is_topup: false,
            rate_per_unit:
                def.rate_per_unit !== null && def.rate_per_unit !== undefined
                    ? String(Math.round(Number(def.rate_per_unit)))
                    : '',
        }));
    };

    const formDefault = defaults[data.utility_type] || {};
    const formUnit = data.utility_type === 'water' ? 'm³' : 'kWh';

    const livePreview = useMemo(() => {
        const currentVal = parseFloat(String(data.reading_value).replace(',', '.'));
        if (Number.isNaN(currentVal)) return null;

        const prevVal = formDefault.last_reading_value;
        const rate = data.rate_per_unit ? Number(data.rate_per_unit) : null;

        let usage = 0;
        if (data.reading_type === 'prepaid' && data.is_topup) {
            usage = 0;
        } else if (prevVal !== null && prevVal !== undefined) {
            usage =
                data.reading_type === 'prepaid'
                    ? Math.max(0, Number((prevVal - currentVal).toFixed(2)))
                    : Math.max(0, Number((currentVal - prevVal).toFixed(2)));
        }

        const cost = rate !== null ? Math.round(usage * rate) : null;
        return { usage, cost };
    }, [
        data.reading_value,
        data.reading_type,
        data.is_topup,
        data.rate_per_unit,
        formDefault.last_reading_value,
    ]);

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('utilities.store'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                reset('reading_value', 'photo', 'note', 'is_topup');
                setModalOpen(false);
            },
        });
    };

    const handleDelete = (item) => {
        if (
            !window.confirm(
                `Hapus catatan meteran tanggal ${formatDateId(item.reading_date)}?`,
            )
        ) {
            return;
        }

        router.delete(route('utilities.destroy', item.id), {
            preserveScroll: true,
        });
    };

    const maxTrendUsage = useMemo(() => {
        const max = Math.max(...monthlyTrend.map((m) => Number(m.usage ?? 0)), 0);
        return max > 0 ? max : 1;
    }, [monthlyTrend]);

    const hasAnyTrendData = monthlyTrend.some((m) => Number(m.usage ?? 0) > 0);

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                            Meteran Listrik & Air
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Catat stand meter rutin untuk memantau pemakaian dan estimasi tagihan rumah.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => openRecordModal(activeTab)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Catat Meteran</span>
                    </button>
                </div>
            }
        >
            <Head title="Utilitas Listrik & Air" />

            <div className="space-y-6">
                {/* 2 Main Utility Tabs */}
                <div
                    role="tablist"
                    aria-label="Pilih jenis utilitas"
                    className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-1.5"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'electricity'}
                        onClick={() => switchTab('electricity')}
                        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                            activeTab === 'electricity'
                                ? 'bg-teal-700 text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                        }`}
                    >
                        <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Listrik (kWh)</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'water'}
                        onClick={() => switchTab('water')}
                        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                            activeTab === 'water'
                                ? 'bg-teal-700 text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                        }`}
                    >
                        <Droplets className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Air (m³)</span>
                    </button>
                </div>

                {/* Current Month Statistics */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-600">
                            Total Pemakaian Bulan Ini
                        </p>
                        <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                            {formatUnitValue(stats.total_usage)} {unit}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-600">
                            Rata-rata Harian
                        </p>
                        <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                            {formatUnitValue(stats.average_daily_usage)} {unit}/hari
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-600">
                            Estimasi Biaya Bulan Ini
                        </p>
                        <p className="mt-1.5 text-2xl font-bold tracking-tight text-teal-800">
                            {formatRupiah(stats.estimated_monthly_cost)}
                        </p>
                    </div>
                </section>

                {/* Monthly Bar Chart */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="text-base font-semibold text-slate-900">
                            Tren Pemakaian{' '}
                            {activeTab === 'water' ? 'Air' : 'Listrik'} 6 Bulan Terakhir ({unit})
                        </h2>
                        <span className="text-xs text-slate-600">
                            Berdasarkan selisih pemakaian tercatat
                        </span>
                    </div>

                    {!hasAnyTrendData ? (
                        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                            Belum ada data pemakaian untuk ditampilkan pada grafik 6 bulan terakhir.
                        </div>
                    ) : (
                        <div className="mt-6 grid grid-cols-6 items-end gap-2 sm:gap-4">
                            {monthlyTrend.map((month) => {
                                const heightPct = Math.round(
                                    (Number(month.usage) / maxTrendUsage) * 100,
                                );
                                return (
                                    <div
                                        key={month.key}
                                        className="flex flex-col items-center"
                                    >
                                        <span className="mb-1.5 text-[11px] font-semibold text-slate-700 sm:text-xs">
                                            {formatUnitValue(month.usage)}
                                        </span>
                                        <div className="flex h-36 w-full items-end justify-center rounded-lg bg-slate-100 p-1">
                                            <div
                                                className={`w-full max-w-[44px] rounded-md transition-all ${
                                                    month.is_current
                                                        ? 'bg-teal-700'
                                                        : 'bg-slate-400'
                                                }`}
                                                style={{
                                                    height: `${
                                                        month.usage > 0
                                                            ? Math.max(8, heightPct)
                                                            : 0
                                                    }%`,
                                                }}
                                                title={`${month.label}: ${formatUnitValue(month.usage)} ${unit} (${formatRupiah(month.cost)})`}
                                            />
                                        </div>
                                        <span className="mt-2 text-[11px] font-medium text-slate-600 sm:text-xs">
                                            {month.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* History List */}
                <section className="rounded-2xl border border-slate-200 bg-white">
                    <div className="border-b border-slate-200 px-5 py-4">
                        <h2 className="text-base font-semibold text-slate-900">
                            Riwayat Pencatatan{' '}
                            {activeTab === 'water' ? 'Air' : 'Listrik'}
                        </h2>
                    </div>

                    {readings.length === 0 ? (
                        <div className="p-8 text-center">
                            <p className="text-base font-semibold text-slate-900">
                                Belum ada catatan meteran
                            </p>
                            <p className="mt-1 text-sm text-slate-600">
                                Catat stand meter pertama Anda untuk mulai melacak pemakaian bulanan.
                            </p>
                            <button
                                type="button"
                                onClick={() => openRecordModal(activeTab)}
                                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                            >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                <span>Catat Meteran Sekarang</span>
                            </button>
                        </div>
                    ) : (
                        <ul className="divide-y divide-slate-200">
                            {readings.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                                >
                                    <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-sm font-semibold text-slate-900">
                                                Stand: {formatUnitValue(item.reading_value)} {unit}
                                            </span>
                                            {item.is_topup ? (
                                                <span className="rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-900">
                                                    Isi Token (Reset Acuan)
                                                </span>
                                            ) : (
                                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                                                    {item.reading_type === 'prepaid'
                                                        ? 'Prabayar'
                                                        : 'Pascabayar'}
                                                </span>
                                            )}
                                        </div>

                                        <p className="text-xs text-slate-600">
                                            {formatDateId(item.reading_date)} · {item.meter_name} ·
                                            oleh {item.recorded_by_name}
                                        </p>

                                        {item.note && (
                                            <p className="text-xs text-slate-600">
                                                Catatan: {item.note}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2 sm:border-0 sm:pt-0">
                                        <div className="sm:text-right">
                                            <p className="text-sm font-bold text-slate-900">
                                                Pemakaian: {formatUnitValue(item.usage_diff)}{' '}
                                                {unit}
                                            </p>
                                            {item.estimated_cost !== null && (
                                                <p className="text-xs font-medium text-teal-800">
                                                    Est. {formatRupiah(item.estimated_cost)}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1">
                                            {item.photo_url && (
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewPhoto(item)}
                                                    aria-label="Lihat foto meteran"
                                                    className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                                >
                                                    <ImageIcon
                                                        className="h-4 w-4"
                                                        aria-hidden="true"
                                                    />
                                                    <span>Foto</span>
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                onClick={() => handleDelete(item)}
                                                aria-label="Hapus catatan meteran"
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
                </section>
            </div>

            {/* Modal Catat Meteran */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="utility-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setModalOpen(false);
                        }
                    }}
                >
                    <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2
                                    id="utility-modal-title"
                                    className="text-lg font-semibold text-slate-900"
                                >
                                    Catat Stand Meteran
                                </h2>
                                {formDefault.last_reading_value !== null &&
                                    formDefault.last_reading_value !== undefined && (
                                        <p className="text-xs text-slate-600">
                                            Stand terakhir:{' '}
                                            {formatUnitValue(formDefault.last_reading_value)}{' '}
                                            {formUnit} ({formatDateId(formDefault.last_reading_date)})
                                        </p>
                                    )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                aria-label="Tutup form catat meteran"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-2.5">
                                {[
                                    { value: 'electricity', label: 'Listrik (kWh)' },
                                    { value: 'water', label: 'Air (m³)' },
                                ].map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => handleUtilityTypeChange(opt.value)}
                                        className={`min-h-[44px] rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                                            data.utility_type === opt.value
                                                ? 'border-teal-700 bg-teal-50 text-teal-900'
                                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>

                            {data.utility_type === 'electricity' && (
                                <fieldset>
                                    <legend className="block text-sm font-medium text-slate-900">
                                        Mode Meteran Listrik
                                    </legend>
                                    <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                                        {[
                                            { value: 'postpaid', label: 'Pascabayar' },
                                            {
                                                value: 'prepaid',
                                                label: 'Prabayar (Token)',
                                            },
                                        ].map((opt) => (
                                            <label
                                                key={opt.value}
                                                className={`flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${
                                                    data.reading_type === opt.value
                                                        ? 'border-teal-700 bg-teal-50 text-teal-900'
                                                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                                }`}
                                            >
                                                <input
                                                    type="radio"
                                                    name="reading_type"
                                                    value={opt.value}
                                                    checked={data.reading_type === opt.value}
                                                    onChange={(e) => {
                                                        setData('reading_type', e.target.value);
                                                        if (e.target.value !== 'prepaid') {
                                                            setData('is_topup', false);
                                                        }
                                                    }}
                                                    className="h-4 w-4 border-slate-400 text-teal-700 focus:ring-teal-700"
                                                />
                                                <span>{opt.label}</span>
                                            </label>
                                        ))}
                                    </div>
                                </fieldset>
                            )}

                            {data.utility_type === 'electricity' &&
                                data.reading_type === 'prepaid' && (
                                    <label className="flex min-h-[44px] items-start gap-3 rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-sm">
                                        <input
                                            type="checkbox"
                                            checked={data.is_topup}
                                            onChange={(e) =>
                                                setData('is_topup', e.target.checked)
                                            }
                                            className="mt-0.5 h-4 w-4 rounded border-slate-400 text-teal-700 focus:ring-teal-700"
                                        />
                                        <span>
                                            <span className="block font-semibold text-teal-950">
                                                Baru Isi Token
                                            </span>
                                            <span className="block text-xs text-teal-900">
                                                Aktifkan jika baru mengisi token agar pemakaian dihitung 0 dan angka ini menjadi titik acuan baru.
                                            </span>
                                        </span>
                                    </label>
                                )}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="util-value"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Angka Stand Meter ({formUnit})
                                    </label>
                                    <input
                                        id="util-value"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        inputMode="decimal"
                                        value={data.reading_value}
                                        onChange={(e) =>
                                            setData('reading_value', e.target.value)
                                        }
                                        placeholder="Contoh: 1245.5"
                                        required
                                        className="mt-1.5 block min-h-[48px] w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {errors.reading_value && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {errors.reading_value}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="util-date"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Tanggal Catat
                                    </label>
                                    <input
                                        id="util-date"
                                        type="date"
                                        value={data.reading_date}
                                        onChange={(e) =>
                                            setData('reading_date', e.target.value)
                                        }
                                        required
                                        className="mt-1.5 block min-h-[48px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {errors.reading_date && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {errors.reading_date}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {livePreview && (
                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-600">
                                            Perkiraan Pemakaian:
                                        </span>
                                        <span className="font-semibold text-slate-900">
                                            {formatUnitValue(livePreview.usage)} {formUnit}
                                        </span>
                                    </div>
                                    {livePreview.cost !== null && (
                                        <div className="mt-1 flex items-center justify-between">
                                            <span className="text-slate-600">
                                                Perkiraan Biaya:
                                            </span>
                                            <span className="font-semibold text-teal-800">
                                                {formatRupiah(livePreview.cost)}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="util-rate"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Tarif per {formUnit} (Opsional)
                                    </label>
                                    <div className="relative mt-1.5">
                                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-600">
                                            Rp
                                        </span>
                                        <input
                                            id="util-rate"
                                            type="text"
                                            inputMode="numeric"
                                            autoComplete="off"
                                            value={formatNumericInput(data.rate_per_unit)}
                                            onChange={(e) =>
                                                setData(
                                                    'rate_per_unit',
                                                    stripNonDigits(e.target.value),
                                                )
                                            }
                                            placeholder="1.445"
                                            className="block min-h-[44px] w-full rounded-lg border border-slate-300 py-2 pl-11 pr-3.5 text-sm font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="util-meter-name"
                                        className="block text-sm font-medium text-slate-900"
                                    >
                                        Nama Meteran
                                    </label>
                                    <input
                                        id="util-meter-name"
                                        type="text"
                                        value={data.meter_name}
                                        onChange={(e) =>
                                            setData('meter_name', e.target.value)
                                        }
                                        required
                                        className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="util-photo"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Foto Meteran (Opsional)
                                </label>
                                <div className="mt-1.5 flex items-center gap-2">
                                    <label
                                        htmlFor="util-photo"
                                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                                    >
                                        <Camera className="h-4 w-4" aria-hidden="true" />
                                        <span className="truncate">
                                            {data.photo
                                                ? data.photo.name
                                                : 'Ambil / Pilih Foto Meteran'}
                                        </span>
                                    </label>
                                    <input
                                        id="util-photo"
                                        type="file"
                                        accept="image/*"
                                        capture="environment"
                                        onChange={(e) =>
                                            setData('photo', e.target.files?.[0] ?? null)
                                        }
                                        className="sr-only"
                                    />
                                </div>
                                {errors.photo && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {errors.photo}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="util-note"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Catatan (Opsional)
                                </label>
                                <input
                                    id="util-note"
                                    type="text"
                                    value={data.note}
                                    onChange={(e) => setData('note', e.target.value)}
                                    placeholder="Contoh: Isi token Rp 200.000"
                                    className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                />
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
                                    disabled={processing}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-400"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan Catatan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Photo Preview Lightbox */}
            {previewPhoto && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Preview foto meteran"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setPreviewPhoto(null);
                        }
                    }}
                >
                    <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                            <div>
                                <p className="text-sm font-semibold text-slate-900">
                                    {previewPhoto.meter_name}
                                </p>
                                <p className="text-xs text-slate-600">
                                    {formatDateId(previewPhoto.reading_date)} · Stand{' '}
                                    {formatUnitValue(previewPhoto.reading_value)} {unit}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewPhoto(null)}
                                aria-label="Tutup preview foto"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>
                        <div className="bg-slate-100 p-3">
                            <img
                                src={previewPhoto.photo_url}
                                alt={`Foto meteran ${previewPhoto.meter_name} tanggal ${formatDateId(previewPhoto.reading_date)}`}
                                width="800"
                                height="600"
                                className="max-h-[70dvh] w-full rounded-lg object-contain"
                            />
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
