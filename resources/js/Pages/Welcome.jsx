import { Head, Link, usePage } from '@inertiajs/react';
import {
    HeartPulse,
    Menu,
    PiggyBank,
    Wallet,
    X,
    Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

function HeroEditorialIllustration() {
    return (
        <svg
            viewBox="0 0 480 420"
            width="480"
            height="420"
            role="img"
            aria-label="Ilustrasi keluarga mencatat keuangan dan kebutuhan rumah tangga melalui ponsel"
            className="h-auto w-full max-w-[440px]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Background architectural arch & window */}
            <rect
                x="42"
                y="34"
                width="396"
                height="310"
                rx="28"
                fill="#FFFFFF"
                stroke="#133A34"
                strokeWidth="2.5"
            />
            <path
                d="M78 148C78 102 115 66 160 66C205 66 242 102 242 148V246H78V148Z"
                fill="#F3F2EC"
                stroke="#133A34"
                strokeWidth="2.5"
            />
            <line
                x1="160"
                y1="66"
                x2="160"
                y2="246"
                stroke="#133A34"
                strokeWidth="2"
            />
            <line
                x1="78"
                y1="158"
                x2="242"
                y2="158"
                stroke="#133A34"
                strokeWidth="2"
            />
            {/* Potted indoor leaf */}
            <path
                d="M112 246V210C112 196 101 186 89 186C89 200 99 212 112 212"
                fill="#E4F5BE"
                stroke="#133A34"
                strokeWidth="2.2"
                strokeLinejoin="round"
            />
            <path
                d="M112 246V196C112 182 124 172 138 172C138 187 126 198 112 198"
                fill="#E4F5BE"
                stroke="#133A34"
                strokeWidth="2.2"
                strokeLinejoin="round"
            />
            <rect
                x="96"
                y="246"
                width="32"
                height="26"
                rx="4"
                fill="#EADCF8"
                stroke="#133A34"
                strokeWidth="2.2"
            />

            {/* Right-side floating smartphone displaying Family Apps summary */}
            <rect
                x="266"
                y="62"
                width="144"
                height="252"
                rx="22"
                fill="#133A34"
            />
            <rect
                x="275"
                y="72"
                width="126"
                height="232"
                rx="15"
                fill="#F3F2EC"
            />
            {/* Phone notch */}
            <rect
                x="316"
                y="80"
                width="44"
                height="6"
                rx="3"
                fill="#133A34"
            />
            {/* Phone wallet card */}
            <rect
                x="286"
                y="98"
                width="104"
                height="58"
                rx="11"
                fill="#E4F5BE"
                stroke="#133A34"
                strokeWidth="2"
            />
            <rect
                x="296"
                y="110"
                width="44"
                height="6"
                rx="3"
                fill="#133A34"
                opacity="0.65"
            />
            <rect
                x="296"
                y="126"
                width="74"
                height="12"
                rx="4"
                fill="#133A34"
            />
            {/* Phone transaction rows */}
            <rect
                x="286"
                y="168"
                width="104"
                height="32"
                rx="9"
                fill="#FFFFFF"
                stroke="#133A34"
                strokeWidth="1.8"
            />
            <circle cx="301" cy="184" r="7" fill="#DCEEF8" stroke="#133A34" strokeWidth="1.6" />
            <rect x="315" y="178" width="42" height="5" rx="2.5" fill="#133A34" />
            <rect x="315" y="187" width="28" height="4" rx="2" fill="#475569" />

            <rect
                x="286"
                y="208"
                width="104"
                height="32"
                rx="9"
                fill="#FFFFFF"
                stroke="#133A34"
                strokeWidth="1.8"
            />
            <circle cx="301" cy="224" r="7" fill="#EADCF8" stroke="#133A34" strokeWidth="1.6" />
            <rect x="315" y="218" width="48" height="5" rx="2.5" fill="#133A34" />
            <rect x="315" y="227" width="32" height="4" rx="2" fill="#475569" />

            {/* Quick action + button inside phone */}
            <circle cx="372" cy="276" r="14" fill="#133A34" />
            <path
                d="M372 270V282M366 276H378"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
            />

            {/* Family couple figure (minimalist flat-editorial) on left foreground */}
            {/* Person 1 */}
            <circle
                cx="166"
                cy="214"
                r="22"
                fill="#F3F2EC"
                stroke="#133A34"
                strokeWidth="2.5"
            />
            <path
                d="M148 208C152 194 176 190 186 204C181 200 162 200 148 208Z"
                fill="#133A34"
            />
            <path
                d="M126 306C126 272 142 252 166 252C190 252 206 272 206 306V344H126V306Z"
                fill="#133A34"
                stroke="#133A34"
                strokeWidth="2.5"
                strokeLinejoin="round"
            />
            {/* Arm holding receipt card */}
            <path
                d="M188 274L224 284L218 302L180 296"
                fill="#F3F2EC"
                stroke="#133A34"
                strokeWidth="2.5"
                strokeLinejoin="round"
            />

            {/* Person 2 (partner slightly behind right) */}
            <circle
                cx="224"
                cy="226"
                r="19"
                fill="#F3F2EC"
                stroke="#133A34"
                strokeWidth="2.5"
            />
            <path
                d="M207 220C211 208 232 204 242 218C236 213 218 214 207 220Z"
                fill="#133A34"
            />
            <path
                d="M196 304C196 276 208 260 226 260C244 260 256 276 256 304V344H196V304Z"
                fill="#EADCF8"
                stroke="#133A34"
                strokeWidth="2.5"
                strokeLinejoin="round"
            />

            {/* Floating editorial receipt / check card */}
            <rect
                x="56"
                y="294"
                width="136"
                height="72"
                rx="16"
                fill="#FFFFFF"
                stroke="#133A34"
                strokeWidth="2.5"
            />
            <circle cx="84" cy="330" r="14" fill="#E4F5BE" stroke="#133A34" strokeWidth="2" />
            <path
                d="M78 330L82.5 334.5L90.5 326"
                stroke="#133A34"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <rect x="108" y="318" width="66" height="8" rx="4" fill="#133A34" />
            <rect x="108" y="334" width="48" height="6" rx="3" fill="#475569" opacity="0.7" />

            {/* Ground table line */}
            <line
                x1="28"
                y1="344"
                x2="452"
                y2="344"
                stroke="#133A34"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
        </svg>
    );
}

function UtilitiesEditorialIllustration() {
    return (
        <svg
            viewBox="0 0 460 440"
            width="460"
            height="440"
            role="img"
            aria-label="Ilustrasi pencatatan meteran listrik, air, grafik pengeluaran bulanan, dan catatan kesehatan keluarga"
            className="h-auto w-full max-w-[420px]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Main board */}
            <rect
                x="38"
                y="34"
                width="384"
                height="244"
                rx="24"
                fill="#FFFFFF"
                stroke="#133A34"
                strokeWidth="2.5"
            />
            {/* Top header bar */}
            <line
                x1="38"
                y1="82"
                x2="422"
                y2="82"
                stroke="#133A34"
                strokeWidth="2"
            />
            <rect x="64" y="54" width="110" height="10" rx="5" fill="#133A34" />
            <rect
                x="312"
                y="49"
                width="84"
                height="20"
                rx="10"
                fill="#DCEEF8"
                stroke="#133A34"
                strokeWidth="1.8"
            />

            {/* Bar chart columns (6-month household utility & expense trend) */}
            <line
                x1="68"
                y1="238"
                x2="256"
                y2="238"
                stroke="#133A34"
                strokeWidth="2"
                strokeLinecap="round"
            />
            <rect x="78" y="182" width="22" height="56" rx="6" fill="#DCEEF8" stroke="#133A34" strokeWidth="2" />
            <rect x="114" y="154" width="22" height="84" rx="6" fill="#DCEEF8" stroke="#133A34" strokeWidth="2" />
            <rect x="150" y="168" width="22" height="70" rx="6" fill="#EADCF8" stroke="#133A34" strokeWidth="2" />
            <rect x="186" y="128" width="22" height="110" rx="6" fill="#133A34" />
            <rect x="222" y="144" width="22" height="94" rx="6" fill="#E4F5BE" stroke="#133A34" strokeWidth="2" />

            {/* Meter dial box on right of board */}
            <rect
                x="280"
                y="108"
                width="116"
                height="130"
                rx="16"
                fill="#F3F2EC"
                stroke="#133A34"
                strokeWidth="2.2"
            />
            {/* Meter digital display */}
            <rect
                x="294"
                y="124"
                width="88"
                height="34"
                rx="8"
                fill="#133A34"
            />
            <rect x="304" y="137" width="14" height="8" rx="2" fill="#E4F5BE" />
            <rect x="323" y="137" width="14" height="8" rx="2" fill="#E4F5BE" />
            <rect x="342" y="137" width="14" height="8" rx="2" fill="#E4F5BE" />
            <rect x="361" y="137" width="10" height="8" rx="2" fill="#DCEEF8" />
            {/* Meter gauge arc */}
            <path
                d="M306 212C306 194 320 180 338 180C356 180 370 194 370 212"
                stroke="#133A34"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <path
                d="M338 212L354 194"
                stroke="#133A34"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <circle cx="338" cy="212" r="5" fill="#133A34" />

            {/* Lower-left card: Water / Electricity unit summary */}
            <rect
                x="38"
                y="302"
                width="184"
                height="98"
                rx="20"
                fill="#DCEEF8"
                stroke="#133A34"
                strokeWidth="2.5"
            />
            <circle cx="72" cy="336" r="14" fill="#FFFFFF" stroke="#133A34" strokeWidth="2" />
            <path
                d="M72 328L66 337H72L71 344L78 335H72L72 328Z"
                fill="#133A34"
            />
            <rect x="98" y="326" width="96" height="8" rx="4" fill="#133A34" />
            <rect x="98" y="342" width="66" height="6" rx="3" fill="#133A34" opacity="0.55" />
            <rect x="58" y="368" width="142" height="12" rx="6" fill="#FFFFFF" stroke="#133A34" strokeWidth="1.8" />
            <rect x="61" y="371" width="88" height="6" rx="3" fill="#133A34" />

            {/* Lower-right card: Family Health & Growth pulse */}
            <rect
                x="238"
                y="302"
                width="184"
                height="98"
                rx="20"
                fill="#EADCF8"
                stroke="#133A34"
                strokeWidth="2.5"
            />
            <path
                d="M262 356H282L292 332L306 372L318 346L328 356H396"
                stroke="#133A34"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <rect x="262" y="320" width="78" height="8" rx="4" fill="#133A34" />
            <circle cx="386" cy="324" r="9" fill="#FFFFFF" stroke="#133A34" strokeWidth="2" />
        </svg>
    );
}

function FooterEditorialIllustration() {
    return (
        <svg
            viewBox="0 0 360 110"
            width="360"
            height="110"
            aria-hidden="true"
            className="h-auto w-full max-w-[340px]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Minimalist home roofline and garden silhouette flush with footer bottom */}
            <path
                d="M44 108V54L126 16L208 54V108"
                fill="#FFFFFF"
                stroke="#133A34"
                strokeWidth="2.4"
                strokeLinejoin="round"
            />
            <path
                d="M28 60L126 14L224 60"
                stroke="#133A34"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            {/* Warm door & windows */}
            <rect
                x="108"
                y="62"
                width="36"
                height="46"
                rx="18"
                fill="#E4F5BE"
                stroke="#133A34"
                strokeWidth="2.2"
            />
            <rect
                x="64"
                y="64"
                width="26"
                height="24"
                rx="6"
                fill="#DCEEF8"
                stroke="#133A34"
                strokeWidth="2"
            />
            <rect
                x="162"
                y="64"
                width="26"
                height="24"
                rx="6"
                fill="#EADCF8"
                stroke="#133A34"
                strokeWidth="2"
            />
            {/* Right companion house/arch + plant */}
            <path
                d="M236 108V66C236 52 248 42 264 42C280 42 292 52 292 66V108"
                fill="#DCEEF8"
                stroke="#133A34"
                strokeWidth="2.2"
            />
            <path
                d="M316 108V76C316 64 306 56 296 56C296 68 304 78 316 78"
                fill="#E4F5BE"
                stroke="#133A34"
                strokeWidth="2"
                strokeLinejoin="round"
            />
            <path
                d="M316 108V68C316 56 326 48 338 48C338 60 328 70 316 70"
                fill="#E4F5BE"
                stroke="#133A34"
                strokeWidth="2"
                strokeLinejoin="round"
            />
            <line
                x1="12"
                y1="108"
                x2="348"
                y2="108"
                stroke="#133A34"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
        </svg>
    );
}

const CORE_MODULES = [
    {
        title: 'Dompet & Arus Kas',
        icon: Wallet,
    },
    {
        title: 'Anggaran & Tabungan',
        icon: PiggyBank,
    },
    {
        title: 'Meteran Listrik & Air',
        icon: Zap,
    },
    {
        title: 'Kesehatan Keluarga',
        icon: HeartPulse,
    },
];

const FEATURE_HIGHLIGHTS = [
    {
        title: 'Keuangan & Dompet Bersama',
        description:
            'Kelola dompet pribadi maupun keluarga, pantau batas anggaran bulanan, dan catat tagihan rutin dalam satu klik.',
    },
    {
        title: 'Kalkulator Listrik & Air Otomatis',
        description:
            'Hitung selisih pemakaian kWh dan m³ beserta estimasi biayanya secara langsung saat mencatat angka meteran.',
    },
    {
        title: 'Rekam Kesehatan & Tumbuh Kembang',
        description:
            'Pantau berat badan, tinggi anak, indikator BMI otomatis, serta riwayat pemeriksaan setiap anggota keluarga.',
    },
];

const TRIAL_CARDS = [
    {
        step: '1. Uji Alur Pencatatan Harian',
        description:
            'Coba catat transaksi jajan, transfer antar dompet, hingga foto struk lewat tombol aksi cepat di HP maupun laptop.',
        bgClass: 'bg-[#EADCF8]',
    },
    {
        step: '2. Cek Kemudahan Pemakaian',
        description:
            'Rasakan tampilan ringkasan saldo, grafik pengeluaran, dan pantauan meteran bulanan apakah sudah mudah dipahami.',
        bgClass: 'bg-[#DCEEF8]',
    },
    {
        step: '3. Kirim Saran & Laporan Bug',
        description:
            'Temukan kendala atau punya ide fitur baru? Masukan Anda menjadi prioritas utama pembaruan aplikasi berikutnya.',
        bgClass: 'bg-[#E4F5BE]',
    },
];

export default function Welcome({
    canLogin = true,
    canRegister = true,
    canResetPassword = true,
}) {
    const { auth } = usePage().props;
    const isAuthenticated = Boolean(auth?.user);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const menuButtonRef = useRef(null);

    useEffect(() => {
        if (!mobileMenuOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setMobileMenuOpen(false);
                menuButtonRef.current?.focus();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [mobileMenuOpen]);

    const closeMobileMenu = () => setMobileMenuOpen(false);

    return (
        <>
            <Head title="Atur Urusan Keluarga dalam Satu Tempat" />

            <div className="min-h-screen overflow-x-clip bg-[#F3F2EC] text-[#133A34]">
                <a
                    href="#main-content"
                    className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[#133A34] focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[#133A34]"
                >
                    Lewati ke konten utama
                </a>

                {/* Header & Navigation */}
                <header className="sticky top-0 z-30 border-b border-[#133A34]/10 bg-[#F3F2EC]/95 backdrop-blur-sm">
                    <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
                        {/* Brand */}
                        <Link
                            href="/"
                            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl pr-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                        >
                            <span
                                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#133A34] text-sm font-bold tracking-tight text-white"
                                aria-hidden="true"
                            >
                                FA
                            </span>
                            <span className="text-base font-bold tracking-tight text-[#133A34] sm:text-lg">
                                Family Apps
                            </span>
                        </Link>

                        {/* Center Desktop Nav */}
                        <nav
                            aria-label="Navigasi utama"
                            className="hidden items-center gap-1 md:flex"
                        >
                            <a
                                href="#fitur"
                                className="inline-flex min-h-[44px] items-center rounded-full px-4 py-2 text-sm font-medium text-[#133A34] transition-colors hover:bg-[#133A34]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                            >
                                Fitur
                            </a>
                            <a
                                href="#cara-kerja"
                                className="inline-flex min-h-[44px] items-center rounded-full px-4 py-2 text-sm font-medium text-[#133A34] transition-colors hover:bg-[#133A34]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                            >
                                Cara Kerja
                            </a>
                            <a
                                href="#uji-coba"
                                className="inline-flex min-h-[44px] items-center rounded-full px-4 py-2 text-sm font-medium text-[#133A34] transition-colors hover:bg-[#133A34]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                            >
                                Uji Coba
                            </a>
                        </nav>

                        {/* Right Desktop Auth Actions */}
                        <div className="hidden items-center gap-2.5 md:flex">
                            {isAuthenticated ? (
                                <Link
                                    href={route('dashboard')}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#133A34] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D2B26] active:bg-[#091F1C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                >
                                    Buka Dashboard
                                </Link>
                            ) : (
                                <>
                                    {canLogin && (
                                        <Link
                                            href={route('login')}
                                            className="inline-flex min-h-[44px] items-center justify-center rounded-full px-4 py-2.5 text-sm font-semibold text-[#133A34] transition-colors hover:bg-[#133A34]/10 active:bg-[#133A34]/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                        >
                                            Masuk
                                        </Link>
                                    )}
                                    {canRegister && (
                                        <Link
                                            href={route('register')}
                                            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#133A34] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D2B26] active:bg-[#091F1C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                        >
                                            Daftar Gratis
                                        </Link>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Mobile Menu Toggle (labeled, >= 44x44px) */}
                        <button
                            ref={menuButtonRef}
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-expanded={mobileMenuOpen}
                            aria-controls="mobile-nav-panel"
                            aria-label={
                                mobileMenuOpen
                                    ? 'Tutup menu navigasi'
                                    : 'Buka menu navigasi'
                            }
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-[#133A34]/20 bg-white px-3.5 py-2 text-sm font-semibold text-[#133A34] transition-colors hover:bg-[#133A34]/5 active:bg-[#133A34]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34] md:hidden"
                        >
                            {mobileMenuOpen ? (
                                <>
                                    <X className="h-5 w-5" aria-hidden="true" />
                                    <span>Tutup</span>
                                </>
                            ) : (
                                <>
                                    <Menu className="h-5 w-5" aria-hidden="true" />
                                    <span>Menu</span>
                                </>
                            )}
                        </button>
                    </div>

                    {/* Mobile Navigation Drawer */}
                    {mobileMenuOpen && (
                        <nav
                            id="mobile-nav-panel"
                            aria-label="Navigasi seluler"
                            className="border-t border-[#133A34]/10 bg-white px-4 py-4 shadow-sm md:hidden"
                        >
                            <div className="flex flex-col gap-1.5">
                                <a
                                    href="#fitur"
                                    onClick={closeMobileMenu}
                                    className="flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-base font-medium text-[#133A34] hover:bg-[#F3F2EC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                >
                                    Fitur
                                </a>
                                <a
                                    href="#cara-kerja"
                                    onClick={closeMobileMenu}
                                    className="flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-base font-medium text-[#133A34] hover:bg-[#F3F2EC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                >
                                    Cara Kerja
                                </a>
                                <a
                                    href="#uji-coba"
                                    onClick={closeMobileMenu}
                                    className="flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-base font-medium text-[#133A34] hover:bg-[#F3F2EC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                >
                                    Uji Coba
                                </a>

                                <div className="mt-2 flex flex-col gap-2.5 border-t border-[#133A34]/10 pt-3">
                                    {isAuthenticated ? (
                                        <Link
                                            href={route('dashboard')}
                                            onClick={closeMobileMenu}
                                            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#133A34] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D2B26] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                        >
                                            Buka Dashboard
                                        </Link>
                                    ) : (
                                        <>
                                            {canRegister && (
                                                <Link
                                                    href={route('register')}
                                                    onClick={closeMobileMenu}
                                                    className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#133A34] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D2B26] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                                >
                                                    Daftar Gratis
                                                </Link>
                                            )}
                                            {canLogin && (
                                                <Link
                                                    href={route('login')}
                                                    onClick={closeMobileMenu}
                                                    className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full border border-[#133A34]/25 bg-white px-5 py-3 text-sm font-semibold text-[#133A34] transition-colors hover:bg-[#F3F2EC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                                >
                                                    Masuk
                                                </Link>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>
                        </nav>
                    )}
                </header>

                <main id="main-content">
                    {/* Section 1: Hero (#F3F2EC) */}
                    <section className="bg-[#F3F2EC] py-10 sm:py-14 lg:py-20">
                        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
                            {/* Left Column */}
                            <div className="lg:col-span-6">
                                <p className="inline-block rounded-full border border-[#133A34]/20 bg-white px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#133A34]">
                                    Open Trial • 100% Gratis untuk Dicoba
                                </p>

                                <h1 className="mt-5 text-[clamp(2.1rem,4.5vw,3.5rem)] font-bold leading-[1.1] tracking-tight text-[#133A34]">
                                    Atur Urusan Keluarga dalam Satu Tempat
                                </h1>

                                <p className="mt-5 max-w-xl text-base leading-relaxed text-[#475569] sm:text-lg">
                                    Catat pemasukan dan pengeluaran harian, pantau pemakaian token maupun meteran listrik &amp; air, hingga rekam tumbuh kembang kesehatan keluarga, langsung dari browser atau layar utama HP Anda.
                                </p>

                                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                                    {isAuthenticated ? (
                                        <Link
                                            href={route('dashboard')}
                                            className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-[#133A34] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D2B26] active:bg-[#091F1C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34] sm:text-base"
                                        >
                                            Buka Dashboard
                                        </Link>
                                    ) : (
                                        <>
                                            {canRegister && (
                                                <Link
                                                    href={route('register')}
                                                    className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-[#133A34] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D2B26] active:bg-[#091F1C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34] sm:text-base"
                                                >
                                                    Mulai Coba Gratis
                                                </Link>
                                            )}
                                            {canLogin && (
                                                <Link
                                                    href={route('login')}
                                                    className="inline-flex min-h-[50px] items-center justify-center rounded-full border border-[#133A34]/30 bg-white px-7 py-3 text-sm font-semibold text-[#133A34] transition-colors hover:bg-[#133A34]/5 active:bg-[#133A34]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34] sm:text-base"
                                                >
                                                    Sudah Punya Akun
                                                </Link>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Right Column: Flat-Editorial Illustration Frame */}
                            <div className="lg:col-span-6">
                                <div className="flex items-center justify-center rounded-3xl bg-[#DCEEF8] p-6 sm:p-8 lg:p-10">
                                    <HeroEditorialIllustration />
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Section 2: 4 Core Modules Strip */}
                    <section
                        id="cara-kerja"
                        aria-label="Empat modul utama Family Apps"
                        className="border-y border-[#133A34]/15 bg-white py-6 sm:py-8"
                    >
                        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
                                {CORE_MODULES.map((mod) => {
                                    const Icon = mod.icon;
                                    return (
                                        <li
                                            key={mod.title}
                                            className="flex items-center gap-3.5 rounded-2xl bg-[#F3F2EC]/70 px-4 py-3.5 lg:bg-transparent lg:px-2 lg:py-1"
                                        >
                                            <span
                                                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3F2EC] text-[#133A34] ring-1 ring-[#133A34]/15"
                                                aria-hidden="true"
                                            >
                                                <Icon className="h-5 w-5" />
                                            </span>
                                            <span className="text-sm font-semibold text-[#133A34] sm:text-base">
                                                {mod.title}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </section>

                    {/* Section 3: Key Features & Open Trial Highlight (#FFFFFF) */}
                    <section
                        id="fitur"
                        aria-labelledby="fitur-heading"
                        className="bg-white py-14 sm:py-20 lg:py-24"
                    >
                        <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
                            {/* Left Column: Lime Pastel Editorial Illustration */}
                            <div className="lg:col-span-5">
                                <div className="flex items-center justify-center rounded-3xl bg-[#E4F5BE] p-6 sm:p-8 lg:p-9">
                                    <UtilitiesEditorialIllustration />
                                </div>
                            </div>

                            {/* Right Column: Feature List + Trial Highlight */}
                            <div className="lg:col-span-7">
                                <h2
                                    id="fitur-heading"
                                    className="text-2xl font-bold tracking-tight text-[#133A34] sm:text-3xl"
                                >
                                    Dirancang untuk Kebutuhan Rumah Tangga Sehari-hari
                                </h2>

                                <div className="mt-6 divide-y divide-[#133A34]/15 border-y border-[#133A34]/15">
                                    {FEATURE_HIGHLIGHTS.map((item) => (
                                        <div
                                            key={item.title}
                                            className="py-5 sm:py-6"
                                        >
                                            <h3 className="text-lg font-semibold text-[#133A34]">
                                                {item.title}
                                            </h3>
                                            <p className="mt-1.5 text-sm leading-relaxed text-[#475569] sm:text-base">
                                                {item.description}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                {/* Bottom Right Row: Non-commercial note + "Gratis" highlight card */}
                                <div className="mt-8 grid grid-cols-1 items-stretch gap-5 sm:grid-cols-12">
                                    <div className="flex flex-col justify-center sm:col-span-6">
                                        <h3 className="text-base font-semibold text-[#133A34]">
                                            Dibuat untuk Dipakai Bersama Keluarga
                                        </h3>
                                        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                                            Family Apps dikembangkan sebagai alat pencatatan rumah tangga non-komersial agar suami, istri, dan anggota keluarga bisa berbagi catatan keuangan, utilitas, dan kesehatan dengan rapi.
                                        </p>
                                    </div>

                                    <div className="flex flex-col justify-between rounded-2xl border border-[#133A34]/15 bg-[#F3F2EC] p-6 sm:col-span-6">
                                        <p className="text-4xl font-bold tracking-tight text-[#133A34]">
                                            Gratis
                                        </p>
                                        <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                                            Akses penuh seluruh modul selama masa uji coba terbuka tanpa biaya langganan.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Section 4: Open Trial Focus & Feedback (3 Pastel Cards) */}
                    <section
                        id="uji-coba"
                        aria-labelledby="uji-coba-heading"
                        className="border-t border-[#133A34]/10 bg-white py-14 sm:py-20 lg:py-24"
                    >
                        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                            <div className="mx-auto max-w-2xl text-center">
                                <h2
                                    id="uji-coba-heading"
                                    className="text-2xl font-bold tracking-tight text-[#133A34] sm:text-3xl lg:text-4xl"
                                >
                                    Bantu Kami Menyempurnakan Family Apps
                                </h2>
                                <p className="mt-3 text-base leading-relaxed text-[#475569]">
                                    Aplikasi ini tidak diperjualbelikan. Kami mengundang Anda mencoba fiturnya secara langsung dan membagikan masukan.
                                </p>
                            </div>

                            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3 lg:gap-6">
                                {TRIAL_CARDS.map((card) => (
                                    <article
                                        key={card.step}
                                        className={`flex flex-col justify-between rounded-3xl p-7 ${card.bgClass}`}
                                    >
                                        <div>
                                            <h3 className="text-lg font-bold leading-snug text-[#133A34]">
                                                {card.step}
                                            </h3>
                                            <p className="mt-3 text-sm leading-relaxed text-[#133A34]/90 sm:text-base">
                                                {card.description}
                                            </p>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </div>
                    </section>
                </main>

                {/* Section 5: Footer & Closing CTA (#F3F2EC) */}
                <footer className="border-t border-[#133A34]/15 bg-[#F3F2EC] pt-14 sm:pt-16">
                    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
                            {/* Left: Brand + Copy + Closing CTA */}
                            <div className="pb-6 lg:col-span-6 lg:pb-12">
                                <Link
                                    href="/"
                                    className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl pr-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                >
                                    <span
                                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#133A34] text-sm font-bold tracking-tight text-white"
                                        aria-hidden="true"
                                    >
                                        FA
                                    </span>
                                    <span className="text-lg font-bold tracking-tight text-[#133A34]">
                                        Family Apps
                                    </span>
                                </Link>

                                <p className="mt-4 max-w-md text-sm leading-relaxed text-[#475569] sm:text-base">
                                    Aplikasi pencatatan keuangan, utilitas, dan kesehatan keluarga yang praktis dipakai setiap hari.
                                </p>

                                <div className="mt-6">
                                    {isAuthenticated ? (
                                        <Link
                                            href={route('dashboard')}
                                            className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#133A34] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D2B26] active:bg-[#091F1C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                        >
                                            Buka Dashboard
                                        </Link>
                                    ) : (
                                        canRegister && (
                                            <Link
                                                href={route('register')}
                                                className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#133A34] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D2B26] active:bg-[#091F1C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                            >
                                                Daftar &amp; Mulai Uji Coba
                                            </Link>
                                        )
                                    )}
                                </div>

                                <p className="mt-8 text-xs text-[#475569]">
                                    © {new Date().getFullYear()} Family Apps. Tahap Uji Coba Terbuka.
                                </p>
                            </div>

                            {/* Right: Clean Links + Bottom-Edge Editorial Illustration */}
                            <div className="flex flex-col justify-between gap-8 lg:col-span-6 lg:items-end">
                                <nav
                                    aria-label="Navigasi footer"
                                    className="flex flex-wrap gap-x-2 gap-y-1 lg:justify-end"
                                >
                                    <a
                                        href="#fitur"
                                        className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-[#133A34] transition-colors hover:bg-[#133A34]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                    >
                                        Fitur Utama
                                    </a>
                                    {canLogin && (
                                        <Link
                                            href={route('login')}
                                            className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-[#133A34] transition-colors hover:bg-[#133A34]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                        >
                                            Masuk
                                        </Link>
                                    )}
                                    {canRegister && (
                                        <Link
                                            href={route('register')}
                                            className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-[#133A34] transition-colors hover:bg-[#133A34]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                        >
                                            Daftar Akun
                                        </Link>
                                    )}
                                    {canResetPassword && (
                                        <Link
                                            href={route('password.request')}
                                            className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-[#133A34] transition-colors hover:bg-[#133A34]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133A34]"
                                        >
                                            Reset Password
                                        </Link>
                                    )}
                                </nav>

                                <div className="w-full max-w-[340px] self-center lg:self-end">
                                    <FooterEditorialIllustration />
                                </div>
                            </div>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
