import FamilyAuthIllustration from '@/Components/FamilyAuthIllustration';
import { Link } from '@inertiajs/react';

export default function GuestLayout({ children }) {
    return (
        <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F3F2EC] text-[#133A34]">
            {/* Minimalist Top Brand Bar */}
            <header className="w-full">
                <div className="mx-auto flex max-w-md items-center justify-center px-4 py-4 sm:py-6">
                    <Link
                        href="/"
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-full px-3 py-1.5 transition-colors hover:bg-[#133A34]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                    >
                        <span
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#133A34] text-sm font-bold tracking-tight text-white"
                            aria-hidden="true"
                        >
                            FA
                        </span>
                        <span className="text-base font-bold tracking-tight text-[#133A34]">
                            Family Apps
                        </span>
                    </Link>
                </div>
            </header>

            {/* Centered Stacked Auth Card */}
            <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-start sm:justify-center sm:px-4 sm:pb-10">
                <div className="flex flex-1 flex-col bg-[#DCEEE8] sm:flex-none sm:overflow-hidden sm:rounded-[32px] sm:border sm:border-[#133A34]/10 sm:shadow-sm">
                    {/* Header Illustration Area (#DCEEE8 + soft organic wave #CBE4DC) */}
                    <div className="relative bg-[#DCEEE8] px-6 pt-5">
                        <div
                            className="pointer-events-none absolute inset-0 overflow-hidden"
                            aria-hidden="true"
                        >
                            <svg
                                viewBox="0 0 448 180"
                                preserveAspectRatio="none"
                                className="absolute inset-x-0 bottom-0 h-36 w-full"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <path
                                    d="M0 68C72 22 152 24 230 58C308 92 382 88 448 44V180H0V68Z"
                                    fill="#CBE4DC"
                                />
                            </svg>
                        </div>

                        {/* Illustration overlaps gently onto the white form card below */}
                        <div className="relative z-20 -mb-7 flex justify-center">
                            <FamilyAuthIllustration />
                        </div>
                    </div>

                    {/* White Form Card Area */}
                    <div className="relative z-10 flex-1 rounded-t-[32px] bg-white px-7 pb-9 pt-11 sm:flex-none sm:rounded-b-[32px]">
                        {children}
                    </div>
                </div>
            </main>
        </div>
    );
}
