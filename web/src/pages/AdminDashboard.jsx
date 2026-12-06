import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { Loader2, Users, FileText, Target, Bot, MapPin, ChevronDown, Rocket, Database, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import { MapContainer, TileLayer, CircleMarker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const AdminDashboard = () => {
    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const response = await api.get('/admin/dashboard');
                setDashboardData(response.data.data.stats);
            } catch (error) {
                console.error("Failed to load admin stats", error);
                // Fallback for visual testing if API fails
                setDashboardData({
                    users: { total: 10, active: 9 },
                    reports: {
                        total: 13, active: 13, recoveryRate: 200, resolved: 10,
                        byTime: [
                            { date: '2026-09-22', count: 0 }, { date: '2026-09-23', count: 1.5 }, { date: '2026-09-24', count: 3.25 },
                            { date: '2026-09-25', count: 2 }, { date: '2026-09-26', count: 1.5 }, { date: '2026-09-27', count: 1.75 },
                            { date: '2026-09-28', count: 2 }
                        ],
                        byCategory: [
                            { name: 'Theft', count: 4 }, { name: 'Harassment', count: 4 }, { name: 'Lost Item', count: 2 },
                            { name: 'Vandalism', count: 3 }, { name: 'Fraud', count: 2 }, { name: 'Others', count: 1 }
                        ],
                        byLocation: [
                            { name: 'Library', count: 5 }, { name: 'Cafeteria', count: 3 }, { name: 'Dorms', count: 2 }
                        ]
                    },
                    matches: { successRate: 92.3, confirmed: 12, potential: 13, rejected: 1 }
                });
            } finally {
                setLoading(false);
            }
        };
        fetchDashboardData();
    }, []);

    if (loading) return (
        <div className="min-h-[60vh] flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
        </div>
    );
    if (!dashboardData) return null;

    const { users, reports, matches } = dashboardData;

    // Custom colors for categories
    const categoryColors = ['#3b82f6', '#f472b6', '#a855f7', '#22c55e', '#14b8a6', '#f59e0b'];

    const geoPoints = Array.isArray(reports?.geoPoints) ? reports.geoPoints : [];
    const campusCenter = geoPoints.length > 0
        ? [geoPoints[0].lat, geoPoints[0].lng]
        : [26.1445, 91.7362];
    const heatmapPoints = geoPoints.map((pt) => ({
        lat: pt.lat,
        lng: pt.lng,
        intensity: 18,
        color: pt.type === 'lost' ? '#ef4444' : '#22c55e',
    }));

    const resolvedCount = reports.resolved ?? 0;
    const pendingCount = matches.potential ?? 0;
    const rejectedCount = matches.rejected ?? 0;
    const totalCases = resolvedCount + pendingCount + rejectedCount;
    const pct = (val) => (totalCases > 0 ? ((val / totalCases) * 100).toFixed(1) : '0.0');

    const pieData = [
        { name: 'Resolved', value: resolvedCount, color: '#10b981' },
        { name: 'Pending', value: pendingCount, color: '#f59e0b' },
        { name: 'False Positive', value: rejectedCount, color: '#0ea5e9' }
    ];

    return (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="pb-12 text-slate-800 dark:text-stone-100 font-sans mx-auto space-y-6 max-w-[1400px]">

            {/* Custom Banner Header */}
            <div className="relative rounded-3xl bg-white dark:bg-stone-900 p-8 mb-6 border border-slate-100 dark:border-stone-800 shadow-[0_8px_30px_rgb(0,0,0,0.03)] overflow-hidden flex flex-col md:flex-row justify-between items-center group transition-colors duration-200">
                {/* Decorative BG Elements */}
                <div className="absolute inset-0 z-0 bg-gradient-to-r from-blue-50/50 via-purple-50/20 to-rose-50/10 dark:from-indigo-950/20 dark:via-purple-950/10 dark:to-transparent"></div>
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-indigo-300/20 via-purple-300/10 to-transparent dark:from-indigo-900/10 dark:via-purple-900/5 rounded-full blur-3xl -translate-y-32 translate-x-32 z-0"></div>
                <div className="absolute bottom-0 left-20 w-80 h-80 bg-gradient-to-tr from-cyan-200/20 to-transparent dark:from-cyan-900/10 rounded-full blur-2xl translate-y-32 z-0"></div>

                <div className="relative z-10 space-y-4 w-full md:w-[55%]">
                    <div className="text-xs font-bold text-slate-400 dark:text-stone-500 uppercase tracking-widest flex items-center gap-2">
                        <span>Admin Portal</span> <span className="text-slate-300 dark:text-stone-700">/</span> <span className="text-primary-600 dark:text-primary-400">Analytics</span>
                    </div>
                    <div>
                        <h1 className="text-4xl md:text-[42px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.1]">
                            System <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400">Analytics</span>
                        </h1>
                        <p className="text-slate-500 dark:text-stone-400 font-semibold text-sm md:text-[15px] mt-2">
                            Campus-wide aggregated metrics, automated matching telemetry, and recovery analytics.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-3 shrink-0">
                        <Link to="/admin/users" className="bg-white dark:bg-stone-800 text-slate-700 dark:text-stone-200 text-sm font-bold px-5 py-2.5 rounded-2xl shadow-sm border border-slate-200 dark:border-stone-700 hover:bg-slate-50 dark:hover:bg-stone-750 transition-all flex items-center gap-2">
                            <Users className="w-4 h-4 text-slate-400 dark:text-stone-400" /> Manage Users
                        </Link>
                        <Link to="/admin/matches" className="bg-slate-900 dark:bg-primary-600 text-white text-sm font-bold px-5 py-2.5 rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:bg-slate-800 dark:hover:bg-primary-500 transition-all flex items-center gap-2">
                            <Bot className="w-4 h-4 text-blue-300 dark:text-white" /> Review AI Matches
                        </Link>
                    </div>
                </div>

                {/* Right Illustration Area */}
                <div className="hidden md:flex relative z-10 w-[45%] justify-end items-center pointer-events-none mt-8 md:mt-0 right-4 h-48">
                    <div className="relative w-full max-w-[320px] h-full">
                        <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }} className="absolute z-20 top-0 right-4 bg-white/90 dark:bg-stone-800/90 backdrop-blur-md p-4 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-stone-950/40 border border-white/80 dark:border-stone-700 w-48">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-950/60 flex items-center justify-center"><Target className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={3} /></div>
                                <div className="h-1.5 w-12 bg-slate-200 dark:bg-stone-700 rounded-full"></div>
                            </div>
                            <div className="h-10 w-full bg-slate-50 dark:bg-stone-900 rounded-xl overflow-hidden flex items-end justify-between px-1.5 gap-1.5 pt-2 border border-slate-100 dark:border-stone-800">
                                <div className="w-full bg-blue-400 rounded-t-sm h-[30%]"></div>
                                <div className="w-full bg-purple-400 rounded-t-sm h-[60%]"></div>
                                <div className="w-full bg-rose-400 rounded-t-sm h-[45%]"></div>
                                <div className="w-full bg-indigo-500 rounded-t-sm h-[85%]"></div>
                            </div>
                        </motion.div>

                        <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }} className="absolute z-10 bottom-2 left-0 bg-white/95 dark:bg-stone-800/95 backdrop-blur-md px-5 py-3.5 rounded-2xl shadow-xl shadow-indigo-100/40 dark:shadow-stone-950/30 border border-white dark:border-stone-700 flex flex-col gap-1 w-44">
                            <span className="text-[10px] font-black text-indigo-900/60 dark:text-indigo-300/80 uppercase tracking-widest leading-tight">Keep Campus Safer</span>
                            <div className="flex gap-1.5 mt-2">
                                <div className="w-2.5 h-2.5 rounded-full bg-rose-400 shadow-sm"></div>
                                <div className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-sm"></div>
                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm"></div>
                            </div>
                        </motion.div>

                        {/* Rocket Icon Container */}
                        <motion.div animate={{ y: [0, -12, 0], x: [0, 4, 0] }} transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }} className="absolute z-30 top-1/2 left-1/2 -translate-x-[20%] -translate-y-1/2 w-[88px] h-[88px] bg-gradient-to-tr from-blue-500 via-indigo-500 to-purple-500 rounded-full flex items-center justify-center shadow-[0_12px_30px_rgba(99,102,241,0.4)] border-[5px] border-white dark:border-stone-800 backdrop-blur-sm">
                            <Rocket className="w-10 h-10 text-white translate-x-[2px] -translate-y-[2px]" />
                        </motion.div>
                    </div>
                </div>
            </div>

            {/* KPI Cards Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                <KPICard
                    title="Total Registered Users"
                    value={users?.total ?? 0}
                    activeText={`${users?.active ?? 0} ACTIVE`}
                    icon={<Users className="w-5 h-5 text-blue-500 dark:text-blue-400" />}
                    color="bg-blue-50 dark:bg-blue-950/40"
                />
                <KPICard
                    title="Total Reports"
                    value={reports?.total ?? 0}
                    activeText={`${reports?.active ?? 0} ACTIVE`}
                    icon={<FileText className="w-5 h-5 text-purple-500 dark:text-purple-400" />}
                    color="bg-purple-50 dark:bg-purple-950/40"
                />
                <KPICard
                    title="Recovery Rate"
                    value={`${reports?.recoveryRate ?? 0}%`}
                    activeText={`${resolvedCount} RESOLVED`}
                    icon={<Target className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />}
                    color="bg-emerald-50 dark:bg-emerald-950/40"
                />
                <KPICard
                    title="Match Engine Success"
                    value={`${matches?.successRate ?? 0}%`}
                    activeText={`${matches?.confirmed ?? 0} CONFIRMED`}
                    icon={<Bot className="w-5 h-5 text-amber-500 dark:text-amber-400" />}
                    color="bg-amber-50 dark:bg-amber-950/40"
                />
            </div>

            {/* Charts Grid */}
            <div className="grid md:grid-cols-3 gap-6">

                {/* Incident Volume Line Chart */}
                <div className="md:col-span-2 bg-white dark:bg-stone-900 rounded-3xl border border-slate-100 dark:border-stone-800 p-6 flex flex-col shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] h-[350px] transition-colors duration-200">
                    <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            <h3 className="text-lg font-bold text-slate-800 dark:text-white">Incident Volume (14 Days)</h3>
                        </div>
                        <button className="text-xs font-semibold text-slate-500 dark:text-stone-400 bg-slate-50 dark:bg-stone-800 hover:bg-slate-100 dark:hover:bg-stone-750 flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-stone-700 transition-colors">
                            Last 14 Days <ChevronDown className="w-3 h-3" />
                        </button>
                    </div>
                    <div className="flex-1 w-full min-h-0 relative -ml-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={reports.byTime} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.4} vertical={false} />
                                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickMargin={10} minTickGap={20} />
                                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickMargin={10} width={40} />
                                <RechartsTooltip
                                    contentStyle={{ backgroundColor: '#09090b', borderRadius: '12px', borderColor: '#27272a', color: '#fafafa', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.3)' }}
                                    itemStyle={{ color: '#60a5fa', fontWeight: 'bold' }}
                                    formatter={(value) => [`${value} Incidents`]}
                                    labelStyle={{ color: '#a1a1aa', marginBottom: '4px' }}
                                />
                                <Area type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" activeDot={{ r: 6, strokeWidth: 0, fill: '#3b82f6' }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Match Resolution Target */}
                <div className="bg-white dark:bg-stone-900 rounded-3xl border border-slate-100 dark:border-stone-800 p-6 flex flex-col shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] h-[350px] transition-colors duration-200">
                    <div className="flex items-center gap-2 mb-2">
                        <Target className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                        <h3 className="text-lg font-bold text-slate-800 dark:text-white">Match Resolution Target</h3>
                    </div>
                    <div className="flex-1 relative flex flex-row items-center justify-between pb-4">
                        <div className="relative h-[200px] w-1/2 ml-2">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={pieData}
                                        innerRadius={68}
                                        outerRadius={90}
                                        paddingAngle={5}
                                        dataKey="value"
                                        stroke="none"
                                        cornerRadius={4}
                                    >
                                        {pieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            {/* Inner Circle Label Text */}
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-1">
                                <span className="text-[40px] font-black text-slate-800 dark:text-white leading-none tracking-tighter">
                                    {totalCases}
                                </span>
                                <span className="text-[9px] font-extrabold tracking-[0.2em] text-slate-400 dark:text-stone-500 mt-1 uppercase">Total Cases</span>
                            </div>
                        </div>

                        {/* Custom Legend */}
                        <div className="w-[45%] flex flex-col justify-center gap-4 text-[13px] font-bold shrink-0 pl-2">
                            <div className="flex flex-col gap-1">
                                <span className="flex items-center gap-2 text-slate-700 dark:text-stone-200">
                                    <span className="w-3 h-3 rounded-full bg-emerald-500 block shadow-[0_0_8px_rgba(16,185,129,0.4)]"></span> {resolvedCount} Resolved
                                </span>
                                <span className="text-slate-400 dark:text-stone-500 ml-5 font-semibold text-[11px]">[ {pct(resolvedCount)}% ]</span>
                            </div>
                            <div className="flex flex-col gap-1">
                                <span className="flex items-center gap-2 text-slate-700 dark:text-stone-200">
                                    <span className="w-3 h-3 rounded-full bg-amber-500 block shadow-[0_0_8px_rgba(245,158,11,0.4)]"></span> {pendingCount} Pending
                                </span>
                                <span className="text-slate-400 dark:text-stone-500 ml-5 font-semibold text-[11px]">[ {pct(pendingCount)}% ]</span>
                            </div>
                            <div className="flex flex-col gap-1">
                                <span className="flex items-center gap-2 text-slate-700 dark:text-stone-200">
                                    <span className="w-3 h-3 rounded-full bg-sky-500 block shadow-[0_0_8px_rgba(14,165,233,0.4)]"></span> {rejectedCount} Rejected
                                </span>
                                <span className="text-slate-400 dark:text-stone-500 ml-5 font-semibold text-[11px]">[ {pct(rejectedCount)}% ]</span>
                            </div>
                        </div>
                    </div>
                </div>

            </div>

            {/* Bottom Charts Row */}
            <div className="grid md:grid-cols-2 gap-6">

                {/* Incident Clusters Bar Chart */}
                <div className="bg-white dark:bg-stone-900 rounded-3xl border border-slate-100 dark:border-stone-800 p-6 flex flex-col shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] h-[320px] transition-colors duration-200">
                    <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center gap-2">
                            <Database className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                            <h3 className="text-lg font-bold text-slate-800 dark:text-white">Incident Clusters (Category)</h3>
                        </div>
                        <button className="text-xs font-semibold text-slate-500 dark:text-stone-400 bg-slate-50 dark:bg-stone-800 hover:bg-slate-100 dark:hover:bg-stone-750 flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-stone-700 transition-colors">
                            All Categories <ChevronDown className="w-3 h-3" />
                        </button>
                    </div>
                    <div className="flex-1 w-full min-h-0 -ml-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={reports.byCategory} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.4} vertical={false} />
                                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickMargin={10} />
                                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickMargin={10} width={40} />
                                <RechartsTooltip
                                    contentStyle={{ backgroundColor: '#09090b', borderRadius: '12px', borderColor: '#27272a', color: '#fafafa' }}
                                    cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                                />
                                <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={32}>
                                    {reports.byCategory?.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={categoryColors[index % categoryColors.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Spatial Heatmap */}
                <div className="bg-white dark:bg-stone-900 rounded-3xl border border-slate-100 dark:border-stone-800 p-6 flex flex-col shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] h-[320px] transition-colors duration-200">
                    <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-rose-500" />
                            <h3 className="text-lg font-bold text-slate-800 dark:text-white">Spatial Heatmap (Location)</h3>
                        </div>
                        <button className="text-xs font-semibold text-slate-500 dark:text-stone-400 bg-slate-50 dark:bg-stone-800 hover:bg-slate-100 dark:hover:bg-stone-750 flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-stone-700 transition-colors">
                            All Locations <ChevronDown className="w-3 h-3" />
                        </button>
                    </div>
                    <div className="flex-1 w-full rounded-2xl overflow-hidden relative border border-slate-100 dark:border-stone-800">
                        {/* Leaflet Map with night filter in dark mode */}
                        <div className="absolute inset-0 z-0 dark:brightness-75 dark:contrast-125 dark:invert-[0.9] dark:hue-rotate-180">
                            <MapContainer center={campusCenter} zoom={15} style={{ height: "100%", width: "100%" }} zoomControl={false} dragging={false} scrollWheelZoom={false}>
                                <TileLayer
                                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                                    attribution=""
                                />
                                {heatmapPoints.map((pt, i) => (
                                    <CircleMarker
                                        key={i}
                                        center={[pt.lat, pt.lng]}
                                        radius={pt.intensity}
                                        pathOptions={{ fillColor: pt.color, color: pt.color, fillOpacity: 0.4, weight: 0 }}
                                    >
                                        <CircleMarker center={[pt.lat, pt.lng]} radius={pt.intensity / 3} pathOptions={{ fillColor: pt.color, color: 'transparent', fillOpacity: 0.8 }} />
                                    </CircleMarker>
                                ))}
                            </MapContainer>
                        </div>

                        {/* Overlay Legend */}
                        <div className="absolute bottom-4 right-4 z-10 bg-white/90 dark:bg-stone-900/90 backdrop-blur text-xs font-bold px-3 py-2 rounded-xl shadow-lg border border-slate-200 dark:border-stone-700 text-slate-800 dark:text-stone-200 flex flex-col gap-1.5 pointer-events-none">
                            {heatmapPoints.length === 0 ? (
                                <span className="text-slate-500 dark:text-stone-400">No GPS-tagged reports yet</span>
                            ) : (
                                <>
                                    <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-rose-500 block shadow-[0_0_8px_rgba(244,63,94,0.8)]"></span> Lost Reports</div>
                                    <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block shadow-[0_0_8px_rgba(34,197,94,0.8)]"></span> Found Reports</div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

            </div>

        </motion.div>
    );
};

// Reusable KPI Card Component with dark mode compatibility
const KPICard = ({ title, value, activeText, badge, badgeType, icon, color }) => (
    <div className="bg-white dark:bg-stone-900 rounded-3xl border border-slate-100 dark:border-stone-800 p-5 pl-6 relative overflow-hidden group shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] hover:shadow-md transition-all duration-200">

        {/* Top Header Row */}
        <div className="flex justify-between items-start mb-4">
            <h4 className="text-[13px] font-bold text-slate-500 dark:text-stone-400">{title}</h4>
            <div className={`p-2.5 rounded-2xl ${color}`}>
                {icon}
            </div>
        </div>

        {/* Value and Active Subtext */}
        <div className="flex flex-col mt-2">
            <div className="flex items-center gap-3">
                <h2 className="text-[36px] sm:text-[40px] font-black text-slate-800 dark:text-white tracking-tighter leading-none">{value}</h2>
                {badge && (
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${badgeType === 'positive' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'}`}>
                        {badge}
                    </span>
                )}
            </div>

            <p className="text-[12px] text-slate-400 dark:text-stone-500 font-extrabold tracking-widest mt-2 uppercase">
                {activeText && <><span className="text-slate-500 dark:text-stone-400">{activeText.split(' ')[0]}</span> {activeText.split(' ').slice(1).join(' ')}</>}
            </p>

            {/* Subtle graph decoration in bg */}
            <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-stone-800/20 dark:to-stone-800/5 rounded-full blur-2xl z-0 pointer-events-none opacity-60 group-hover:scale-125 transition-transform duration-500" />
        </div>

    </div>
);

export default AdminDashboard;
