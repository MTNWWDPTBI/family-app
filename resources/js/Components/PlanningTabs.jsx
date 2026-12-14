import { Link } from '@inertiajs/react';

export default function PlanningTabs() {
    const tabs = [
        {
            label: 'Tagihan Rutin',
            href: route('recurring-expenses.index'),
            active: route().current('recurring-expenses.*'),
        },
        {
            label: 'Anggaran',
            href: route('budgets.index'),
            active: route().current('budgets.*'),
        },
        {
            label: 'Target Nabung',
            href: route('saving-goals.index'),
            active: route().current('saving-goals.*'),
        },
    ];

    return (
        <nav
            aria-label="Navigasi perencanaan keuangan"
            className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 md:hidden"
        >
            {tabs.map((tab) => (
                <Link
                    key={tab.label}
                    href={tab.href}
                    aria-current={tab.active ? 'page' : undefined}
                    className={`flex min-h-[44px] items-center justify-center rounded-lg px-2 py-2 text-center text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                        tab.active
                            ? 'bg-teal-700 text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                    }`}
                >
                    {tab.label}
                </Link>
            ))}
        </nav>
    );
}
