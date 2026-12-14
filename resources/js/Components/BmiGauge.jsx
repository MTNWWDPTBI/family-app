export function getBmiMeta(bmi) {
    const val = Number(bmi);
    if (Number.isNaN(val) || val <= 0) return null;

    if (val < 18.5) {
        return {
            label: 'Berat Kurang',
            status: 'underweight',
            badge: 'border-sky-200 bg-sky-50 text-sky-900',
        };
    }
    if (val < 25) {
        return {
            label: 'Normal / Ideal',
            status: 'normal',
            badge: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        };
    }
    if (val < 30) {
        return {
            label: 'Berat Berlebih',
            status: 'overweight',
            badge: 'border-amber-300 bg-amber-50 text-amber-900',
        };
    }
    return {
        label: 'Obesitas',
        status: 'obese',
        badge: 'border-rose-200 bg-rose-50 text-rose-800',
    };
}

export default function BmiGauge({
    bmi,
    weightKg = null,
    targetWeightKg = null,
    isChild = false,
    compact = false,
}) {
    const numBmi = Number(bmi);
    const hasBmi = !Number.isNaN(numBmi) && numBmi > 0;
    const meta = hasBmi ? getBmiMeta(numBmi) : null;

    // Map BMI [14..38] -> [0%..100%]
    const markerPct = hasBmi
        ? Math.max(2, Math.min(98, ((numBmi - 14) / (38 - 14)) * 100))
        : 0;

    const targetDiffText = (() => {
        const w = Number(weightKg);
        const t = Number(targetWeightKg);
        if (
            weightKg === null ||
            weightKg === '' ||
            targetWeightKg === null ||
            targetWeightKg === '' ||
            Number.isNaN(w) ||
            Number.isNaN(t)
        ) {
            return null;
        }
        const diff = Number((w - t).toFixed(1));
        if (Math.abs(diff) < 0.05) {
            return `Target ${t} kg telah tercapai`;
        }
        if (diff > 0) {
            return `Selisih ${diff.toFixed(1)} kg untuk turun ke target ${t} kg`;
        }
        return `Selisih ${Math.abs(diff).toFixed(1)} kg untuk naik ke target ${t} kg`;
    })();

    if (!hasBmi) {
        return null;
    }

    return (
        <div
            className={`rounded-xl border border-slate-200 bg-slate-50 ${
                compact ? 'p-3.5' : 'p-4'
            }`}
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <span className="text-xs font-medium text-slate-600">
                        BMI Terhitung
                    </span>
                    <p className="text-lg font-bold tabular-nums text-slate-900">
                        {numBmi.toFixed(1)}
                    </p>
                </div>

                {meta && !isChild && (
                    <span
                        className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${meta.badge}`}
                    >
                        {meta.label}
                    </span>
                )}
                {isChild && (
                    <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                        Pemantauan Anak (&lt;18 thn)
                    </span>
                )}
            </div>

            {/* 4-Zone Visual Gauge */}
            <div className="mt-3">
                <div className="relative h-3 w-full overflow-visible rounded-full">
                    <div className="flex h-full w-full overflow-hidden rounded-full">
                        {/* 14 -> 18.5 (~19%) */}
                        <div className="h-full w-[19%] bg-sky-400" />
                        {/* 18.5 -> 25 (~27%) */}
                        <div className="h-full w-[27%] bg-emerald-500" />
                        {/* 25 -> 30 (~21%) */}
                        <div className="h-full w-[21%] bg-amber-400" />
                        {/* 30 -> 38 (~33%) */}
                        <div className="h-full w-[33%] bg-rose-500" />
                    </div>
                    <span
                        className="absolute top-1/2 h-5 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-slate-900 shadow"
                        style={{ left: `${markerPct}%` }}
                        aria-hidden="true"
                    />
                </div>

                <div className="mt-1.5 flex justify-between text-[10px] font-medium text-slate-500">
                    <span>Kurus (&lt;18.5)</span>
                    <span>Ideal (18.5-24.9)</span>
                    <span>Berlebih</span>
                    <span>Obesitas (30+)</span>
                </div>
            </div>

            {targetDiffText && (
                <p className="mt-2.5 border-t border-slate-200 pt-2 text-xs font-semibold text-teal-800">
                    {targetDiffText}
                </p>
            )}
        </div>
    );
}
