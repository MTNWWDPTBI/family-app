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
