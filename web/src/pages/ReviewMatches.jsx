import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { Loader2, Check, X, ShieldAlert, Cpu, RefreshCw, Image as ImageIcon, Archive } from 'lucide-react';
import toast from 'react-hot-toast';

const BACKEND = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const resolveImageUrl = (url) => {
    if (!url) return null;
    return url.startsWith('http') ? url : `${BACKEND}${url}`;
};

const ReviewMatches = () => {
    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);
    const [rescanning, setRescanning] = useState(false);

    const fetchMatches = async () => {
        try {
            const res = await api.get('/matching/all');
            setMatches(res.data.data);
        } catch (error) {
            toast.error('Failed to load platform matches');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMatches();
    }, []);

    const handleRescan = async () => {
        setRescanning(true);
        try {
            const res = await api.post('/matching/rescan');
            const summary = res.data?.data;
            toast.success(
                `Image & AI scan complete (${summary?.scannedLostReports ?? 0} lost reports scanned).`
            );
            await fetchMatches();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to run image & AI scan');
        } finally {
            setRescanning(false);
        }
    };

    const generateLocalReport = (match) => {
        const hasImageScore =
            (match.lostReportId?.images?.length > 0 && match.foundReportId?.images?.length > 0) ||
            (match.scores?.image ?? 0) > 0;

        const reportContent = `=====================================================
CAMPUS SEARCH AI - OFFICIAL MATCH RESOLUTION REPORT
=====================================================
DATE GENERATED: ${new Date().toLocaleString()}
MATCH ID: ${match._id}
CONFIDENCE SCORE: ${(match.scores.overall * 100).toFixed(2)}%

--- [ LOST ITEM DATA ] ---
Item: ${match.lostReportId?.itemName}
Description: ${match.lostReportId?.description || 'N/A'}
Reporter Email: ${match.lostReportId?.userId?.email || 'N/A'}

--- [ FOUND ITEM DATA ] ---
Item: ${match.foundReportId?.itemName}
Description: ${match.foundReportId?.description || 'N/A'}
Reporter Email: ${match.foundReportId?.userId?.email || 'N/A'}

--- [ TELEMETRY MATCHING SCORES ] ---
Text Similarity: ${(match.scores.text * 100).toFixed(2)}%
Image Similarity (CLIP): ${hasImageScore ? `${((match.scores.image || 0) * 100).toFixed(2)}%` : 'N/A'}
Category Alignment: ${(match.scores.category * 100).toFixed(2)}%
Location Proximity: ${(match.scores.location * 100).toFixed(2)}%
Temporal Relevance: ${(match.scores.time * 100).toFixed(2)}%

STATUS: CONFIRMED EXTERNALLY.
Both parties have been notified via secure email dispatch.
=====================================================`;

        const blob = new Blob([reportContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `CampusSearchAI_MatchReport_${match._id.slice(-6)}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleReview = async (match, status) => {
        setActionLoading(match._id);
        try {
            const res = await api.patch(`/matching/${match._id}`, { status });
            toast.success(`Match successfully ${status}`);

            if (status === 'confirmed') {
                generateLocalReport(res.data.data);
                toast.success('Detailed Official Report has been saved to your device!');
            }

            fetchMatches();
        } catch (error) {
            toast.error(`Failed to ${status} match`);
        } finally {
            setActionLoading(null);
        }
    };

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-[#064E3B]" />
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto pb-12 font-sans pt-4">
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-5 transition-colors"
            >
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#E6EFEA] dark:bg-emerald-950/40 rounded-xl border border-emerald-900/10 dark:border-emerald-800/40">
                        <ShieldAlert className="w-7 h-7 text-[#064E3B] dark:text-emerald-400" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                            Review AI Matches
                        </h1>
                        <p className="text-stone-600 dark:text-stone-400 font-medium text-sm mt-1">
                            Evaluate multimodal semantic and CLIP visual image matches.
                        </p>
                    </div>
                </div>

                <button
                    onClick={handleRescan}
                    disabled={rescanning}
                    className="inline-flex items-center justify-center gap-2 bg-[#064E3B] hover:bg-[#053e2f] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors disabled:opacity-60 cursor-pointer shrink-0"
                >
                    <RefreshCw className={`w-4 h-4 ${rescanning ? 'animate-spin' : ''}`} />
                    {rescanning ? 'Running Image & AI Scan...' : 'Run Image & AI Scan'}
                </button>
            </motion.div>

            {matches.length === 0 ? (
                <div className="bg-white dark:bg-stone-900/40 p-16 text-center rounded-2xl border border-stone-200 dark:border-stone-800 border-dashed">
                    <p className="text-stone-500 dark:text-stone-400 font-bold uppercase tracking-widest text-sm">
                        No matches pending review.
                    </p>
                </div>
            ) : (
                <div className="grid gap-6">
                    {matches.map((match, idx) => {
                        const lostImage = resolveImageUrl(match.lostReportId?.images?.[0]?.url);
                        const foundImage = resolveImageUrl(match.foundReportId?.images?.[0]?.url);
                        const imageScore = match.scores?.image ?? 0;
                        const hasImageAuth = Boolean(lostImage && foundImage) || imageScore > 0;

                        return (
                            <motion.div
                                key={match._id}
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.04 }}
                                className="bg-white dark:bg-stone-900 rounded-2xl p-6 sm:p-7 border border-stone-200/80 dark:border-stone-800 relative overflow-hidden transition-colors"
                            >
                                <div className="absolute top-0 left-0 bottom-0 w-1 bg-[#064E3B]" />

                                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 pb-5 border-b border-stone-100 dark:border-stone-800 gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-[#E6EFEA] dark:bg-emerald-950/40 border border-emerald-900/10 dark:border-emerald-800/40 p-2 rounded-lg">
                                            <Cpu className="w-5 h-5 text-[#064E3B] dark:text-emerald-400" />
                                        </div>
                                        <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                            AI Confidence:{' '}
                                            <span className="text-[#064E3B] dark:text-emerald-400 font-black tabular-nums">
                                                {(match.scores.overall * 100).toFixed(0)}%
                                            </span>
                                        </h3>
                                    </div>

                                    {match.status === 'potential' || match.status === 'reviewed' ? (
                                        <div className="flex gap-3">
                                            <button
                                                disabled={actionLoading === match._id}
                                                onClick={() => handleReview(match, 'confirmed')}
                                                className="flex items-center gap-1.5 bg-white dark:bg-stone-800 border border-emerald-600/40 text-[#064E3B] dark:text-emerald-400 hover:bg-[#E6EFEA] dark:hover:bg-emerald-950/40 px-4 py-2 rounded-xl text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
                                            >
                                                {actionLoading === match._id ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <Check className="w-4 h-4" />
                                                )}
                                                Confirm
                                            </button>
                                            <button
                                                disabled={actionLoading === match._id}
                                                onClick={() => handleReview(match, 'rejected')}
                                                className="flex items-center gap-1.5 bg-white dark:bg-stone-800 border border-rose-500/40 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-4 py-2 rounded-xl text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
                                            >
                                                {actionLoading === match._id ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <X className="w-4 h-4" />
                                                )}
                                                Reject
                                            </button>
                                        </div>
                                    ) : (
                                        <span
                                            className={`px-4 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-widest ${
                                                match.status === 'confirmed'
                                                    ? 'bg-[#E6EFEA] dark:bg-emerald-950/40 text-[#064E3B] dark:text-emerald-400 border border-emerald-900/15 dark:border-emerald-800'
                                                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                                            }`}
                                        >
                                            {match.status}
                                        </span>
                                    )}
                                </div>

                                <div className="grid md:grid-cols-2 gap-5 relative">
                                    {/* Lost Record */}
                                    <div className="bg-[#FAF9F6] dark:bg-stone-800/50 p-5 rounded-xl border border-stone-200/80 dark:border-stone-800 flex flex-col gap-3">
                                        <span className="text-[10px] font-black text-amber-700 dark:text-amber-400 uppercase tracking-widest flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full bg-amber-500" /> Lost Record
                                        </span>
                                        <div className="flex items-start gap-4">
                                            {lostImage ? (
                                                <img
                                                    src={lostImage}
                                                    alt={match.lostReportId?.itemName || 'Lost item'}
                                                    className="w-20 h-20 rounded-xl object-cover border border-stone-200 dark:border-stone-700 shrink-0 bg-white"
                                                />
                                            ) : (
                                                <div className="w-20 h-20 rounded-xl border border-dashed border-stone-300 dark:border-stone-700 flex items-center justify-center text-stone-400 shrink-0 bg-white dark:bg-stone-900">
                                                    <ImageIcon className="w-5 h-5" />
                                                </div>
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <p className="font-bold text-slate-900 dark:text-white text-lg mb-1.5 truncate">
                                                    {match.lostReportId?.itemName || 'Unknown Item'}
                                                </p>
                                                <p className="text-sm text-stone-600 dark:text-stone-300 font-medium leading-relaxed bg-white dark:bg-stone-900 p-3 border border-stone-200/70 dark:border-stone-800 rounded-lg">
                                                    &ldquo;{match.lostReportId?.description}&rdquo;
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Found Record */}
                                    <div className="bg-[#FAF9F6] dark:bg-stone-800/50 p-5 rounded-xl border border-stone-200/80 dark:border-stone-800 flex flex-col gap-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                                                <span className="w-2 h-2 rounded-full bg-emerald-600" /> Found Record
                                            </span>
                                            {match.foundReportId?.lockerNumber && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6EFEA] dark:bg-emerald-950/60 text-[#064E3B] dark:text-emerald-300 text-[10px] font-extrabold">
                                                    <Archive className="w-3 h-3" /> Locker #{match.foundReportId.lockerNumber}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-start gap-4">
                                            {foundImage ? (
                                                <img
                                                    src={foundImage}
                                                    alt={match.foundReportId?.itemName || 'Found item'}
                                                    className="w-20 h-20 rounded-xl object-cover border border-stone-200 dark:border-stone-700 shrink-0 bg-white"
                                                />
                                            ) : (
                                                <div className="w-20 h-20 rounded-xl border border-dashed border-stone-300 dark:border-stone-700 flex items-center justify-center text-stone-400 shrink-0 bg-white dark:bg-stone-900">
                                                    <ImageIcon className="w-5 h-5" />
                                                </div>
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <p className="font-bold text-slate-900 dark:text-white text-lg mb-1.5 truncate">
                                                    {match.foundReportId?.itemName || 'Unknown Item'}
                                                </p>
                                                <p className="text-sm text-stone-600 dark:text-stone-300 font-medium leading-relaxed bg-white dark:bg-stone-900 p-3 border border-stone-200/70 dark:border-stone-800 rounded-lg">
                                                    &ldquo;{match.foundReportId?.description}&rdquo;
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-6 grid grid-cols-2 lg:grid-cols-5 gap-3">
                                    <div className="text-center p-4 bg-[#FAF9F6] dark:bg-stone-800/50 border border-stone-200/80 dark:border-stone-800 rounded-xl">
                                        <p className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-widest mb-1">
                                            Text Sync
                                        </p>
                                        <p className="font-black text-xl text-slate-900 dark:text-white tabular-nums">
                                            {(match.scores.text * 100).toFixed(0)}%
                                        </p>
                                    </div>
                                    <div className="text-center p-4 bg-[#FAF9F6] dark:bg-stone-800/50 border border-stone-200/80 dark:border-stone-800 rounded-xl">
                                        <p className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-widest mb-1">
                                            Category
                                        </p>
                                        <p className="font-black text-xl text-slate-900 dark:text-white tabular-nums">
                                            {(match.scores.category * 100).toFixed(0)}%
                                        </p>
                                    </div>
                                    <div className="text-center p-4 bg-[#FAF9F6] dark:bg-stone-800/50 border border-stone-200/80 dark:border-stone-800 rounded-xl">
                                        <p className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-widest mb-1">
                                            Location
                                        </p>
                                        <p className="font-black text-xl text-slate-900 dark:text-white tabular-nums">
                                            {(match.scores.location * 100).toFixed(0)}%
                                        </p>
                                    </div>
                                    <div className="text-center p-4 bg-[#FAF9F6] dark:bg-stone-800/50 border border-stone-200/80 dark:border-stone-800 rounded-xl">
                                        <p className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-widest mb-1">
                                            Time Prox
                                        </p>
                                        <p className="font-black text-xl text-slate-900 dark:text-white tabular-nums">
                                            {(match.scores.time * 100).toFixed(0)}%
                                        </p>
                                    </div>
                                    <div
                                        className={`text-center p-4 border rounded-xl ${
                                            hasImageAuth
                                                ? 'bg-[#E6EFEA]/60 dark:bg-emerald-950/30 border-emerald-900/15 dark:border-emerald-800/50'
                                                : 'bg-[#FAF9F6] dark:bg-stone-800/50 border-stone-200/80 dark:border-stone-800 opacity-60'
                                        }`}
                                    >
                                        <p className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-widest mb-1">
                                            Image Auth
                                        </p>
                                        <p
                                            className={`font-black text-xl tabular-nums ${
                                                hasImageAuth
                                                    ? 'text-[#064E3B] dark:text-emerald-400'
                                                    : 'text-stone-500 dark:text-stone-400'
                                            }`}
                                        >
                                            {hasImageAuth ? `${(imageScore * 100).toFixed(0)}%` : 'N/A'}
                                        </p>
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default ReviewMatches;
