import { formatDateId } from '@/utils/format';

export default function HealthLineChart({
    title,
    unit,
    series = [],
    targetValue = null,
    strokeColor = '#0F766E',
}) {
    const width = 560;
    const height = 190;
    const padX = 42;
    const padY = 22;

    if (!series || series.length === 0) {
        return (
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                    Belum ada data {unit} tercatat untuk menampilkan grafik perkembangan.
                </div>
            </section>
        );
    }

    const values = series.map((pt) => Number(pt.value));
    if (targetValue !== null && targetValue !== undefined) {
        values.push(Number(targetValue));
    }

    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const span = rawMax - rawMin;
    const padding = span > 0 ? span * 0.15 : 2;
    const minVal = Math.max(0, rawMin - padding);
    const maxVal = rawMax + padding;
    const range = maxVal - minVal || 1;

    const plotW = width - padX * 2;
    const plotH = height - padY * 2;

    const getX = (index) => {
        if (series.length === 1) return padX + plotW / 2;
        return padX + (index / (series.length - 1)) * plotW;
    };

    const getY = (val) => {
        const ratio = (Number(val) - minVal) / range;
        return padY + plotH - ratio * plotH;
    };

    const polylinePoints = series
        .map((pt, idx) => `${getX(idx).toFixed(1)},${getY(pt.value).toFixed(1)}`)
        .join(' ');

    const targetY =
        targetValue !== null && targetValue !== undefined
            ? getY(targetValue)
            : null;

    const first = series[0];
    const last = series[series.length - 1];

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                <span className="text-xs font-medium text-slate-600">
                    Terakhir: {last.value} {unit} ({formatDateId(last.date)})
                </span>
            </div>

            <div className="mt-4 w-full overflow-hidden">
                <svg
                    viewBox={`0 0 ${width} ${height}`}
                    role="img"
                    aria-label={`${title}, ${series.length} titik data dari ${first.value} ${unit} ke ${last.value} ${unit}`}
                    className="h-auto w-full"
                >
                    {/* Horizontal Gridlines */}
                    {[0, 0.5, 1].map((step) => {
                        const y = padY + plotH * step;
                        const labelVal = (maxVal - range * step).toFixed(1);
                        return (
                            <g key={step}>
                                <line
                                    x1={padX}
                                    y1={y}
                                    x2={width - padX}
                                    y2={y}
                                    stroke="#E2E8F0"
                                    strokeWidth="1"
                                />
                                <text
                                    x={padX - 6}
                                    y={y + 4}
                                    textAnchor="end"
                                    fontSize="10"
                                    fill="#64748B"
                                >
                                    {labelVal}
                                </text>
                            </g>
                        );
                    })}

                    {/* Target Reference Line */}
                    {targetY !== null && (
                        <g>
                            <line
                                x1={padX}
                                y1={targetY}
                                x2={width - padX}
                                y2={targetY}
                                stroke="#059669"
                                strokeWidth="1.5"
                                strokeDasharray="5 4"
                            />
                            <text
                                x={width - padX}
                                y={Math.max(12, targetY - 5)}
                                textAnchor="end"
                                fontSize="10"
                                fontWeight="600"
                                fill="#047857"
                            >
                                Target: {targetValue} {unit}
                            </text>
                        </g>
                    )}

                    {/* Trend Line */}
                    {series.length >= 2 && (
                        <polyline
                            fill="none"
                            stroke={strokeColor}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={polylinePoints}
                        />
                    )}

                    {/* Data Dots */}
                    {series.map((pt, idx) => (
                        <g key={`${pt.date}-${idx}`}>
                            <circle
                                cx={getX(idx)}
                                cy={getY(pt.value)}
                                r="4"
                                fill="#FFFFFF"
                                stroke={strokeColor}
                                strokeWidth="2.5"
                            >
                                <title>
                                    {formatDateId(pt.date)}: {pt.value} {unit}
                                </title>
                            </circle>
                        </g>
                    ))}
                </svg>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                <span>{formatDateId(first.date)}</span>
                {series.length > 1 && <span>{formatDateId(last.date)}</span>}
            </div>
        </section>
    );
}
