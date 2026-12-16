export function formatRupiah(value) {
    const num = Number(value ?? 0);
    if (Number.isNaN(num)) {
        return 'Rp 0';
    }

    const isNegative = num < 0;
    const rounded = Math.round(Math.abs(num));
    const formatted = new Intl.NumberFormat('id-ID').format(rounded);

    return `${isNegative ? '-' : ''}Rp ${formatted}`;
}

export function stripNonDigits(value) {
    return String(value ?? '').replace(/\D/g, '');
}

export function formatNumericInput(rawDigits) {
    const clean = stripNonDigits(rawDigits);
    if (!clean) {
        return '';
    }

    return new Intl.NumberFormat('id-ID').format(Number(clean));
}

/**
 * Clean formatted currency input (Rp, dots, commas, spaces) into a pure integer number before submit.
 * Returns '' when empty so backend required/nullable validation works accurately.
 */
export function parseCurrencyForSubmit(value, { defaultValue = '' } = {}) {
    if (value === null || value === undefined || value === '') {
        return defaultValue;
    }

    const clean = stripNonDigits(value);
    if (!clean) {
        return defaultValue;
    }

    const parsed = Number.parseInt(clean, 10);
    return Number.isNaN(parsed) ? defaultValue : parsed;
}

/**
 * Allow typing decimal numbers with either '.' or ',' (common on Indonesian keyboards).
 * Keeps at most one decimal separator and strips letters/symbols.
 */
export function sanitizeDecimalInput(value) {
    const raw = String(value ?? '').replace(/[^\d.,]/g, '');
    if (!raw) {
        return '';
    }

    let seenSeparator = false;
    let out = '';

    for (const ch of raw) {
        if (ch === '.' || ch === ',') {
            if (!seenSeparator) {
                seenSeparator = true;
                out += ch;
            }
        } else {
            out += ch;
        }
    }

    return out;
}

/**
 * Normalize decimal inputs before submit: converts ',' to '.' and strips thousand separators
 * when both '.' and ',' appear (e.g. '1.245,5' -> '1245.5', '64,5' -> '64.5').
 */
export function normalizeDecimalForSubmit(value) {
    if (value === null || value === undefined) {
        return '';
    }

    let trimmed = String(value).trim().replace(/\s+/g, '');
    if (!trimmed) {
        return '';
    }

    if (trimmed.includes(',') && trimmed.includes('.')) {
        if (trimmed.lastIndexOf(',') > trimmed.lastIndexOf('.')) {
            trimmed = trimmed.replace(/\./g, '').replace(',', '.');
        } else {
            trimmed = trimmed.replace(/,/g, '');
        }
    } else if (trimmed.includes(',')) {
        trimmed = trimmed.replace(',', '.');
    }

    // Strip trailing dot if user left '64.'
    if (trimmed.endsWith('.')) {
        trimmed = trimmed.slice(0, -1);
    }

    return trimmed;
}

/**
 * Ensure date value is sent in YYYY-MM-DD format (or '' if empty).
 */
export function normalizeDateForSubmit(value) {
    if (!value) {
        return '';
    }

    const trimmed = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        return trimmed;
    }

    const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})[T ]/);
    if (isoMatch) {
        return isoMatch[1];
    }

    const dmyMatch = trimmed.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
    if (dmyMatch) {
        return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
    }

    return trimmed;
}

const MONTHS_SHORT_ID = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
];

export const MONTHS_LONG_ID = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];

export function formatDateId(dateString) {
    if (!dateString) {
        return '-';
    }

    const parts = String(dateString).split('-');
    if (parts.length !== 3) {
        return dateString;
    }

    const year = Number(parts[0]);
    const monthIndex = Number(parts[1]) - 1;
    const day = Number(parts[2]);

    if (
        Number.isNaN(year) ||
        Number.isNaN(day) ||
        monthIndex < 0 ||
        monthIndex > 11
    ) {
        return dateString;
    }

    return `${day} ${MONTHS_SHORT_ID[monthIndex]} ${year}`;
}

export function todayIso() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

export const WALLET_TYPE_LABELS = {
    bank: 'Bank',
    ewallet: 'E-Wallet',
    cash: 'Tunai',
    saving: 'Tabungan',
};
