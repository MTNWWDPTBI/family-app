export default function FamilyAuthIllustration({ className = '' }) {
    return (
        <svg
            viewBox="0 0 380 212"
            width="380"
            height="212"
            role="img"
            aria-label="Ilustrasi keluarga kecil merencanakan keuangan dan kebutuhan rumah tangga bersama"
            className={`h-auto w-full max-w-[330px] select-none ${className}`}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Subtle household calendar / goal card floating top-left */}
            <rect
                x="28"
                y="24"
                width="68"
                height="50"
                rx="12"
                fill="#FFFFFF"
                stroke="#133A34"
                strokeWidth="2.2"
            />
            <rect
                x="39"
                y="36"
                width="26"
                height="6"
                rx="3"
                fill="#0F766E"
            />
            <rect
                x="39"
                y="49"
                width="44"
                height="5"
                rx="2.5"
                fill="#133A34"
                opacity="0.35"
            />
            <rect
                x="39"
                y="59"
                width="34"
                height="5"
                rx="2.5"
                fill="#F59E0B"
            />

            {/* Floating golden coin / savings spark top-right */}
            <circle
                cx="332"
                cy="48"
                r="20"
                fill="#F59E0B"
                stroke="#133A34"
                strokeWidth="2.2"
            />
            <circle
                cx="332"
                cy="48"
                r="11"
                fill="#FDE68A"
                stroke="#133A34"
                strokeWidth="1.8"
            />
            <path
                d="M332 42V54M327 48H337"
                stroke="#133A34"
                strokeWidth="2"
                strokeLinecap="round"
            />

            {/* Soft editorial potted plant behind right */}
            <path
                d="M312 178V142C312 130 302 122 292 122C292 134 300 144 312 144"
                fill="#0F766E"
                stroke="#133A34"
                strokeWidth="2"
                strokeLinejoin="round"
            />
            <path
                d="M312 178V134C312 121 323 113 335 113C335 126 324 136 312 136"
                fill="#0F766E"
                stroke="#133A34"
                strokeWidth="2"
                strokeLinejoin="round"
            />

            {/* Father (Left) */}
            <circle
                cx="124"
                cy="74"
                r="23"
                fill="#E8B18E"
                stroke="#133A34"
                strokeWidth="2.4"
            />
            {/* Father hair */}
            <path
                d="M102 68C105 50 128 45 144 57C148 61 148 67 146 72C140 64 128 62 117 64C110 65 106 69 102 68Z"
                fill="#133A34"
            />
            {/* Father smile & eyes */}
            <circle cx="117" cy="75" r="2" fill="#133A34" />
            <circle cx="131" cy="75" r="2" fill="#133A34" />
            <path
                d="M119 84C122 87 127 87 130 84"
                stroke="#133A34"
                strokeWidth="2"
                strokeLinecap="round"
            />
            {/* Father torso */}
            <path
                d="M84 156C84 121 100 104 124 104C148 104 164 121 164 156V190H84V156Z"
                fill="#133A34"
                stroke="#133A34"
                strokeWidth="2.4"
                strokeLinejoin="round"
            />
            {/* Collar accent */}
            <path
                d="M114 105L124 118L134 105"
                fill="#FFFFFF"
                stroke="#133A34"
                strokeWidth="2"
                strokeLinejoin="round"
            />

            {/* Mother (Right) */}
            {/* Mother hair bun / back hair */}
            <circle
                cx="268"
                cy="66"
                r="14"
                fill="#133A34"
            />
            <circle
                cx="248"
                cy="78"
                r="22"
                fill="#F3C6A5"
                stroke="#133A34"
                strokeWidth="2.4"
            />
            {/* Mother front hair wave */}
            <path
                d="M227 72C231 54 256 50 268 66C262 63 245 64 227 72Z"
                fill="#133A34"
            />
            {/* Mother eyes & smile */}
            <circle cx="241" cy="79" r="2" fill="#133A34" />
            <circle cx="255" cy="79" r="2" fill="#133A34" />
            <path
                d="M243 88C246 91 251 91 254 88"
                stroke="#133A34"
                strokeWidth="2"
                strokeLinecap="round"
            />
            {/* Mother torso */}
            <path
                d="M210 156C210 123 225 107 248 107C271 107 286 123 286 156V190H210V156Z"
                fill="#0F766E"
                stroke="#133A34"
                strokeWidth="2.4"
                strokeLinejoin="round"
            />

            {/* Child (Center foreground) */}
            <circle
                cx="188"
                cy="104"
                r="18"
                fill="#F3C6A5"
                stroke="#133A34"
                strokeWidth="2.4"
            />
            {/* Child hair */}
            <path
                d="M172 98C176 85 198 83 205 96C198 92 183 92 172 98Z"
                fill="#133A34"
            />
            <circle cx="182" cy="105" r="1.8" fill="#133A34" />
            <circle cx="194" cy="105" r="1.8" fill="#133A34" />
            <path
                d="M184 112C186.5 114.5 190 114.5 192.5 112"
                stroke="#133A34"
                strokeWidth="1.9"
                strokeLinecap="round"
            />
            {/* Child sweater */}
            <path
                d="M158 164C158 139 170 127 188 127C206 127 218 139 218 164V190H158V164Z"
                fill="#F59E0B"
                stroke="#133A34"
                strokeWidth="2.4"
                strokeLinejoin="round"
            />

            {/* Shared family planning tablet / ledger in front (overlapping bottom edge) */}
            <rect
                x="114"
                y="150"
                width="152"
                height="54"
                rx="14"
                fill="#FFFFFF"
                stroke="#133A34"
                strokeWidth="2.4"
            />
            <circle
                cx="140"
                cy="177"
                r="12"
                fill="#DCEEE8"
                stroke="#133A34"
                strokeWidth="2"
            />
            <path
                d="M135 177L138.5 180.5L145.5 173.5"
                stroke="#0F766E"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <rect x="162" y="166" width="58" height="7" rx="3.5" fill="#133A34" />
            <rect
                x="162"
                y="180"
                width="82"
                height="6"
                rx="3"
                fill="#0F766E"
                opacity="0.45"
            />
            <circle cx="242" cy="169" r="5" fill="#F59E0B" />
        </svg>
    );
}
