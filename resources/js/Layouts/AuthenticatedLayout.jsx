import OfflineBanner from '@/Components/OfflineBanner';
import QuickAddTransactionDrawer from '@/Components/QuickAddTransactionDrawer';
import SkeletonLoader from '@/Components/SkeletonLoader';
import ToastNotification from '@/Components/ToastNotification';
import { Link, router, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import {
    ArrowLeftRight,
    BarChart3,
    CalendarClock,
    HeartPulse,
    Home,
    LogOut,
    PieChart,
    Plus,
    Settings,
    Target,
    Wallet,
    Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';

export default function AuthenticatedLayout({ header, children }) {
    const { auth, flash, quickAdd } = usePage().props;
    const user = auth.user;
    const family = auth.family;

    const [quickAddOpen, setQuickAddOpen] = useState(false);
    const [toast, setToast] = useState({ message: '', type: 'success' });
    const [isNavigating, setIsNavigating] = useState(false);

    useEffect(() => {
        if (flash?.error) {
            setToast({ message: flash.error, type: 'error' });
        } else if (flash?.status) {
            setToast({ message: flash.status, type: 'success' });
        }
    }, [flash?.status, flash?.error]);

    useEffect(() => {
        const handleOpenQuickAdd = () => setQuickAddOpen(true);
        window.addEventListener('open-quick-add', handleOpenQuickAdd);
        return () =>
            window.removeEventListener('open-quick-add', handleOpenQuickAdd);
    }, []);

    useEffect(() => {
        let timerId = null;

        const removeStart = router.on('start', (event) => {
            if (event.detail.visit.method !== 'get') return;
            timerId = window.setTimeout(() => setIsNavigating(true), 180);
        });

        const removeFinish = router.on('finish', () => {
            if (timerId) {
                window.clearTimeout(timerId);
                timerId = null;
            }
            setIsNavigating(false);
        });

        return () => {
            if (timerId) window.clearTimeout(timerId);
            removeStart();
            removeFinish();
        };
    }, []);

    const financeNavItems = [
        {
            label: 'Dashboard',
            href: route('dashboard'),
            active: route().current('dashboard'),
            icon: Home,
        },
        {
            label: 'Dompet',
            href: route('wallets.index'),
            active: route().current('wallets.*'),
            icon: Wallet,
        },
        {
            label: 'Transaksi',
            href: route('transactions.index'),
            active: route().current('transactions.*'),
            icon: ArrowLeftRight,
        },
        {
            label: 'Rekap Keuangan',
            href: route('summary.index'),
            active: route().current('summary.*'),
            icon: BarChart3,
        },
    ];

    const planningNavItems = [
        {
            label: 'Tagihan Rutin',
            href: route('recurring-expenses.index'),
            active: route().current('recurring-expenses.*'),
            icon: CalendarClock,
        },
        {
            label: 'Anggaran Bulanan',
            href: route('budgets.index'),
            active: route().current('budgets.*'),
            icon: PieChart,
        },
        {
            label: 'Target Nabung',
            href: route('saving-goals.index'),
            active: route().current('saving-goals.*'),
            icon: Target,
        },
    ];

    const isAnyFinanceActive =
        route().current('wallets.*') ||
        route().current('transactions.*') ||
        route().current('summary.*') ||
        route().current('recurring-expenses.*') ||
        route().current('budgets.*') ||
        route().current('saving-goals.*');

    // Mobile Bottom Navigation (< 768px): Dashboard, Keuangan, Listrik & Air, Kesehatan, Pengaturan Keluarga
    const mobileBottomNav = [
        {
            label: 'Dashboard',
            href: route('dashboard'),
            active: route().current('dashboard'),
            icon: Home,
        },
        {
            label: 'Keuangan',
            href: route('transactions.index'),
            active: isAnyFinanceActive,
            icon: Wallet,
        },
        {
            label: 'Listrik & Air',
            href: route('utilities.index'),
            active: route().current('utilities.*'),
            icon: Zap,
        },
        {
            label: 'Kesehatan',
            href: route('health.index'),
            active: route().current('health.*'),
            icon: HeartPulse,
        },
        {
            label: 'Keluarga',
            href: route('family.settings'),
            active:
                route().current('family.settings') ||
                route().current('profile.*'),
            icon: Settings,
        },
    ];

    const userInitials = (user?.name || 'FA')
        .split(' ')
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('');

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <OfflineBanner />
            <ToastNotification
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ message: '', type: 'success' })}
            />

            {/* Desktop Sidebar (>= 768px) */}
            <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-64 md:flex-col md:border-r md:border-slate-200 md:bg-white">
                <div className="border-b border-slate-200 px-5 py-5">
                    <Link
                        href={route('dashboard')}
                        className="flex items-center gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <span
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-sm font-bold text-white"
                            aria-hidden="true"
                        >
                            FA
                        </span>
                        <span className="min-w-0">
                            <span className="block truncate text-base font-bold tracking-tight text-slate-900">
                                Family Apps
                            </span>
                            {family && (
                                <span className="block truncate text-xs font-medium text-teal-800">
                                    {family.name}
                                </span>
                            )}
                        </span>
                    </Link>
                </div>

                <nav
                    aria-label="Navigasi utama"
                    className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
                >
                    <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Keuangan
                    </p>
                    {financeNavItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.label}
                                href={item.href}
                                aria-current={item.active ? 'page' : undefined}
                                className={`relative flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                    item.active
                                        ? 'font-semibold text-teal-900'
                                        : 'text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                {item.active && (
                                    <motion.span
                                        layoutId="sidebar-active-indicator"
                                        transition={{
                                            type: 'spring',
                                            stiffness: 380,
                                            damping: 32,
                                        }}
                                        className="absolute inset-0 rounded-xl bg-teal-50 ring-1 ring-inset ring-teal-200"
                                        aria-hidden="true"
                                    />
                                )}
                                <Icon
                                    className={`relative z-10 h-4 w-4 shrink-0 ${
                                        item.active
                                            ? 'text-teal-700'
                                            : 'text-slate-500'
                                    }`}
                                    aria-hidden="true"
                                />
                                <span className="relative z-10">{item.label}</span>
                            </Link>
                        );
                    })}

                    <div className="pt-4">
                        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Perencanaan
                        </p>
                        {planningNavItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.label}
                                    href={item.href}
                                    aria-current={item.active ? 'page' : undefined}
                                    className={`relative flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                        item.active
                                            ? 'font-semibold text-teal-900'
                                            : 'text-slate-700 hover:bg-slate-100'
                                    }`}
                                >
                                    {item.active && (
                                        <motion.span
                                            layoutId="sidebar-active-indicator"
                                            transition={{
                                                type: 'spring',
                                                stiffness: 380,
                                                damping: 32,
                                            }}
                                            className="absolute inset-0 rounded-xl bg-teal-50 ring-1 ring-inset ring-teal-200"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <Icon
                                        className={`relative z-10 h-4 w-4 shrink-0 ${
                                            item.active
                                                ? 'text-teal-700'
                                                : 'text-slate-500'
                                        }`}
                                        aria-hidden="true"
                                    />
                                    <span className="relative z-10">{item.label}</span>
                                </Link>
                            );
                        })}
                    </div>

                    <div className="pt-4">
                        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Rumah Tangga
                        </p>
                        {[
                            {
                                label: 'Listrik & Air',
                                href: route('utilities.index'),
                                active: route().current('utilities.*'),
                                icon: Zap,
                            },
                            {
                                label: 'Kesehatan',
                                href: route('health.index'),
                                active: route().current('health.*'),
                                icon: HeartPulse,
                            },
                        ].map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.label}
                                    href={item.href}
                                    aria-current={item.active ? 'page' : undefined}
                                    className={`relative flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                        item.active
                                            ? 'font-semibold text-teal-900'
                                            : 'text-slate-700 hover:bg-slate-100'
                                    }`}
                                >
                                    {item.active && (
                                        <motion.span
                                            layoutId="sidebar-active-indicator"
                                            transition={{
                                                type: 'spring',
                                                stiffness: 380,
                                                damping: 32,
                                            }}
                                            className="absolute inset-0 rounded-xl bg-teal-50 ring-1 ring-inset ring-teal-200"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <Icon
                                        className={`relative z-10 h-4 w-4 shrink-0 ${
                                            item.active
                                                ? 'text-teal-700'
                                                : 'text-slate-500'
                                        }`}
                                        aria-hidden="true"
                                    />
                                    <span className="relative z-10">{item.label}</span>
                                </Link>
                            );
                        })}
                    </div>

                    <div className="pt-4">
                        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Pengaturan
                        </p>
                        <Link
                            href={route('family.settings')}
                            aria-current={
                                route().current('family.settings') ||
                                route().current('profile.*')
                                    ? 'page'
                                    : undefined
                            }
                            className={`relative flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                route().current('family.settings') ||
                                route().current('profile.*')
                                    ? 'font-semibold text-teal-900'
                                    : 'text-slate-700 hover:bg-slate-100'
                            }`}
                        >
                            {(route().current('family.settings') ||
                                route().current('profile.*')) && (
                                <motion.span
                                    layoutId="sidebar-active-indicator"
                                    transition={{
                                        type: 'spring',
                                        stiffness: 380,
                                        damping: 32,
                                    }}
                                    className="absolute inset-0 rounded-xl bg-teal-50 ring-1 ring-inset ring-teal-200"
                                    aria-hidden="true"
                                />
                            )}
                            <Settings
                                className={`relative z-10 h-4 w-4 shrink-0 ${
                                    route().current('family.settings') ||
                                    route().current('profile.*')
                                        ? 'text-teal-700'
                                        : 'text-slate-500'
                                }`}
                                aria-hidden="true"
                            />
                            <span className="relative z-10">
                                Pengaturan Keluarga
                            </span>
                        </Link>
                    </div>
                </nav>

                <div className="border-t border-slate-200 p-4">
                    <div className="mb-3 flex items-center gap-3 px-1">
                        <span
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700"
                            aria-hidden="true"
                        >
                            {userInitials}
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                                {user.name}
                            </p>
                            <p className="truncate text-xs text-slate-600">
                                {user.email}
                            </p>
                        </div>
                    </div>
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        <span>Keluar</span>
                    </Link>
                </div>
            </aside>

            {/* Mobile Top Header (< 768px) */}
            <header className="sticky top-0 z-20 border-b border-slate-200 bg-white md:hidden">
                <div className="flex h-14 items-center justify-between px-4">
                    <Link
                        href={route('dashboard')}
                        className="flex min-w-0 items-center gap-2.5"
                    >
                        <span
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-xs font-bold text-white"
                            aria-hidden="true"
                        >
                            FA
                        </span>
                        <div className="min-w-0">
                            <span className="block truncate text-sm font-bold leading-tight text-slate-900">
                                Family Apps
                            </span>
                            {family && (
                                <span className="block truncate text-[11px] font-medium text-teal-800">
                                    {family.name}
                                </span>
                            )}
                        </div>
                    </Link>

                    <span className="truncate text-xs font-medium text-slate-600">
                        {user.name}
                    </span>
                </div>
            </header>

            {/* Main Content */}
            <div className="md:pl-64">
                {header && (
                    <div className="border-b border-slate-200 bg-white">
                        <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6 lg:px-8">
                            {header}
                        </div>
                    </div>
                )}

                <main className="mx-auto max-w-5xl px-4 py-5 pb-28 sm:px-6 md:pb-12 lg:px-8 lg:py-8">
                    {isNavigating ? (
                        <SkeletonLoader
                            variant="page"
                            rows={4}
                            label="Memuat halaman..."
                        />
                    ) : (
                        children
                    )}
                </main>
            </div>

            {/* Global Floating Action Button (FAB) `+` */}
            {quickAdd && (
                <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setQuickAddOpen(true)}
                    aria-label="Buka menu aksi cepat"
                    className="fixed bottom-20 right-4 z-30 inline-flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-white shadow-lg transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 md:bottom-8 md:right-8 md:h-auto md:w-auto md:gap-2 md:px-5 md:py-3.5"
                >
                    <Plus className="h-6 w-6 md:h-5 md:w-5" aria-hidden="true" />
                    <span className="hidden text-sm font-semibold md:inline">
                        Catat Cepat
                    </span>
                </motion.button>
            )}

            {/* Mobile Bottom Navigation (< 768px) */}
            <nav
                aria-label="Navigasi bawah"
                className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
            >
                <div className="grid grid-cols-5">
                    {mobileBottomNav.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.label}
                                href={item.href}
                                aria-current={item.active ? 'page' : undefined}
                                className={`relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-700 ${
                                    item.active
                                        ? 'font-semibold text-teal-800'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                {item.active && (
                                    <span
                                        className="absolute top-0 h-0.5 w-8 rounded-full bg-teal-700"
                                        aria-hidden="true"
                                    />
                                )}
                                <Icon
                                    className={`h-5 w-5 ${
                                        item.active
                                            ? 'text-teal-700'
                                            : 'text-slate-500'
                                    }`}
                                    aria-hidden="true"
                                />
                                <span className="truncate">{item.label}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>

            {quickAdd && (
                <QuickAddTransactionDrawer
                    isOpen={quickAddOpen}
                    onClose={() => setQuickAddOpen(false)}
                />
            )}
        </div>
    );
}
