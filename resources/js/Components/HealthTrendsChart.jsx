import { formatDateId } from '@/utils/format';
import { useEffect, useState } from 'react';
import {
    CartesianGrid,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

function shortDateTick(isoDate) {
    const formatted = formatDateId(isoDate);
    const parts = formatted.split(' ');
    return parts.length >= 2 ? `${parts[0]} ${parts[1]}` : formatted;
}

function MetricTooltip({ active, payload, label, unit }) {
    if (!active || !payload || payload.length === 0) return null;

    return (
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
            <p className="font-semibold text-slate-900">{formatDateId(label)}</p>
            <p className="mt-1 font-bold text-teal-800">
                {payload[0].value} {unit}
            </p>
        </div>
    );
}

export default function HealthTrendsChart({
    memberName,
    isChild = false,
    targetWeightKg = null,
    weightSeries = [],
    heightSeries = [],
    bmiSeries = [],
}) {
    const [secondaryTab, setSecondaryTab] = useState(isChild ? 'height' : 'bmi');

    useEffect(() => {
        setSecondaryTab(isChild ? 'height' : 'bmi');
    }, [memberName, isChild]);

    const secondaryData = secondaryTab === 'height' ? heightSeries : bmiSeries;
    const secondaryUnit = secondaryTab === 'height' ? 'cm' : 'BMI';
    const secondaryColor = secondaryTab === 'height' ? '#0284C7' : '#D97706';

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Weight Trend with Target Reference Line */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                        <h3 className="text-base font-semibold text-slate-900">
                            Tren Berat Badan {memberName} (kg)
                        </h3>
                        <p className="text-xs text-slate-600">
                            {targetWeightKg !== null
                                ? `Garis putus hijau menandakan target ${targetWeightKg} kg.`
                                : 'Catatan perkembangan berat badan dari waktu ke waktu.'}
                        </p>
                    </div>
                </div>

                {weightSeries.length === 0 ? (
                    <div className="mt-4 flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                        Belum ada catatan berat badan untuk menampilkan grafik.
                    </div>
                ) : (
                    <div className="mt-3 h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                                data={weightSeries}
                                margin={{ top: 10, right: 14, left: -16, bottom: 0 }}
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#E2E8F0"
                                />
                                <XAxis
                                    dataKey="date"
                                    tickFormatter={shortDateTick}
                                    tick={{ fontSize: 11, fill: '#475569' }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    domain={['auto', 'auto']}
                                    tick={{ fontSize: 11, fill: '#64748B' }}
                                    axisLine={false}
                                    tickLine={false}
                                    width={48}
                                />
                                <Tooltip content={<MetricTooltip unit="kg" />} />
                                {targetWeightKg !== null && (
                                    <ReferenceLine
                                        y={Number(targetWeightKg)}
                                        stroke="#059669"
                                        strokeDasharray="5 4"
                                        strokeWidth={1.5}
                                        label={{
                                            value: `Target ${targetWeightKg} kg`,
                                            position: 'insideTopRight',
                                            fill: '#047857',
                                            fontSize: 11,
                                            fontWeight: 600,
                                        }}
                                    />
                                )}
                                <Line
                                    type="monotone"
                                    dataKey="value"
                                    name="Berat Badan"
                                    stroke="#0F766E"
                                    strokeWidth={2.5}
                                    dot={{ r: 4, fill: '#FFFFFF', strokeWidth: 2 }}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </section>

            {/* Secondary Chart: Height (cm) & BMI Trend Switcher */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h3 className="text-base font-semibold text-slate-900">
                            {secondaryTab === 'height'
                                ? `Pertumbuhan Tinggi Badan (cm)`
                                : `Tren Indeks Massa Tubuh (BMI)`}
                        </h3>
                        <p className="text-xs text-slate-600">
                            {secondaryTab === 'height'
                                ? 'Memantau pertumbuhan tinggi badan dari waktu ke waktu.'
                                : 'Riwayat nilai BMI berdasarkan berat & tinggi tercatat.'}
                        </p>
                    </div>

                    <div
                        role="tablist"
                        aria-label="Pilih grafik pertumbuhan atau BMI"
                        className="inline-flex rounded-lg bg-slate-100 p-1"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={secondaryTab === 'height'}
                            onClick={() => setSecondaryTab('height')}
                            className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                                secondaryTab === 'height'
                                    ? 'bg-teal-700 text-white'
                                    : 'text-slate-700 hover:bg-white'
                            }`}
                        >
                            Tinggi (cm)
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={secondaryTab === 'bmi'}
                            onClick={() => setSecondaryTab('bmi')}
                            className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                                secondaryTab === 'bmi'
                                    ? 'bg-teal-700 text-white'
                                    : 'text-slate-700 hover:bg-white'
                            }`}
                        >
                            Tren BMI
                        </button>
                    </div>
                </div>

                {secondaryData.length === 0 ? (
                    <div className="mt-4 flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                        Belum ada catatan{' '}
                        {secondaryTab === 'height' ? 'tinggi badan' : 'BMI'} untuk
                        menampilkan grafik.
                    </div>
                ) : (
                    <div className="mt-3 h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                                data={secondaryData}
                                margin={{ top: 10, right: 14, left: -16, bottom: 0 }}
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#E2E8F0"
                                />
                                <XAxis
                                    dataKey="date"
                                    tickFormatter={shortDateTick}
                                    tick={{ fontSize: 11, fill: '#475569' }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    domain={['auto', 'auto']}
                                    tick={{ fontSize: 11, fill: '#64748B' }}
                                    axisLine={false}
                                    tickLine={false}
                                    width={48}
                                />
                                <Tooltip
                                    content={<MetricTooltip unit={secondaryUnit} />}
                                />
                                {secondaryTab === 'bmi' && !isChild && (
                                    <>
                                        <ReferenceLine
                                            y={18.5}
                                            stroke="#059669"
                                            strokeDasharray="4 4"
                                            strokeWidth={1}
                                        />
                                        <ReferenceLine
                                            y={25}
                                            stroke="#D97706"
                                            strokeDasharray="4 4"
                                            strokeWidth={1}
                                        />
                                    </>
                                )}
                                <Line
                                    type="monotone"
                                    dataKey="value"
                                    name={
                                        secondaryTab === 'height'
                                            ? 'Tinggi Badan'
                                            : 'BMI'
                                    }
                                    stroke={secondaryColor}
                                    strokeWidth={2.5}
                                    dot={{ r: 4, fill: '#FFFFFF', strokeWidth: 2 }}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </section>
        </div>
    );
}
