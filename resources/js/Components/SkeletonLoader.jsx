export default function SkeletonLoader({
    variant = 'card',
    rows = 3,
    className = '',
    label = 'Memuat data...',
}) {
    if (variant === 'stat') {
        return (
            <div
                role="status"
                aria-busy="true"
                aria-label={label}
                className={`rounded-2xl border border-slate-200 bg-white p-5 ${className}`}
            >
                <div className="skeleton-shimmer h-3.5 w-28 rounded-md" />
                <div className="skeleton-shimmer mt-3 h-7 w-40 rounded-lg" />
                <div className="skeleton-shimmer mt-2.5 h-3 w-24 rounded-md" />
                <span className="sr-only">{label}</span>
            </div>
        );
    }

    if (variant === 'chart') {
        return (
            <div
                role="status"
                aria-busy="true"
                aria-label={label}
                className={`rounded-2xl border border-slate-200 bg-white p-5 ${className}`}
            >
                <div className="skeleton-shimmer h-4 w-48 rounded-md" />
                <div className="mt-6 grid grid-cols-6 items-end gap-3">
                    {[45, 72, 58, 88, 64, 92].map((heightPct, idx) => (
                        <div key={idx} className="flex flex-col items-center gap-2">
                            <div
                                className="skeleton-shimmer w-full rounded-md"
                                style={{ height: `${heightPct}px` }}
                            />
                            <div className="skeleton-shimmer h-3 w-8 rounded" />
                        </div>
                    ))}
                </div>
                <span className="sr-only">{label}</span>
            </div>
        );
    }

    if (variant === 'list') {
        return (
            <div
                role="status"
                aria-busy="true"
                aria-label={label}
                className={`rounded-2xl border border-slate-200 bg-white p-5 ${className}`}
            >
                <div className="skeleton-shimmer mb-4 h-4 w-36 rounded-md" />
                <div className="space-y-4">
                    {Array.from({ length: rows }).map((_, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-3">
                            <div className="flex flex-1 items-center gap-3">
                                <div className="skeleton-shimmer h-10 w-10 shrink-0 rounded-xl" />
                                <div className="flex-1 space-y-2">
                                    <div className="skeleton-shimmer h-3.5 w-2/3 rounded-md" />
                                    <div className="skeleton-shimmer h-3 w-1/2 rounded-md" />
                                </div>
                            </div>
                            <div className="skeleton-shimmer h-4 w-20 shrink-0 rounded-md" />
                        </div>
                    ))}
                </div>
                <span className="sr-only">{label}</span>
            </div>
        );
    }

    if (variant === 'page') {
        return (
            <div
                role="status"
                aria-busy="true"
                aria-label={label}
                className={`space-y-5 ${className}`}
            >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="skeleton-shimmer h-3.5 w-28 rounded-md" />
                        <div className="skeleton-shimmer mt-3 h-7 w-36 rounded-lg" />
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="skeleton-shimmer h-3.5 w-24 rounded-md" />
                        <div className="skeleton-shimmer mt-3 h-7 w-32 rounded-lg" />
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="skeleton-shimmer h-3.5 w-32 rounded-md" />
                        <div className="skeleton-shimmer mt-3 h-7 w-40 rounded-lg" />
                    </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="skeleton-shimmer mb-4 h-4 w-44 rounded-md" />
                    <div className="space-y-3.5">
                        {Array.from({ length: rows }).map((_, idx) => (
                            <div key={idx} className="skeleton-shimmer h-12 w-full rounded-xl" />
                        ))}
                    </div>
                </div>
                <span className="sr-only">{label}</span>
            </div>
        );
    }

    return (
        <div
            role="status"
            aria-busy="true"
            aria-label={label}
            className={`rounded-2xl border border-slate-200 bg-white p-5 ${className}`}
        >
            <div className="skeleton-shimmer h-4 w-1/3 rounded-md" />
            <div className="mt-3 space-y-2.5">
                {Array.from({ length: rows }).map((_, idx) => (
                    <div
                        key={idx}
                        className="skeleton-shimmer h-3.5 rounded-md"
                        style={{ width: `${92 - idx * 12}%` }}
                    />
                ))}
            </div>
            <span className="sr-only">{label}</span>
        </div>
    );
}
