/** Join class names, skipping empty values. */
export function cx(...parts) {
    return parts.filter(Boolean).join(' ');
}

/** "2026-12-11" -> "11 Dec 2026" */
export function formatDate(value) {
    if (!value) {
        return '';
    }

    const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);

    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value) {
    if (!value) {
        return '';
    }

    return new Date(value).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

/** 3 -> "+3", -2 -> "-2" */
export function signed(amount) {
    return amount > 0 ? `+${amount}` : `${amount}`;
}

export function fileSize(bytes) {
    if (!bytes) {
        return '';
    }

    if (bytes < 1024 * 1024) {
        return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function plural(count, word) {
    return `${count} ${word}${count === 1 ? '' : 's'}`;
}

/**
 * How many SMS parts a message needs. Plain Latin text fits 160
 * characters (153 per part when split); anything else, such as
 * Dhivehi, fits 70 (67 per part).
 */
export function smsParts(text) {
    const length = [...text].length;

    if (length === 0) {
        return { length: 0, parts: 0 };
    }

    const plain = /^[\x20-\x7E\n\r]*$/.test(text);
    const single = plain ? 160 : 70;
    const multi = plain ? 153 : 67;

    return { length, parts: length <= single ? 1 : Math.ceil(length / multi) };
}
