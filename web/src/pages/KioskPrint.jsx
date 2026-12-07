import React, { useState, useRef, useEffect } from 'react';
import {
    QrCode,
    Printer,
    Search,
    Archive,
    RotateCcw,
    Loader2,
    CheckCircle2,
    AlertCircle,
    Grid3X3,
    KeyRound,
    PackageCheck,
} from 'lucide-react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import SmartTagCard from '../components/ui/SmartTagCard';

const KioskPrint = () => {
    const [mode, setMode] = useState('dropoff'); // 'dropoff' | 'collect'
    const [codeInput, setCodeInput] = useState('');
    const [lookupLoading, setLookupLoading] = useState(false);
    const [assignLoading, setAssignLoading] = useState(false);
    const [error, setError] = useState('');
    const [kioskData, setKioskData] = useState(null);
    const [selectedLocker, setSelectedLocker] = useState('');
    const [showGrid, setShowGrid] = useState(false);

    const [collectIdentifier, setCollectIdentifier] = useState('');
    const [collectCode, setCollectCode] = useState('');
    const [collectLoading, setCollectLoading] = useState(false);
    const [collectError, setCollectError] = useState('');
    const [collectResult, setCollectResult] = useState(null);

    const inputRef = useRef(null);
    const collectInputRef = useRef(null);
    const smartTagRef = useRef(null);

    useEffect(() => {
        if (mode === 'dropoff') {
            inputRef.current?.focus();
        } else {
            collectInputRef.current?.focus();
        }
    }, [mode]);

    const handleReset = () => {
        setCodeInput('');
        setKioskData(null);
        setSelectedLocker('');
        setError('');
        setShowGrid(false);
        setTimeout(() => inputRef.current?.focus(), 40);
    };

    const handleResetCollect = () => {
        setCollectIdentifier('');
        setCollectCode('');
        setCollectError('');
        setCollectResult(null);
        setTimeout(() => collectInputRef.current?.focus(), 40);
    };

    const handleVerifyCollection = async (e) => {
        e.preventDefault();
        if (!collectIdentifier.trim() || !collectCode.trim()) {
            setCollectError('Enter both the Locker # (or Found Item ID) and your 6-digit Confirmation Code.');
            return;
        }
        setCollectLoading(true);
        setCollectError('');
        try {
            const res = await api.post('/reports/kiosk/verify-collection', {
                identifier: collectIdentifier.trim(),
                confirmationCode: collectCode.trim(),
            });
            setCollectResult(res.data.data);
            toast.success(res.data.message || 'Collection verified.');
        } catch (err) {
            setCollectResult(null);
            setCollectError(err.response?.data?.message || 'Verification failed. Check your locker # and confirmation code.');
        } finally {
            setCollectLoading(false);
        }
    };

    const handleLookup = async (e) => {
        e.preventDefault();
        const trimmed = codeInput.trim();
        if (!trimmed) {
            setError('Please enter the Found Item ID (e.g. FND-A1B2C3).');
            inputRef.current?.focus();
            return;
        }

        setLookupLoading(true);
        setError('');
        try {
            const res = await api.get(`/reports/kiosk/${encodeURIComponent(trimmed)}`);
            const payload = res.data.data;
            setKioskData(payload);
            const initialLocker = payload.report.lockerNumber || payload.suggestedLocker || '';
            setSelectedLocker(initialLocker ? String(initialLocker) : '');
            setShowGrid(false);
        } catch (err) {
            setKioskData(null);
            setSelectedLocker('');
            setError(err.response?.data?.message || 'Could not find an active Found item for that ID.');
        } finally {
            setLookupLoading(false);
        }
    };

    const handleAssignAndPrint = async () => {
        if (!kioskData?.report) return;

        const parsedLocker = Number(selectedLocker);
        const total = kioskData.totalLockers || 100;
        if (!Number.isInteger(parsedLocker) || parsedLocker < 1 || parsedLocker > total) {
            toast.error(`Select a valid Shelf / Locker number between 1 and ${total}.`);
            return;
        }

        setAssignLoading(true);
        try {
            const lookupKey = kioskData.report.foundCode || kioskData.report._id;
            const res = await api.post(
                `/reports/kiosk/${encodeURIComponent(lookupKey)}/assign-locker`,
                { lockerNumber: parsedLocker }
            );
            const updated = res.data.data;
            setKioskData(updated);
            setSelectedLocker(String(updated.report.lockerNumber));
            toast.success(`Saved to Shelf / Locker #${updated.report.lockerNumber}. Opening print dialog...`);
            smartTagRef.current?.print(updated.report);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to assign locker.');
        } finally {
            setAssignLoading(false);
        }
    };

    const occupiedSet = new Set(kioskData?.occupiedLockers || []);
    const totalLockers = kioskData?.totalLockers || 100;
    const numericSelected = Number(selectedLocker);
    const previewReport = kioskData?.report
        ? {
              ...kioskData.report,
              lockerNumber:
                  Number.isInteger(numericSelected) && numericSelected >= 1 && numericSelected <= totalLockers
                      ? numericSelected
                      : kioskData.report.lockerNumber,
          }
        : null;

    return (
        <div className="min-h-screen bg-[#FAF9F6] dark:bg-stone-950 text-slate-900 dark:text-stone-100 flex flex-col">
            {/* Minimal Kiosk Top Bar */}
            <header className="border-b border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#064E3B] text-white flex items-center justify-center">
                        <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                            Campus Search AI — Lost &amp; Found Kiosk
                        </h1>
                        <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                            Self-service QR tag printer &amp; 100-locker shelf check-in
                        </p>
                    </div>
                </div>
            </header>

            <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
                <div className="w-full max-w-2xl space-y-6">
                    {/* Mode Switcher Tabs */}
                    <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm">
                        <button
                            type="button"
                            onClick={() => setMode('dropoff')}
                            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                                mode === 'dropoff'
                                    ? 'bg-[#064E3B] text-white'
                                    : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                            }`}
                        >
                            <QrCode className="w-4 h-4" />
                            Drop Off &amp; Print QR
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('collect')}
                            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                                mode === 'collect'
                                    ? 'bg-[#064E3B] text-white'
                                    : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                            }`}
                        >
                            <PackageCheck className="w-4 h-4" />
                            Collect Item &amp; Free Shelf
                        </button>
                    </div>

                    {mode === 'collect' ? (
                        <div className="bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
                            {collectResult ? (
                                <div className="text-center space-y-5 py-4">
                                    <div className="w-16 h-16 rounded-2xl bg-[#E6EFEA] dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center mx-auto">
                                        <CheckCircle2 className="w-8 h-8 text-[#064E3B] dark:text-emerald-400" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-extrabold uppercase tracking-widest text-[#064E3B] dark:text-emerald-400 mb-1">
                                            Pickup Verified
                                        </p>
                                        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                                            {collectResult.report?.itemName || 'Found Item'} Collected
                                        </h2>
                                        <p className="text-sm text-stone-600 dark:text-stone-300 mt-2">
                                            {collectResult.freedLocker ? (
                                                <>
                                                    <strong>Shelf / Locker #{collectResult.freedLocker}</strong> is now open and available again (
                                                    {collectResult.availableLockersCount} of {collectResult.totalLockers} shelves open).
                                                </>
                                            ) : (
                                                'Case marked as resolved.'
                                            )}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleResetCollect}
                                        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#064E3B] hover:bg-[#053e2f] text-white font-bold text-sm transition-colors cursor-pointer"
                                    >
                                        <RotateCcw className="w-4 h-4" />
                                        Clear / Next Visitor
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div>
                                        <p className="text-xs font-extrabold uppercase tracking-widest text-[#064E3B] dark:text-emerald-400 mb-1">
                                            Owner Pickup Verification
                                        </p>
                                        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                                            Collected your item? Enter your Confirmation Code
                                        </h2>
                                        <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1">
                                            Enter the Locker # (or Found Item ID) and the 6-digit confirmation code from your match email to mark the item collected and release the shelf.
                                        </p>
                                    </div>

                                    <form onSubmit={handleVerifyCollection} className="space-y-4">
                                        <div>
                                            <label
                                                htmlFor="kiosk-collect-id"
                                                className="block text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-stone-300 mb-1.5"
                                            >
                                                Locker # (1–100) or Found Item ID
                                            </label>
                                            <div className="relative">
                                                <Archive className="w-4 h-4 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                <input
                                                    id="kiosk-collect-id"
                                                    ref={collectInputRef}
                                                    type="text"
                                                    value={collectIdentifier}
                                                    onChange={(e) => setCollectIdentifier(e.target.value)}
                                                    placeholder="e.g. 14 or FND-A1B2C3"
                                                    autoComplete="off"
                                                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-stone-950 font-mono font-bold text-base text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="kiosk-collect-code"
                                                className="block text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-stone-300 mb-1.5"
                                            >
                                                6-Digit Confirmation Code (from email)
                                            </label>
                                            <div className="relative">
                                                <KeyRound className="w-4 h-4 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                <input
                                                    id="kiosk-collect-code"
                                                    type="text"
                                                    value={collectCode}
                                                    onChange={(e) => setCollectCode(e.target.value)}
                                                    placeholder="e.g. 482910"
                                                    autoComplete="off"
                                                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-stone-950 font-mono font-bold text-lg tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
                                                />
                                            </div>
                                        </div>

                                        {collectError && (
                                            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm font-semibold">
                                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                                <span>{collectError}</span>
                                            </div>
                                        )}

                                        <button
                                            type="submit"
                                            disabled={collectLoading}
                                            className="w-full py-4 rounded-xl bg-[#064E3B] hover:bg-[#053e2f] text-white font-extrabold text-sm sm:text-base transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            {collectLoading ? (
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                            ) : (
                                                <PackageCheck className="w-5 h-5" />
                                            )}
                                            Verify Collection &amp; Free Shelf
                                        </button>
                                    </form>
                                </>
                            )}
                        </div>
                    ) : (
                    <>
                    {/* Found ID Prompt Card */}
                    <div className="bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 rounded-2xl p-6 sm:p-8 shadow-sm">
                        <form onSubmit={handleLookup} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="kiosk-found-id"
                                    className="block text-xs font-extrabold uppercase tracking-widest text-[#064E3B] dark:text-emerald-400 mb-2"
                                >
                                    Enter Found Item ID
                                </label>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <div className="relative flex-1">
                                        <Search className="w-5 h-5 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        <input
                                            id="kiosk-found-id"
                                            ref={inputRef}
                                            type="text"
                                            value={codeInput}
                                            onChange={(e) => setCodeInput(e.target.value)}
                                            placeholder="e.g. FND-A1B2C3 or Report ID"
                                            autoComplete="off"
                                            className="w-full pl-12 pr-4 py-4 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-stone-950 text-base sm:text-lg font-mono font-bold tracking-wider text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#064E3B] uppercase placeholder:normal-case placeholder:font-sans placeholder:font-medium placeholder:tracking-normal placeholder:text-stone-400"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={lookupLoading}
                                        className="px-6 py-4 rounded-xl bg-[#064E3B] hover:bg-[#053e2f] text-white font-bold text-sm sm:text-base transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
                                    >
                                        {lookupLoading ? (
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                        ) : (
                                            <QrCode className="w-5 h-5" />
                                        )}
                                        Find Item
                                    </button>
                                </div>
                            </div>

                            {error && (
                                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm font-semibold">
                                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>{error}</span>
                                </div>
                            )}
                        </form>

                        {!kioskData && (
                            <div className="mt-6 pt-5 border-t border-stone-100 dark:border-stone-800 grid sm:grid-cols-3 gap-3 text-xs">
                                <div className="p-3 rounded-xl bg-[#FAF9F6] dark:bg-stone-800/50 border border-stone-200/70 dark:border-stone-800">
                                    <span className="font-extrabold text-[#064E3B] dark:text-emerald-400 block mb-1">1. Enter ID</span>
                                    <span className="text-stone-600 dark:text-stone-400">Type the Found Item ID shown on your phone or report receipt.</span>
                                </div>
                                <div className="p-3 rounded-xl bg-[#FAF9F6] dark:bg-stone-800/50 border border-stone-200/70 dark:border-stone-800">
                                    <span className="font-extrabold text-[#064E3B] dark:text-emerald-400 block mb-1">2. Print QR Tag</span>
                                    <span className="text-stone-600 dark:text-stone-400">Confirm the assigned shelf number (1–100) and print the sticker.</span>
                                </div>
                                <div className="p-3 rounded-xl bg-[#FAF9F6] dark:bg-stone-800/50 border border-stone-200/70 dark:border-stone-800">
                                    <span className="font-extrabold text-[#064E3B] dark:text-emerald-400 block mb-1">3. Place in Locker</span>
                                    <span className="text-stone-600 dark:text-stone-400">Attach the tag and place the item on that shelf. Matched owners are emailed the shelf # automatically.</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Loaded Found Item + Locker Assignment + Print */}
                    {kioskData && previewReport && (
                        <div className="bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
                            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-stone-100 dark:border-stone-800">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-2">
                                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[#064E3B] dark:text-emerald-400 text-[11px] font-extrabold uppercase tracking-widest">
                                            Found Item Verified
                                        </span>
                                        <span className="px-2.5 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 font-mono text-xs font-bold text-slate-800 dark:text-stone-200">
                                            {kioskData.report.foundCode}
                                        </span>
                                    </div>
                                    <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                                        {kioskData.report.itemName}
                                    </h2>
                                    <p className="text-xs font-semibold text-stone-500 dark:text-stone-400 mt-1">
                                        {[kioskData.report.categoryName, kioskData.report.locationId?.name]
                                            .filter(Boolean)
                                            .join(' · ')}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-bold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    Next Item
                                </button>
                            </div>

                            {/* Locker Shelf Picker (1-100) */}
                            <div className="bg-[#FAF9F6] dark:bg-stone-800/40 border border-stone-200/80 dark:border-stone-800 rounded-xl p-4 sm:p-5 space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div>
                                        <p className="text-xs font-extrabold uppercase tracking-widest text-[#064E3B] dark:text-emerald-400 flex items-center gap-1.5">
                                            <Archive className="w-4 h-4" />
                                            Assign Shelf / Locker (1–{totalLockers})
                                        </p>
                                        <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                                            {totalLockers - occupiedSet.length} of {totalLockers} lockers available
                                            {kioskData.report.lockerNumber
                                                ? ` · Currently saved in Locker #${kioskData.report.lockerNumber}`
                                                : kioskData.suggestedLocker
                                                    ? ` · Next open shelf: #${kioskData.suggestedLocker}`
                                                    : ''}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <label htmlFor="locker-number-input" className="text-xs font-bold text-stone-600 dark:text-stone-300">
                                            Locker #
                                        </label>
                                        <input
                                            id="locker-number-input"
                                            type="number"
                                            min={1}
                                            max={totalLockers}
                                            value={selectedLocker}
                                            onChange={(e) => setSelectedLocker(e.target.value)}
                                            className="w-24 px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-center font-extrabold text-base text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowGrid((v) => !v)}
                                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                                        >
                                            <Grid3X3 className="w-3.5 h-3.5" />
                                            {showGrid ? 'Hide Map' : 'Locker Map'}
                                        </button>
                                    </div>
                                </div>

                                {showGrid && (
                                    <div className="pt-3 border-t border-stone-200/70 dark:border-stone-700">
                                        <div className="grid grid-cols-10 gap-1.5">
                                            {Array.from({ length: totalLockers }, (_, idx) => idx + 1).map((num) => {
                                                const isOccupied = occupiedSet.has(num);
                                                const isSelected = numericSelected === num;
                                                return (
                                                    <button
                                                        key={num}
                                                        type="button"
                                                        disabled={isOccupied}
                                                        onClick={() => setSelectedLocker(String(num))}
                                                        title={isOccupied ? `Locker #${num} occupied` : `Select Locker #${num}`}
                                                        className={`py-1.5 rounded-md text-[11px] font-bold transition-colors ${
                                                            isSelected
                                                                ? 'bg-[#064E3B] text-white ring-2 ring-emerald-400'
                                                                : isOccupied
                                                                    ? 'bg-stone-200 dark:bg-stone-800 text-stone-400 dark:text-stone-600 cursor-not-allowed line-through'
                                                                    : 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-slate-700 dark:text-stone-300 hover:border-[#064E3B] cursor-pointer'
                                                        }`}
                                                    >
                                                        {num}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* QR Tag Preview (Print button handled by primary CTA below) */}
                            <SmartTagCard
                                ref={smartTagRef}
                                report={previewReport}
                                variant="light"
                                title="Printable QR Sticker Preview"
                                description="Confirm the locker shelf above and print this sticker to attach to the item."
                                hidePrintButton
                            />

                            {/* Primary Kiosk Print CTA */}
                            <div className="flex flex-col sm:flex-row gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={handleAssignAndPrint}
                                    disabled={assignLoading || !selectedLocker}
                                    className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-[#064E3B] hover:bg-[#053e2f] text-white font-extrabold text-sm sm:text-base transition-colors disabled:opacity-60 cursor-pointer"
                                >
                                    {assignLoading ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        <Printer className="w-5 h-5" />
                                    )}
                                    {kioskData.report.lockerNumber === numericSelected
                                        ? `Print QR Tag (Locker #${numericSelected})`
                                        : `Save Locker #${selectedLocker || '?'} & Print QR Tag`}
                                </button>

                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="px-5 py-4 rounded-xl border border-stone-300 dark:border-stone-700 font-bold text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <CheckCircle2 className="w-4 h-4 text-[#064E3B] dark:text-emerald-400" />
                                    Done / Clear Screen
                                </button>
                            </div>
                        </div>
                    )}
                    </>
                    )}
                </div>
            </main>
        </div>
    );
};

export default KioskPrint;
