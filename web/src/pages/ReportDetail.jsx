import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../api/axios';
import {
    Loader2, ArrowLeft, MapPin, Tag, Calendar, Clock,
    FileText, AlertCircle, Image as ImageIcon, Search, ShieldCheck, Archive
} from 'lucide-react';
import SmartTagCard from '../components/ui/SmartTagCard';
import { getFoundCode } from '../utils/smartTag';

const BACKEND = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const ReportDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeImg, setActiveImg] = useState(0);

    useEffect(() => {
        const fetchReport = async () => {
            try {
                setLoading(true);
                setError('');
                const res = await api.get(`/reports/${id}`);
                setReport(res.data.data.report);
            } catch (err) {
                setError(err.response?.data?.message || 'Report not found or inaccessible.');
            } finally {
                setLoading(false);
            }
        };
        if (id) fetchReport();
    }, [id]);

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center bg-slate-50 dark:bg-stone-950">
                <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
            </div>
        );
    }

    if (error || !report) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center bg-slate-50 dark:bg-stone-950 px-4 text-center">
                <AlertCircle className="w-12 h-12 text-rose-500 mb-4" />
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Report Unavailable</h1>
                <p className="text-slate-500 dark:text-stone-400 mb-6 max-w-md">{error}</p>
                <Link to="/wall" className="px-5 py-2.5 rounded-xl bg-primary-600 text-white font-bold text-sm hover:bg-primary-700 transition-colors">
                    Browse Public Wall
                </Link>
            </div>
        );
    }

    const images = report.images || [];
    const isLost = report.type === 'lost';

    return (
        <div className="bg-slate-50 dark:bg-stone-950 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
            <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-3xl mx-auto"
            >
                <button
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-stone-400 hover:text-primary-600 dark:hover:text-white mb-6 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" /> Back
                </button>

                <div className="bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 rounded-2xl shadow-sm overflow-hidden">
                    <div className={`p-6 sm:p-8 border-b border-slate-100 dark:border-stone-800 ${isLost ? 'bg-amber-50 dark:bg-amber-950/20' : 'bg-emerald-50 dark:bg-emerald-950/20'}`}>
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                            <span className={`inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest px-3 py-1 rounded-md border ${isLost
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50'
                                : 'bg-emerald-100 dark:bg-emerald-950/60 text-green-700 dark:text-emerald-400 border-green-200 dark:border-emerald-800/50'
                                }`}>
                                {isLost ? <Search className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                                {report.type}
                            </span>
                            <span className="text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-300">
                                {report.status}
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">{report.itemName}</h1>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5">
                            {!isLost && (
                                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-white dark:bg-stone-800 border border-emerald-200 dark:border-emerald-800 text-[#064E3B] dark:text-emerald-300">
                                    Found ID: {getFoundCode(report)}
                                </span>
                            )}
                            {!isLost && report.lockerNumber && (
                                <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-[#E6EFEA] dark:bg-emerald-950/60 text-[#064E3B] dark:text-emerald-300 border border-emerald-900/15 dark:border-emerald-800 inline-flex items-center gap-1">
                                    <Archive className="w-3.5 h-3.5" /> Shelf / Locker #{report.lockerNumber}
                                </span>
                            )}
                            <p className="text-xs text-slate-500 dark:text-stone-400 font-mono">Case ID: {report._id}</p>
                        </div>
                    </div>

                    <div className="p-6 sm:p-8 space-y-6">
                        {images.length > 0 ? (
                            <div>
                                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-stone-700 aspect-video bg-slate-100 dark:bg-stone-800">
                                    <img
                                        src={`${BACKEND}${images[activeImg]?.url}`}
                                        alt={images[activeImg]?.originalName || report.itemName}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                {images.length > 1 && (
                                    <div className="flex gap-2 mt-3">
                                        {images.map((img, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => setActiveImg(idx)}
                                                className={`w-16 h-16 rounded-lg border-2 overflow-hidden ${idx === activeImg ? 'border-primary-500' : 'border-slate-200 dark:border-stone-700 opacity-60'}`}
                                            >
                                                <img src={`${BACKEND}${img.url}`} alt="" className="w-full h-full object-cover" />
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="flex items-center justify-center gap-2 py-8 bg-slate-50 dark:bg-stone-800/40 rounded-xl border border-dashed border-slate-200 dark:border-stone-700">
                                <ImageIcon className="w-5 h-5 text-slate-400" />
                                <span className="text-xs font-semibold text-slate-500">No photos attached</span>
                            </div>
                        )}

                        <div>
                            <p className="text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5" /> Description
                            </p>
                            <p className="text-sm text-slate-700 dark:text-stone-300 leading-relaxed bg-slate-50 dark:bg-stone-800/50 rounded-xl p-4 border border-slate-100 dark:border-stone-800">
                                {report.description}
                            </p>
                        </div>

                        {report.identifyingCharacteristics?.length > 0 && (
                            <div>
                                <p className="text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
                                    <AlertCircle className="w-3.5 h-3.5" /> Identifying Characteristics
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {report.identifyingCharacteristics.map((c, i) => (
                                        <span key={i} className="text-xs font-semibold bg-primary-50 dark:bg-stone-800 text-primary-700 dark:text-primary-300 border border-primary-100 dark:border-stone-700 px-3 py-1 rounded-full">
                                            {c}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="grid sm:grid-cols-2 gap-3">
                            <div className="bg-slate-50 dark:bg-stone-800/50 rounded-xl p-3.5 border border-slate-100 dark:border-stone-800">
                                <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-1 flex items-center gap-1"><Tag className="w-3 h-3" /> Category</p>
                                <p className="text-sm font-bold text-slate-800 dark:text-white">{report.categoryId?.name || '—'}</p>
                            </div>
                            <div className="bg-slate-50 dark:bg-stone-800/50 rounded-xl p-3.5 border border-slate-100 dark:border-stone-800">
                                <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-1 flex items-center gap-1"><MapPin className="w-3 h-3" /> Location</p>
                                <p className="text-sm font-bold text-slate-800 dark:text-white">{[report.locationId?.name, report.locationId?.building].filter(Boolean).join(' · ') || '—'}</p>
                            </div>
                            <div className="bg-slate-50 dark:bg-stone-800/50 rounded-xl p-3.5 border border-slate-100 dark:border-stone-800">
                                <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" /> Date</p>
                                <p className="text-sm font-bold text-slate-800 dark:text-white">
                                    {report.date ? new Date(report.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                                </p>
                            </div>
                            <div className="bg-slate-50 dark:bg-stone-800/50 rounded-xl p-3.5 border border-slate-100 dark:border-stone-800">
                                <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-1 flex items-center gap-1"><Clock className="w-3 h-3" /> Time</p>
                                <p className="text-sm font-bold text-slate-800 dark:text-white">{report.time || 'Not specified'}</p>
                            </div>
                        </div>

                        <SmartTagCard
                            report={report}
                            variant="light"
                            title="Smart Tag"
                            description="Scan this tag with the Campus Search AI mobile app or camera to open this found item report directly."
                        />
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default ReportDetail;
