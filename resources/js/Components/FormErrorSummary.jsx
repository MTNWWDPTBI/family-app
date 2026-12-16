import { AlertCircle } from 'lucide-react';

export default function FormErrorSummary({ errors = {}, className = '' }) {
    const entries = Object.values(errors || {}).filter(Boolean);

    if (entries.length === 0) {
        return null;
    }

    return (
        <div
            role="alert"
            aria-live="assertive"
            className={`rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-900 ${className}`}
        >
            <div className="flex items-start gap-2.5">
                <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-700"
                    aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                        Periksa kembali data yang diisi:
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs font-medium text-rose-800">
                        {entries.map((msg, idx) => (
                            <li key={`${idx}-${msg}`}>{msg}</li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
