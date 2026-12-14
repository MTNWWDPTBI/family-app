import QuickAddTransactionDrawer from '@/Components/QuickAddTransactionDrawer';
import { Link, usePage } from '@inertiajs/react';
import {
    ArrowLeftRight,
    BarChart3,
    CalendarClock,
    CheckCircle2,
    HeartPulse,
    Home,
    LogOut,
    PieChart,
    Plus,
    Target,
    User,
    Wallet,
    Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';

export default function AuthenticatedLayout({ header, children }) {
    const { auth, flash, quickAdd } = usePage().props;
    const user = auth.user;
    const family = auth.family;

    const [quickAddOpen, setQuickAddOpen] = useState(false);

    useEffect(() => {
        const handleOpenQuickAdd = () => setQuickAddOpen(true);
        window.addEventListener('open-quick-add', handleOpenQuickAdd);
        return () =>
            window.removeEventListener('open-quick-add', handleOpenQuickAdd);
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

    const isFinanceSubActive =
        route().current('wallets.*') ||
        route().current('transactions.*') ||
        route().current('summary.*');

    const isPlanningActive =
        route().current('recurring-expenses.*') ||
        route().current('budgets.*') ||
        route().current('saving-goals.*');

    // Mobile Bottom Navigation (<768px): 5 core hubs
    const mobileBottomNav = [
        {
            label: 'Dashboard',
            href: route('dashboard'),
            active: route().current('dashboard'),
            icon: Home,
        },
        {
            label: 'Transaksi',
            href: route('transactions.index'),
            active: isFinanceSubActive,
            icon: ArrowLeftRight,
        },
        {
            label: 'Anggaran',
            href: route('budgets.index'),
            active: isPlanningActive,
            icon: PieChart,
        },
        {
            label: 'Utilitas',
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
    ];

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            {/* Desktop Sidebar (>= 768px) */}
            <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-64 md:flex-col md:border-r md:border-slate-200 md:bg-white">
                <div className="border-b border-slate-200 px-5 py-5">
                    <Link
                        href={route('dashboard')}
                        className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <span className="text-base font-semibold tracking-tight text-slate-900">
                            Family App
                        </span>
                        {family && (
                            <span className="mt-0.5 block truncate text-xs text-slate-600">
                                {family.name}
                            </span>
                        )}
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
                                className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                    item.active
                                        ? 'bg-teal-50 font-semibold text-teal-900 ring-1 ring-inset ring-teal-200'
                                        : 'text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                <Icon
                                    className={`h-4 w-4 shrink-0 ${
                                        item.active
                                            ? 'text-teal-700'
                                            : 'text-slate-500'
                                    }`}
                                    aria-hidden="true"
                                />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}

                    <div className="pt-4">
                        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Anggaran & Target
                        </p>
                        {planningNavItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.label}
                                    href={item.href}
                                    aria-current={item.active ? 'page' : undefined}
                                    className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                        item.active
                                            ? 'bg-teal-50 font-semibold text-teal-900 ring-1 ring-inset ring-teal-200'
                                            : 'text-slate-700 hover:bg-slate-100'
                                    }`}
                                >
                                    <Icon
                                        className={`h-4 w-4 shrink-0 ${
                                            item.active
                                                ? 'text-teal-700'
                                                : 'text-slate-500'
                                        }`}
                                        aria-hidden="true"
                                    />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </div>

                    <div className="pt-4">
                        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Rumah Tangga
                        </p>
                        <Link
                            href={route('utilities.index')}
                            aria-current={
                                route().current('utilities.*') ? 'page' : undefined
                            }
                            className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                route().current('utilities.*')
                                    ? 'bg-teal-50 font-semibold text-teal-900 ring-1 ring-inset ring-teal-200'
                                    : 'text-slate-700 hover:bg-slate-100'
                            }`}
                        >
                            <Zap
                                className={`h-4 w-4 shrink-0 ${
                                    route().current('utilities.*')
                                        ? 'text-teal-700'
                                        : 'text-slate-500'
                                }`}
                                aria-hidden="true"
                            />
                            <span>Utilitas (Listrik & Air)</span>
                        </Link>
                        <Link
                            href={route('health.index')}
                            aria-current={
                                route().current('health.*') ? 'page' : undefined
                            }
                            className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                route().current('health.*')
                                    ? 'bg-teal-50 font-semibold text-teal-900 ring-1 ring-inset ring-teal-200'
                                    : 'text-slate-700 hover:bg-slate-100'
                            }`}
                        >
                            <HeartPulse
                                className={`h-4 w-4 shrink-0 ${
                                    route().current('health.*')
                                        ? 'text-teal-700'
                                        : 'text-slate-500'
                                }`}
                                aria-hidden="true"
                            />
                            <span>Kesehatan & Berat</span>
                        </Link>
                    </div>

                    <div className="pt-4">
                        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Akun
                        </p>
                        <Link
                            href={route('profile.edit')}
                            aria-current={
                                route().current('profile.*') ? 'page' : undefined
                            }
                            className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                route().current('profile.*')
                                    ? 'bg-teal-50 font-semibold text-teal-900 ring-1 ring-inset ring-teal-200'
                                    : 'text-slate-700 hover:bg-slate-100'
                            }`}
                        >
                            <User
                                className={`h-4 w-4 shrink-0 ${
                                    route().current('profile.*')
                                        ? 'text-teal-700'
                                        : 'text-slate-500'
                                }`}
                                aria-hidden="true"
                            />
                            <span>Profil & Keluarga</span>
                        </Link>
                    </div>
                </nav>

                <div className="border-t border-slate-200 p-4">
                    <div className="mb-3 px-1">
                        <p className="truncate text-sm font-medium text-slate-900">
                            {user.name}
                        </p>
                        <p className="truncate text-xs text-slate-600">
                            {user.email}
                        </p>
                    </div>
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="flex min-h-[44px] w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        <span>Keluar</span>
                    </Link>
                </div>
            </aside>

            {/* Mobile Top Header (< 768px) */}
            <header className="sticky top-0 z-20 border-b border-slate-200 bg-white md:hidden">
                <div className="flex h-14 items-center justify-between px-4">
                    <Link href={route('dashboard')} className="min-w-0">
                        <span className="block truncate text-base font-semibold text-slate-900">
                            {family ? family.name : 'Family App'}
                        </span>
                    </Link>
                    <Link
                        href={route('profile.edit')}
                        aria-label="Profil dan Keluarga"
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                            route().current('profile.*')
                                ? 'bg-teal-50 text-teal-900'
                                : 'text-slate-700 hover:bg-slate-100'
                        }`}
                    >
                        <User className="h-4 w-4" aria-hidden="true" />
                        <span>Profil</span>
                    </Link>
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
                    {flash?.status && (
                        <div
                            role="status"
                            className="mb-5 flex items-center gap-2.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
                        >
                            <CheckCircle2
                                className="h-4 w-4 shrink-0 text-teal-700"
                                aria-hidden="true"
                            />
                            <span>{flash.status}</span>
                        </div>
                    )}

                    {children}
                </main>
            </div>

            {/* Global Floating Quick-Add Button */}
            {quickAdd && (
                <button
                    type="button"
                    onClick={() => setQuickAddOpen(true)}
                    aria-label="Catat transaksi baru"
                    className="fixed bottom-20 right-4 z-30 inline-flex min-h-[52px] items-center gap-2 rounded-full bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-teal-800 active:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 md:bottom-8 md:right-8"
                >
                    <Plus className="h-5 w-5" aria-hidden="true" />
                    <span>Catat</span>
                </button>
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
                                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-700 ${
                                    item.active
                                        ? 'font-semibold text-teal-800'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <Icon
                                    className={`h-5 w-5 ${
                                        item.active
                                            ? 'text-teal-700'
                                            : 'text-slate-500'
                                    }`}
                                    aria-hidden="true"
                                />
                                <span>{item.label}</span>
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
