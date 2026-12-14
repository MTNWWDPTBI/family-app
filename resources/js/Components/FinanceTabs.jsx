import { Link } from '@inertiajs/react';

const FINANCE_SUB_TABS = [
    {
        label: 'Dompet',
        routeName: 'wallets.index',
        pattern: 'wallets.*',
    },
    {
        label: 'Transaksi',
        routeName: 'transactions.index',
        pattern: 'transactions.*',
    },
    {
        label: 'Rekap',
        routeName: 'summary.index',
        pattern: 'summary.*',
    },
    {
        label: 'Tagihan',
        routeName: 'recurring-expenses.index',
        pattern: 'recurring-expenses.*',
    },
    {
        label: 'Anggaran',
        routeName: 'budgets.index',
        pattern: 'budgets.*',
    },
    {
        label: 'Target',
        routeName: 'saving-goals.index',
        pattern: 'saving-goals.*',
    },
];

export default function FinanceTabs() {
    return (
        <nav
            aria-label="Navigasi modul keuangan"
            className="flex gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5 md:hidden"
        >
            {FINANCE_SUB_TABS.map((tab) => {
                const active = route().current(tab.pattern);
                return (
                    <Link
                        key={tab.label}
                        href={route(tab.routeName)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-[40px] shrink-0 items-center justify-center rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                            active
                                ? 'bg-teal-700 text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                        }`}
                    >
                        {tab.label}
                    </Link>
                );
            })}
        </nav>
    );
}
