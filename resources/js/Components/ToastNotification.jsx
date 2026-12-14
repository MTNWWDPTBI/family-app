import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useEffect } from 'react';

export default function ToastNotification({
    message,
    type = 'success',
    onClose,
    duration = 3800,
}) {
    useEffect(() => {
        if (!message) return;

        const timer = window.setTimeout(() => {
            onClose?.();
        }, duration);

        return () => window.clearTimeout(timer);
    }, [message, duration, onClose]);

    const isError = type === 'error';

    return (
        <div
            aria-live={isError ? 'assertive' : 'polite'}
            className="pointer-events-none fixed inset-x-4 top-4 z-[60] flex justify-center md:inset-x-auto md:right-6 md:top-6 md:justify-end"
        >
            <AnimatePresence>
                {message && (
                    <motion.div
                        key={message}
                        role={isError ? 'alert' : 'status'}
                        initial={{ opacity: 0, y: -16, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -12, scale: 0.96 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ${
                            isError
                                ? 'border-rose-200 bg-rose-50 text-rose-900'
                                : 'border-emerald-200 bg-white text-slate-900'
                        }`}
                    >
                        {isError ? (
                            <AlertCircle
                                className="mt-0.5 h-5 w-5 shrink-0 text-rose-700"
                                aria-hidden="true"
                            />
                        ) : (
                            <CheckCircle2
                                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                                aria-hidden="true"
                            />
                        )}

                        <p className="flex-1 text-sm font-medium leading-snug">
                            {message}
                        </p>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Tutup notifikasi"
                            className="-mr-1 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
