import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import QRCode from 'react-qr-code';
import { QrCode, Printer, Archive } from 'lucide-react';
import toast from 'react-hot-toast';
import { getFoundCode } from '../../utils/smartTag';

const escapeHtml = (value = '') =>
    String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

/**
 * Reusable Smart Tag QR card with built-in print sticker action.
 * Renders exclusively for physical "found" reports.
 */
const SmartTagCard = forwardRef(({
    report,
    variant = 'light',
    description,
    title = 'Smart Tag',
    hidePrintButton = false,
}, ref) => {
    const qrWrapperRef = useRef(null);

    const handlePrint = (overrideReport = null) => {
        const target = overrideReport && overrideReport._id ? overrideReport : report;
        if (!target || target.type !== 'found') return false;

        const svgElement = qrWrapperRef.current?.querySelector('svg');
        if (!svgElement) {
            toast.error('QR code is not ready to print yet.');
            return false;
        }

        const clonedSvg = svgElement.cloneNode(true);
        clonedSvg.setAttribute('width', '190');
        clonedSvg.setAttribute('height', '190');

        const printWindow = window.open('', '_blank', 'width=480,height=680');
        if (!printWindow) {
            toast.error('Pop-up blocked. Please allow pop-ups to print the QR tag.');
            return false;
        }

        const reportUrl = `${window.location.origin}/report/${target._id}`;
        const safeName = escapeHtml(target.itemName || 'Found Item');
        const safeLocation = escapeHtml(target.locationId?.name || 'Campus');
        const safeCode = escapeHtml(getFoundCode(target));
        const safeId = escapeHtml(target._id || '');
        const safeUrl = escapeHtml(reportUrl);
        const lockerNum = target.lockerNumber ? Number(target.lockerNumber) : null;

        printWindow.document.open();
        printWindow.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Campus Search AI — Smart Tag (${safeCode || safeName})</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { margin: 0; padding: 32px; background: #ffffff; color: #0f172a; display: flex; justify-content: center; }
    .tag { width: 350px; border: 2px dashed #064e3b; border-radius: 16px; padding: 24px; text-align: center; }
    .brand { font-size: 11px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #064e3b; margin-bottom: 6px; }
    .title { font-size: 20px; font-weight: 800; margin: 0 0 4px; color: #0f172a; word-break: break-word; }
    .meta { font-size: 12px; color: #475569; margin: 0 0 14px; }
    .locker { display: inline-block; margin: 0 0 16px; padding: 8px 16px; background: #ecfdf5; border: 2px solid #064e3b; border-radius: 10px; font-size: 15px; font-weight: 800; color: #064e3b; }
    .qr-box { display: inline-block; padding: 14px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff; }
    .code { margin-top: 14px; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 14px; font-weight: 800; color: #064e3b; letter-spacing: 0.06em; }
    .id { margin-top: 4px; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 10px; color: #64748b; }
    .hint { margin-top: 8px; font-size: 11px; color: #64748b; line-height: 1.45; word-break: break-all; }
    @media print {
      body { padding: 12px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="tag">
    <div class="brand">Campus Search AI • Found Item Tag</div>
    <h1 class="title">${safeName}</h1>
    <p class="meta">Found at: ${safeLocation}</p>
    ${lockerNum ? `<div class="locker">SHELF / LOCKER #${lockerNum}</div>` : ''}
    <div class="qr-box">${clonedSvg.outerHTML}</div>
    ${safeCode ? `<div class="code">FOUND ID: ${safeCode}</div>` : ''}
    <div class="id">Ref: ${safeId}</div>
    <p class="hint">Scan to open this found item in Campus Search AI.<br/>${safeUrl}</p>
  </div>
  <script>
    window.onload = function () {
      window.focus();
      window.print();
    };
  </script>
</body>
</html>`);
        printWindow.document.close();
        return true;
    };

    useImperativeHandle(ref, () => ({
        print: handlePrint,
    }));

    if (!report || report.type !== 'found') {
        return null;
    }

    const reportUrl = `${window.location.origin}/report/${report._id}`;
    const foundCode = getFoundCode(report);

    if (variant === 'dark') {
        return (
            <div className="bg-slate-900 dark:bg-stone-950 border border-slate-800 dark:border-stone-800 rounded-xl p-4 flex items-start gap-4 mt-6">
                <div ref={qrWrapperRef} className="bg-white p-2 rounded-lg shrink-0">
                    <QRCode value={reportUrl} size={68} />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                        <p className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                            <QrCode className="w-3.5 h-3.5" /> {title}
                        </p>
                        {foundCode && (
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-emerald-300 border border-slate-700">
                                {foundCode}
                            </span>
                        )}
                        {report.lockerNumber && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 inline-flex items-center gap-1">
                                <Archive className="w-3 h-3" /> Locker #{report.lockerNumber}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-slate-300 dark:text-stone-300 font-medium leading-relaxed mb-3">
                        {description ||
                            'Print this tag and attach it to the found physical item in your locker. Users can scan it to instantly pull up this asset.'}
                    </p>
                    {!hidePrintButton && (
                        <button
                            type="button"
                            onClick={() => handlePrint()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#064E3B] hover:bg-[#053e2f] text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                            <Printer className="w-3.5 h-3.5" />
                            Print QR Tag
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="mt-4 p-4 sm:p-5 bg-white dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 rounded-xl flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <p className="text-xs font-extrabold uppercase tracking-widest text-[#064E3B] dark:text-emerald-400 flex items-center gap-1.5">
                        <QrCode className="w-3.5 h-3.5" /> {title}
                    </p>
                    {foundCode && (
                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-[#064E3B] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            {foundCode}
                        </span>
                    )}
                    {report.lockerNumber && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#E6EFEA] dark:bg-emerald-950/60 text-[#064E3B] dark:text-emerald-300 border border-emerald-900/15 dark:border-emerald-800 inline-flex items-center gap-1">
                            <Archive className="w-3 h-3" /> Shelf / Locker #{report.lockerNumber}
                        </span>
                    )}
                </div>
                <p className="text-xs sm:text-sm font-medium text-stone-600 dark:text-stone-300 leading-snug mb-3">
                    {description ||
                        'Print this QR code and attach it to the found item. Scanning it opens this report directly in Campus Search AI.'}
                </p>
                {!hidePrintButton && (
                    <button
                        type="button"
                        onClick={() => handlePrint()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#064E3B] hover:bg-[#053e2f] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                        <Printer className="w-3.5 h-3.5" />
                        Print QR Tag
                    </button>
                )}
            </div>
            <div
                ref={qrWrapperRef}
                className="bg-white p-2 border border-stone-200 dark:border-stone-700 rounded-lg shrink-0"
            >
                <QRCode value={reportUrl} size={68} />
            </div>
        </div>
    );
});

SmartTagCard.displayName = 'SmartTagCard';

export default SmartTagCard;
