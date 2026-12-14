import { Link } from '@inertiajs/react';
import { Check, Copy, Users } from 'lucide-react';
import { useState } from 'react';

export default function FamilyInviteCard({ family, className = '' }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        if (!family?.invite_code) return;

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(family.invite_code);
            } else {
                const input = document.createElement('input');
                input.value = family.invite_code;
                document.body.appendChild(input);
                input.select();
                document.execCommand('copy');
                document.body.removeChild(input);
            }
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    if (!family) {
        return (
            <section className={className}>
                <header>
                    <h2 className="text-lg font-medium text-slate-900">
                        Keluarga & Kode Undangan
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                        Akun Anda belum terhubung ke keluarga mana pun.
                    </p>
                </header>

                <div className="mt-4">
                    <Link
                        href={route('family.setup')}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                        Atur Keluarga Sekarang
                    </Link>
                </div>
            </section>
        );
    }

    return (
        <section className={className}>
            <header>
                <h2 className="text-lg font-medium text-slate-900">
                    Keluarga & Kode Undangan
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                    Bagikan kode undangan ini agar pasangan Anda dapat bergabung ke ruang keluarga yang sama.
                </p>
            </header>

            <div className="mt-5 space-y-4">
                <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
                        Nama Keluarga
                    </p>
                    <p className="mt-1 text-base font-semibold text-slate-900">
                        {family.name}
                    </p>
                </div>

                <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
                        Kode Undangan
                    </p>
                    <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 font-mono text-lg font-semibold tracking-[0.2em] text-slate-900 select-all sm:justify-start">
                            {family.invite_code}
                        </div>

                        <button
                            type="button"
                            onClick={handleCopy}
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 active:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                        >
                            {copied ? (
                                <>
                                    <Check
                                        className="h-4 w-4 text-teal-700"
                                        aria-hidden="true"
                                    />
                                    <span>Kode Tersalin</span>
                                </>
                            ) : (
                                <>
                                    <Copy
                                        className="h-4 w-4 text-slate-600"
                                        aria-hidden="true"
                                    />
                                    <span>Salin Kode</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {family.members && family.members.length > 0 && (
                    <div className="pt-2">
                        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-600">
                            <Users className="h-4 w-4" aria-hidden="true" />
                            <span>Akun Tergabung ({family.members.length})</span>
                        </div>
                        <ul className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50">
                            {family.members.map((member) => (
                                <li
                                    key={member.id}
                                    className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                                >
                                    <span className="font-medium text-slate-900">
                                        {member.name}
                                    </span>
                                    <span className="text-xs font-medium text-slate-600">
                                        {member.role === 'admin' ? 'Admin' : 'Anggota'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </section>
    );
}
