import AnimatedNumber from '@/Components/AnimatedNumber';
import FormErrorSummary from '@/Components/FormErrorSummary';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    formatDateId,
    formatNumericInput,
    formatRupiah,
    normalizeDateForSubmit,
    normalizeDecimalForSubmit,
    parseCurrencyForSubmit,
    sanitizeDecimalInput,
    stripNonDigits,
    todayIso,
} from '@/utils/format';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Camera,
    Droplets,
    Image as ImageIcon,
    Plus,
    Trash2,
    TrendingDown,
    TrendingUp,
    X,
    Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
    Bar,
    CartesianGrid,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

function formatUnitValue(value) {
    const num = Number(value ?? 0);
    if (Number.isNaN(num)) return '0';
    return new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: 2,
    }).format(num);
}

function formatCompactRp(value) {
    const num = Number(value ?? 0);
    if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)} Jt`;
    if (num >= 1_000) return `${Math.round(num / 1_000)} Rb`;
    return String(num);
}

function UtilityChartTooltip({ active, payload, label, unit }) {
    if (!active || !payload || payload.length === 0) return null;

    const usageEntry = payload.find((p) => p.dataKey === 'usage');
    const costEntry = payload.find((p) => p.dataKey === 'cost');

    return (
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
            <p className="mb-1 font-semibold text-slate-900">{label}</p>
            {usageEntry && (
                <p className="font-semibold text-teal-800">
                    Pemakaian: {formatUnitValue(usageEntry.value)} {unit}
                </p>
            )}
            {costEntry && (
                <p className="mt-0.5 font-semibold text-amber-800">
                    Est. Biaya: {formatRupiah(costEntry.value)}
                </p>
            )}
        </div>
    );
}

export default function UtilitiesIndex({
    activeTab,
    meterFilter,
    availableMeters = [],
    stats,
    monthlyTrend,
    readings,
    defaults,
    meterSnapshots = {},
    wallets = [],
    expenseCategories = [],
}) {
    const [modalOpen, setModalOpen] = useState(false);
    const [previewPhoto, setPreviewPhoto] = useState(null);
    const [localPhotoPreview, setLocalPhotoPreview] = useState(null);

    const unit = activeTab === 'water' ? 'm³' : 'kWh';
    const currentDefault = defaults[activeTab] || {};

    const defaultUtilityCategory = useMemo(() => {
        const match = expenseCategories.find((c) =>
            /listrik|air|utilitas|tagihan/i.test(c.name),
        );
        return match ?? expenseCategories[0] ?? null;
    }, [expenseCategories]);

    const { url: currentUrl } = usePage();
    const {
        data,
        setData,
        post,
        processing,
        errors,
        reset,
        clearErrors,
        transform,
    } = useForm({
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
        record_as_expense: false,
        wallet_id: wallets[0]?.id ? String(wallets[0].id) : '',
        category_id: defaultUtilityCategory
            ? String(defaultUtilityCategory.id)
            : '',
    });

    useEffect(() => {
        if (!data.photo) {
            setLocalPhotoPreview(null);
            return;
        }
        const objectUrl = URL.createObjectURL(data.photo);
        setLocalPhotoPreview(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [data.photo]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('action') === 'record') {
            openRecordModal(activeTab);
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
        const handleOpenModal = () => openRecordModal(activeTab);
        window.addEventListener('open-utility-modal', handleOpenModal);
        return () =>
            window.removeEventListener('open-utility-modal', handleOpenModal);
    }, [activeTab, meterFilter, defaults, meterSnapshots, wallets]);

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

    const handleMeterFilterChange = (nextMeter) => {
        router.get(
            route('utilities.index'),
            {
                tab: activeTab,
                meter_name: nextMeter || undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const openRecordModal = (targetType = activeTab) => {
        clearErrors();
        const def = defaults[targetType] || {};
        const preferredMeter =
            targetType === activeTab && meterFilter
                ? meterFilter
                : def.meter_name ||
                  (targetType === 'electricity'
                      ? 'Meteran Listrik Utama'
                      : 'Meteran Air PDAM');
        const snap = meterSnapshots?.[targetType]?.[preferredMeter] || def;

        setData({
            utility_type: targetType,
            meter_name: preferredMeter,
            reading_type:
                targetType === 'water' ? 'postpaid' : snap.reading_type || 'postpaid',
            is_topup: false,
            reading_value: '',
            rate_per_unit:
                snap.rate_per_unit !== null && snap.rate_per_unit !== undefined
                    ? String(Math.round(Number(snap.rate_per_unit)))
                    : '',
            reading_date: todayIso(),
            photo: null,
            note: '',
            record_as_expense: false,
            wallet_id: wallets[0]?.id ? String(wallets[0].id) : '',
            category_id: defaultUtilityCategory
                ? String(defaultUtilityCategory.id)
                : '',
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

    const formUnit = data.utility_type === 'water' ? 'm³' : 'kWh';
    const typeSnapshots = meterSnapshots?.[data.utility_type] || {};
    const matchedMeterSnapshot = typeSnapshots[data.meter_name.trim()] || null;
    const meterSuggestions = Object.keys(typeSnapshots);

    const livePreview = useMemo(() => {
        const normalizedVal = normalizeDecimalForSubmit(data.reading_value);
        const currentVal = parseFloat(normalizedVal);
        if (Number.isNaN(currentVal)) return null;

        const prevVal = matchedMeterSnapshot?.last_reading_value ?? null;
        const rateNum = parseCurrencyForSubmit(data.rate_per_unit);
        const rate = rateNum !== '' ? Number(rateNum) : null;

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
        return { usage, cost, hasBaseline: prevVal !== null };
    }, [
        data.reading_value,
        data.reading_type,
        data.is_topup,
        data.rate_per_unit,
        matchedMeterSnapshot,
    ]);

    const handleSubmit = (e) => {
        e.preventDefault();

        transform((payload) => {
            const ratePerUnit = parseCurrencyForSubmit(payload.rate_per_unit);
            const cleaned = {
                utility_type: payload.utility_type,
                meter_name: payload.meter_name,
                reading_type:
                    payload.utility_type === 'water'
                        ? 'postpaid'
                        : payload.reading_type,
                is_topup: payload.is_topup ? 1 : 0,
                reading_value: normalizeDecimalForSubmit(payload.reading_value),
                reading_date: normalizeDateForSubmit(payload.reading_date),
                note: payload.note ?? '',
                record_as_expense: payload.record_as_expense ? 1 : 0,
            };

            if (ratePerUnit !== '') {
                cleaned.rate_per_unit = ratePerUnit;
            }

            if (payload.photo instanceof File) {
                cleaned.photo = payload.photo;
            }

            if (payload.record_as_expense) {
                cleaned.wallet_id = payload.wallet_id;
                cleaned.category_id = payload.category_id;
            }

            return cleaned;
        });

        post(route('utilities.store'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                reset('reading_value', 'photo', 'note', 'is_topup', 'record_as_expense');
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

    const hasAnyTrendData = monthlyTrend.some(
        (m) => Number(m.usage ?? 0) > 0 || Number(m.cost ?? 0) > 0,
    );

    const changePct = stats.usage_change_pct;
    const isCheaperOrEqual = changePct !== null && changePct <= 0;

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                            Meteran Listrik & Air
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Pantau pemakaian multi-meteran, tren biaya bulanan, dan foto bukti stand meter.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => openRecordModal(activeTab)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Catat Meteran</span>
                    </button>
                </div>
            }
        >
            <Head title="Listrik & Air" />

            <div className="space-y-6">
                {/* 2 Main Utility Tabs + Multi-Meter Filter */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div
                        role="tablist"
                        aria-label="Pilih jenis utilitas"
                        className="grid flex-1 grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-1.5 sm:max-w-md"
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

                    {availableMeters.length > 0 && (
                        <div className="sm:w-64">
                            <select
                                aria-label="Filter berdasarkan nama meteran"
                                value={meterFilter || ''}
                                onChange={(e) =>
                                    handleMeterFilterChange(e.target.value)
                                }
                                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                            >
                                <option value="">
                                    Semua Meteran ({availableMeters.length})
                                </option>
                                {availableMeters.map((mName) => (
                                    <option key={mName} value={mName}>
                                        {mName}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                {/* Current Month Statistics + Month-over-Month Badge */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium text-slate-600">
                                Pemakaian Bulan Ini
                            </p>
                            {changePct !== null && (
                                <span
                                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${
                                        isCheaperOrEqual
                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                            : 'border-rose-200 bg-rose-50 text-rose-800'
                                    }`}
                                >
                                    {isCheaperOrEqual ? (
                                        <TrendingDown
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <TrendingUp
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <span>
                                        {isCheaperOrEqual
                                            ? `${changePct}%`
                                            : `+${changePct}%`}
                                    </span>
                                </span>
                            )}
                        </div>
                        <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                            <AnimatedNumber
                                value={stats.total_usage}
                                format="number"
                                decimals={1}
                                suffix={` ${unit}`}
                            />
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                            {stats.last_month_usage > 0
                                ? `Bulan lalu: ${formatUnitValue(stats.last_month_usage)} ${unit}`
                                : 'Belum ada data bulan lalu sebagai pembanding'}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-600">
                            Rata-rata Harian
                        </p>
                        <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                            <AnimatedNumber
                                value={stats.average_daily_usage}
                                format="number"
                                decimals={2}
                                suffix={` ${unit}/hari`}
                            />
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                            Dihitung dari hari berjalan bulan ini
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-600">
                            Estimasi Biaya Bulan Ini
                        </p>
                        <p className="mt-1.5 text-2xl font-bold tracking-tight text-teal-800">
                            <AnimatedNumber
                                value={stats.estimated_monthly_cost}
                                format="rupiah"
                            />
                        </p>
                        {stats.last_month_cost > 0 && (
                            <p className="mt-1 text-xs text-slate-600">
                                Bulan lalu: {formatRupiah(stats.last_month_cost)}
                            </p>
                        )}
                    </div>
                </section>

                {/* Recharts Monthly Usage & Cost Trend */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900">
                                Tren Pemakaian & Estimasi Biaya{' '}
                                {activeTab === 'water' ? 'Air' : 'Listrik'} (6 Bulan)
                            </h2>
                            <p className="text-xs text-slate-600">
                                {meterFilter
                                    ? `Khusus meteran: ${meterFilter}`
                                    : 'Gabungan seluruh meteran aktif'}
                            </p>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1.5">
                                <span
                                    className="h-2.5 w-2.5 rounded-sm bg-teal-700"
                                    aria-hidden="true"
                                />
                                Pemakaian ({unit})
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span
                                    className="h-2.5 w-2.5 rounded-full bg-amber-600"
                                    aria-hidden="true"
                                />
                                Est. Biaya (Rp)
                            </span>
                        </div>
                    </div>

                    {!hasAnyTrendData ? (
                        <div className="mt-4 flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                            Belum ada data pemakaian untuk ditampilkan pada grafik 6 bulan terakhir.
                        </div>
                    ) : (
                        <div className="mt-4 h-60 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <ComposedChart
                                    data={monthlyTrend}
                                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        stroke="#E2E8F0"
                                    />
                                    <XAxis
                                        dataKey="label"
                                        tick={{ fontSize: 11, fill: '#475569' }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <YAxis
                                        yAxisId="left"
                                        tick={{ fontSize: 11, fill: '#64748B' }}
                                        axisLine={false}
                                        tickLine={false}
                                        width={48}
                                    />
                                    <YAxis
                                        yAxisId="right"
                                        orientation="right"
                                        tickFormatter={formatCompactRp}
                                        tick={{ fontSize: 11, fill: '#B45309' }}
                                        axisLine={false}
                                        tickLine={false}
                                        width={52}
                                    />
                                    <Tooltip
                                        content={<UtilityChartTooltip unit={unit} />}
                                    />
                                    <Bar
                                        yAxisId="left"
                                        dataKey="usage"
                                        name={`Pemakaian (${unit})`}
                                        fill="#0F766E"
                                        radius={[6, 6, 0, 0]}
                                        maxBarSize={32}
                                    />
                                    <Line
                                        yAxisId="right"
                                        type="monotone"
                                        dataKey="cost"
                                        name="Estimasi Biaya"
                                        stroke="#D97706"
                                        strokeWidth={2.5}
                                        dot={{ r: 4, fill: '#FFFFFF', strokeWidth: 2 }}
                                    />
                                </ComposedChart>
                            </ResponsiveContainer>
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
                                                Stand: {formatUnitValue(item.reading_value)}{' '}
                                                {unit}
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
                                            {formatDateId(item.reading_date)} ·{' '}
                                            {item.meter_name} · oleh {item.recorded_by_name}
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
                                {matchedMeterSnapshot && (
                                    <p className="text-xs text-slate-600">
                                        Stand terakhir ({data.meter_name}):{' '}
                                        {formatUnitValue(
                                            matchedMeterSnapshot.last_reading_value,
                                        )}{' '}
                                        {formUnit} (
                                        {formatDateId(
                                            matchedMeterSnapshot.last_reading_date,
                                        )}
                                        )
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
                            <FormErrorSummary errors={errors} />
                            <div className="grid grid-cols-2 gap-2.5">
                                {[
                                    { value: 'electricity', label: 'Listrik (kWh)' },
                                    { value: 'water', label: 'Air (m³)' },
                                ].map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => handleUtilityTypeChange(opt.value)}
                                        className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                                            data.utility_type === opt.value
                                                ? 'border-teal-700 bg-teal-50 text-teal-900'
                                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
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
                                    list="utility-meter-suggestions"
                                    type="text"
                                    value={data.meter_name}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setData('meter_name', val);
                                        const snap = typeSnapshots[val.trim()];
                                        if (snap) {
                                            setData((prev) => ({
                                                ...prev,
                                                meter_name: val,
                                                reading_type:
                                                    prev.utility_type === 'water'
                                                        ? 'postpaid'
                                                        : snap.reading_type ||
                                                          prev.reading_type,
                                                rate_per_unit:
                                                    snap.rate_per_unit !== null
                                                        ? String(
                                                              Math.round(
                                                                  Number(
                                                                      snap.rate_per_unit,
                                                                  ),
                                                              ),
                                                          )
                                                        : prev.rate_per_unit,
                                            }));
                                        }
                                    }}
                                    placeholder="Contoh: Meteran Rumah Utama atau PDAM"
                                    required
                                    className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                />
                                <datalist id="utility-meter-suggestions">
                                    {meterSuggestions.map((name) => (
                                        <option key={name} value={name} />
                                    ))}
                                </datalist>
                                {errors.meter_name && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {errors.meter_name}
                                    </p>
                                )}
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
                                                className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium ${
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
                                                Aktifkan saat mengisi token baru agar pemakaian dihitung 0 dan angka ini menjadi titik acuan baru.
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
                                        type="text"
                                        inputMode="decimal"
                                        autoComplete="off"
                                        value={data.reading_value}
                                        onChange={(e) =>
                                            setData(
                                                'reading_value',
                                                sanitizeDecimalInput(
                                                    e.target.value,
                                                ),
                                            )
                                        }
                                        placeholder="Contoh: 1245,5"
                                        required
                                        className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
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
                                        className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {errors.reading_date && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {errors.reading_date}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Live Calculator Preview */}
                            {livePreview && (
                                <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs">
                                    <p className="mb-1.5 font-semibold text-teal-950">
                                        Kalkulator Pemakaian Real-Time
                                    </p>
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-700">
                                            Selisih Pemakaian:
                                        </span>
                                        <span className="font-bold text-slate-900">
                                            {formatUnitValue(livePreview.usage)}{' '}
                                            {formUnit}
                                        </span>
                                    </div>
                                    {livePreview.cost !== null && (
                                        <div className="mt-1 flex items-center justify-between">
                                            <span className="text-slate-700">
                                                Estimasi Biaya:
                                            </span>
                                            <span className="font-bold text-teal-800">
                                                {formatRupiah(livePreview.cost)}
                                            </span>
                                        </div>
                                    )}
                                    {!livePreview.hasBaseline && (
                                        <p className="mt-1 text-[11px] text-slate-600">
                                            Pencatatan pertama untuk meteran ini akan menjadi titik acuan awal.
                                        </p>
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
                                            className="block min-h-[44px] w-full rounded-xl border border-slate-300 py-2 pl-11 pr-3.5 text-sm font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                        />
                                    </div>
                                    {errors.rate_per_unit && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {errors.rate_per_unit}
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
                                        className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                                    />
                                    {errors.note && (
                                        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                            {errors.note}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Photo Upload + Pre-upload Preview */}
                            <div>
                                <label
                                    htmlFor="util-photo"
                                    className="block text-sm font-medium text-slate-900"
                                >
                                    Foto Meteran (Opsional)
                                </label>
                                <div className="mt-1.5">
                                    <label
                                        htmlFor="util-photo"
                                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                                    >
                                        <Camera className="h-4 w-4" aria-hidden="true" />
                                        <span className="truncate">
                                            {data.photo
                                                ? data.photo.name
                                                : 'Buka Kamera / Pilih Foto Meteran'}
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

                                {localPhotoPreview && (
                                    <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                                        <img
                                            src={localPhotoPreview}
                                            alt="Pratinjau foto meteran sebelum diunggah"
                                            width="72"
                                            height="72"
                                            className="h-16 w-16 rounded-lg object-cover"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-xs font-semibold text-slate-900">
                                                {data.photo?.name}
                                            </p>
                                            <p className="text-[11px] text-slate-600">
                                                Siap diunggah bersama catatan meteran
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setData('photo', null)}
                                            aria-label="Hapus foto terpilih"
                                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200"
                                        >
                                            <X className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </div>
                                )}

                                {errors.photo && (
                                    <p role="alert" className="mt-1 text-sm font-medium text-red-700">
                                        {errors.photo}
                                    </p>
                                )}
                            </div>

                            {/* Optional Auto-Record as Financial Expense */}
                            {wallets.length > 0 && expenseCategories.length > 0 && (
                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                                    <label className="flex min-h-[36px] items-start gap-2.5 text-sm">
                                        <input
                                            type="checkbox"
                                            checked={data.record_as_expense}
                                            onChange={(e) =>
                                                setData(
                                                    'record_as_expense',
                                                    e.target.checked,
                                                )
                                            }
                                            className="mt-0.5 h-4 w-4 rounded border-slate-400 text-teal-700 focus:ring-teal-700"
                                        />
                                        <span>
                                            <span className="block font-semibold text-slate-900">
                                                Catat estimasi biaya sebagai transaksi pengeluaran
                                            </span>
                                            <span className="block text-xs text-slate-600">
                                                Otomatis memotong saldo dompet terpilih jika estimasi biaya &gt; Rp 0.
                                            </span>
                                        </span>
                                    </label>

                                    {data.record_as_expense && (
                                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <div>
                                                <label
                                                    htmlFor="util-wallet"
                                                    className="block text-xs font-medium text-slate-800"
                                                >
                                                    Dompet Pembayaran
                                                </label>
                                                <select
                                                    id="util-wallet"
                                                    value={data.wallet_id}
                                                    onChange={(e) =>
                                                        setData('wallet_id', e.target.value)
                                                    }
                                                    required
                                                    className="mt-1 block min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                                                >
                                                    {wallets.map((w) => (
                                                        <option key={w.id} value={w.id}>
                                                            {w.name} ({formatRupiah(w.current_balance)})
                                                        </option>
                                                    ))}
                                                </select>
                                                {errors.wallet_id && (
                                                    <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                                                        {errors.wallet_id}
                                                    </p>
                                                )}
                                            </div>
                                            <div>
                                                <label
                                                    htmlFor="util-category"
                                                    className="block text-xs font-medium text-slate-800"
                                                >
                                                    Kategori Pengeluaran
                                                </label>
                                                <select
                                                    id="util-category"
                                                    value={data.category_id}
                                                    onChange={(e) =>
                                                        setData('category_id', e.target.value)
                                                    }
                                                    required
                                                    className="mt-1 block min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                                                >
                                                    {expenseCategories.map((cat) => (
                                                        <option key={cat.id} value={cat.id}>
                                                            {cat.name}
                                                        </option>
                                                    ))}
                                                </select>
                                                {errors.category_id && (
                                                    <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                                                        {errors.category_id}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-400"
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
