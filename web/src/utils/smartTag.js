/**
 * Derives or returns the short human-friendly Found Item ID (e.g. FND-A1B2C3)
 * used on the Lost & Found Room kiosk and printed QR tags.
 */
export const getFoundCode = (report) => {
    if (!report) return '';
    if (report.foundCode) return report.foundCode;
    return report._id ? `FND-${String(report._id).slice(-6).toUpperCase()}` : '';
};
