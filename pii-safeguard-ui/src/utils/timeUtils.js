/**
 * Formats a UTC date string or Date object into Indian Standard Time (IST).
 * @param {string|Date} dateSource - The date to format.
 * @returns {string} Formatted IST date string.
 */
export function formatIST(dateSource) {
    if (!dateSource) return 'Unknown time';

    try {
        const date = typeof dateSource === 'string'
            ? new Date(dateSource.endsWith('Z') ? dateSource : dateSource.replace(' ', 'T') + 'Z')
            : dateSource;

        if (isNaN(date.getTime())) return String(dateSource);

        return date.toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        });
    } catch (err) {
        console.error("Error formatting IST date", err);
        return String(dateSource);
    }
}
