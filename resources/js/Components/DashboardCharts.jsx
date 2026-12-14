import { formatRupiah, MONTHS_LONG_ID } from '@/utils/format';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

function formatCompactAxis(value) {
    const num = Number(value ?? 0);
    if (num >= 1_000_000) {
        return `${(num / 1_000_000).toFixed(num % 1_000_000 === 0 ? 0 : 1)} Jt`;
    }
    if (num >= 1_000) {
        return `${Math.round(num / 1_000)} Rb`;
    }
    return String(num);
}

function DonutTooltip({ active, payload }) {
    if (!active || !payload || payload.length === 0) {
        return null;
    }

    const item = payload[0].payload;
    return (
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
            <p className="font-semibold text-slate-900">{item.name}</p>
            <p className="mt-1 font-bold text-teal-800">
                {formatRupiah(item.value)} ({item.percentage}%)
            </p>
            <p className="text-slate-500">{item.count} transaksi</p>
        </div>
    );
}

function TrendTooltip({ active, payload, label }) {
    if (!active || !payload || payload.length === 0) {
        return null;
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
            <p className="mb-1.5 font-semibold text-slate-900">{label}</p>
            {payload.map((entry) => (
                <div
                    key={entry.dataKey}
                    className="flex items-center justify-between gap-4 py-0.5"
                >
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                        <span
                            className="h-2.5 w-2.5 rounded-sm"
                            style={{ backgroundColor: entry.color }}
                            aria-hidden="true"
                        />
                        {entry.name}
                    </span>
                    <span className="font-semibold tabular-nums text-slate-900">
                        {formatRupiah(entry.value)}
                    </span>
                </div>
            ))}
        </div>
    );
}

export default function DashboardCharts({
    expenseByCategory = [],
    sixMonthTrend = [],
    month,
    year,
}) {
    const monthLabel = MONTHS_LONG_ID[(month || 1) - 1] || '';
    const hasTrendData = sixMonthTrend.some(
        (m) => Number(m.income) > 0 || Number(m.expense) > 0,
    );

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Donut Chart: Pengeluaran per Kategori */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-3">
                    <h2 className="text-base font-semibold text-slate-900">
                        Pengeluaran per Kategori ({monthLabel} {year})
                    </h2>
                    <p className="text-xs text-slate-600">
                        Proporsi belanja keluarga tanpa menghitung transfer antar-dompet.
                    </p>
                </div>

                {expenseByCategory.length === 0 ? (
                    <div className="mt-4 flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                        Belum ada pengeluaran tercatat pada {monthLabel} {year}.
                    </div>
                ) : (
                    <div className="mt-2 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                        <div className="h-52 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={expenseByCategory}
                                        dataKey="value"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={52}
                                        outerRadius={82}
                                        paddingAngle={2}
                                        stroke="#FFFFFF"
                                        strokeWidth={2}
                                    >
                                        {expenseByCategory.map((entry, idx) => (
                                            <Cell
                                                key={entry.category_id ?? idx}
                                                fill={entry.color || '#0F766E'}
                                            />
                                        ))}
                                    </Pie>
                                    <Tooltip content={<DonutTooltip />} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>

                        <ul className="max-h-52 space-y-2.5 overflow-y-auto pr-1 text-xs">
                            {expenseByCategory.map((item, idx) => (
                                <li
                                    key={item.category_id ?? idx}
                                    className="flex items-center justify-between gap-2"
                                >
                                    <div className="flex min-w-0 items-center gap-2">
                                        <span
                                            className="h-3 w-3 shrink-0 rounded-sm"
                                            style={{
                                                backgroundColor:
                                                    item.color || '#0F766E',
                                            }}
                                            aria-hidden="true"
                                        />
                                        <span className="truncate font-medium text-slate-800">
                                            {item.name}
                                        </span>
                                    </div>
                                    <div className="shrink-0 text-right tabular-nums">
                                        <span className="font-semibold text-slate-900">
                                            {formatRupiah(item.value)}
                                        </span>
                                        <span className="ml-1.5 text-slate-500">
                                            {item.percentage}%
                                        </span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </section>

            {/* Bar Chart: Tren 6 Bulan Terakhir */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                    <div>
                        <h2 className="text-base font-semibold text-slate-900">
                            Tren Pemasukan vs Pengeluaran (6 Bulan)
                        </h2>
                        <p className="text-xs text-slate-600">
                            Perbandingan arus kas bulanan hingga {monthLabel} {year}.
                        </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                            <span
                                className="h-2.5 w-2.5 rounded-sm bg-emerald-600"
                                aria-hidden="true"
                            />
                            Pemasukan
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span
                                className="h-2.5 w-2.5 rounded-sm bg-rose-600"
                                aria-hidden="true"
                            />
                            Pengeluaran
                        </span>
                    </div>
                </div>

                {!hasTrendData ? (
                    <div className="mt-4 flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                        Belum ada data pemasukan atau pengeluaran dalam 6 bulan terakhir.
                    </div>
                ) : (
                    <div className="mt-3 h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={sixMonthTrend}
                                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                                barGap={4}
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
                                    tickFormatter={formatCompactAxis}
                                    tick={{ fontSize: 11, fill: '#64748B' }}
                                    axisLine={false}
                                    tickLine={false}
                                    width={56}
                                />
                                <Tooltip content={<TrendTooltip />} />
                                <Bar
                                    dataKey="income"
                                    name="Pemasukan"
                                    fill="#059669"
                                    radius={[5, 5, 0, 0]}
                                    maxBarSize={24}
                                />
                                <Bar
                                    dataKey="expense"
                                    name="Pengeluaran"
                                    fill="#E11D48"
                                    radius={[5, 5, 0, 0]}
                                    maxBarSize={24}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </section>
        </div>
    );
}
