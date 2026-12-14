import { AnimatePresence, motion } from 'framer-motion';
import { WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function OfflineBanner() {
    const [isOffline, setIsOffline] = useState(
        typeof navigator !== 'undefined' ? !navigator.onLine : false,
    );

    useEffect(() => {
        const handleOffline = () => setIsOffline(true);
        const handleOnline = () => setIsOffline(false);

        window.addEventListener('offline', handleOffline);
        window.addEventListener('online', handleOnline);

        return () => {
            window.removeEventListener('offline', handleOffline);
            window.removeEventListener('online', handleOnline);
        };
    }, []);

    return (
        <AnimatePresence>
            {isOffline && (
                <motion.div
                    role="alert"
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.2 }}
                    className="sticky top-0 z-50 border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-amber-950"
                >
                    <div className="mx-auto flex max-w-5xl items-center justify-center gap-2 text-xs font-semibold sm:text-sm">
                        <WifiOff
                            className="h-4 w-4 shrink-0 text-amber-800"
                            aria-hidden="true"
                        />
                        <span>
                            Koneksi internet sedang terputus. Perubahan akan dapat disimpan kembali saat Anda online.
                        </span>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
