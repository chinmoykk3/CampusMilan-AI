import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import {
    Loader2,
    Users,
    FileText,
    Target,
    Bot,
    MapPin,
    Sparkles,
    Database,
    TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as RechartsTooltip,
    ResponsiveContainer,
    AreaChart,
    Area,
    PieChart,
    Pie,
    Cell,
    LabelList,
} from 'recharts';
import { MapContainer, TileLayer, CircleMarker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const FOREST_GREEN = '#064E3B';
const RESOLVED_GREEN = '#15803D';
const PENDING_AMBER = '#D97706';
const REJECTED_GRAY = '#6B7280';

const AdminDashboard = () => {
    const [dashboardData, setDashboardData] = useState(null);
    const [categories, setCategories] = useState([]);
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(true);

    const [timeRange, setTimeRange] = useState(14);
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [selectedLocation, setSelectedLocation] = useState('all');

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const [dashRes, catRes, locRes] = await Promise.allSettled([
                    api.get('/admin/dashboard'),
                    api.get('/categories'),
                    api.get('/locations'),
                ]);

                if (dashRes.status === 'fulfilled') {
                    setDashboardData(dashRes.value.data.data.stats);
                }
                if (catRes.status === 'fulfilled' && Array.isArray(catRes.value.data?.data)) {
                    setCategories(catRes.value.data.data);
                }
                if (locRes.status === 'fulfilled' && Array.isArray(locRes.value.data?.data)) {
                    setLocations(locRes.value.data.data);
                }
            } catch (error) {
                console.error('Failed to load admin stats', error);
            } finally {
                setLoading(false);
            }
        };
        fetchDashboardData();
    }, []);

    // Build continuous daily series over the selected window (7 / 14 / 30 days)
    const volumeSeries = useMemo(() => {
        const raw = Array.isArray(dashboardData?.reports?.byTime)
            ? dashboardData.reports.byTime
            : [];
        const countByDate = new Map(raw.map((entry) => [entry.date, entry.count]));
        const today = new Date();
        const series = [];

        for (let i = timeRange - 1; i >= 0; i -= 1) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const iso = d.toISOString().slice(0, 10);
            series.push({
                date: iso,
                count: countByDate.get(iso) || 0,
            });
        }
        return series;
    }, [dashboardData, timeRange]);

    // Merge reported counts with known categories so bars stay structured and filterable
    const categoryChartData = useMemo(() => {
        const rawCounts = Array.isArray(dashboardData?.reports?.byCategory)
            ? dashboardData.reports.byCategory
            : [];
        const countMap = new Map(rawCounts.map((c) => [c.name, c.count]));
        const names = new Set([
            ...rawCounts.map((c) => c.name),
            ...categories.filter((c) => c.isActive !== false).map((c) => c.name),
        ]);

        let list = Array.from(names).map((name) => ({
            name,
            count: countMap.get(name) || 0,
        }));

        list.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

        if (selectedCategory !== 'all') {
            list = list.filter((c) => c.name === selectedCategory);
        } else {
            list = list.slice(0, 5);
        }

        return list;
    }, [dashboardData, categories, selectedCategory]);

    const filteredGeoPoints = useMemo(() => {
        const pts = Array.isArray(dashboardData?.reports?.geoPoints)
            ? dashboardData.reports.geoPoints
            : [];
        if (selectedLocation === 'all') return pts;
        return pts.filter((pt) => pt.locationName === selectedLocation);
    }, [dashboardData, selectedLocation]);

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-[#064E3B]" />
            </div>
        );
    }

    if (!dashboardData) return null;

    const { users, reports, matches } = dashboardData;

    const resolvedCount = reports.resolved ?? 0;
    const pendingCount = matches.potential ?? 0;
    const rejectedCount = matches.rejected ?? 0;
    const totalCases = resolvedCount + pendingCount + rejectedCount;
    const pct = (val) => (totalCases > 0 ? ((val / totalCases) * 100).toFixed(1) : '0.0');

    const activeZonesCount = locations.length > 0
        ? locations.filter((l) => l.isActive !== false).length
        : (reports?.byLocation?.length ?? 0);

    const todayLabel = new Date().toISOString().slice(0, 10);

    const pieData = totalCases > 0
        ? [
            { name: 'Resolved', value: resolvedCount, color: RESOLVED_GREEN },
            { name: 'Pending', value: pendingCount, color: PENDING_AMBER },
            { name: 'Rejected', value: rejectedCount, color: REJECTED_GRAY },
        ]
        : [{ name: 'Empty', value: 1, color: '#E5E7EB' }];

    const campusCenter = filteredGeoPoints.length > 0
        ? [filteredGeoPoints[0].lat, filteredGeoPoints[0].lng]
        : [26.1445, 91.7362];

    const heatmapPoints = filteredGeoPoints.map((pt) => ({
        lat: pt.lat,
        lng: pt.lng,
        intensity: 16,
        color: pt.type === 'lost' ? '#DC2626' : '#16A34A',
    }));

    const availableLocations = Array.from(
        new Set([
            ...locations.map((l) => l.name),
            ...(reports?.byLocation?.map((l) => l.name) || []),
            ...(reports?.geoPoints?.map((p) => p.locationName).filter(Boolean) || []),
        ])
    );

    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="pb-12 text-slate-900 dark:text-stone-100 font-sans mx-auto space-y-5 max-w-[1400px]"
        >
            {/* Header Card */}
            <div className="rounded-2xl bg-white dark:bg-stone-900 p-6 md:p-7 border border-stone-200/80 dark:border-stone-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 transition-colors duration-200">
                <div className="space-y-2.5 max-w-2xl">
                    <p className="text-[11px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-widest">
                        Admin Portal / Analytics
                    </p>
                    <h1 className="text-3xl md:text-[34px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                        System Analytics
                    </h1>
                    <p className="text-stone-600 dark:text-stone-400 font-medium text-sm">
                        Campus-wide aggregated metrics, automated matching telemetry, and recovery analytics.
                    </p>

                    <div className="flex flex-wrap gap-3 pt-2">
                        <Link
                            to="/admin/users"
                            className="bg-white dark:bg-stone-800 text-slate-800 dark:text-stone-200 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800/80 transition-colors flex items-center gap-2"
                        >
                            <Users className="w-4 h-4 text-stone-500 dark:text-stone-400" />
                            Manage Users
                        </Link>
                        <Link
                            to="/admin/matches"
                            className="bg-[#064E3B] hover:bg-[#053e2f] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2"
                        >
                            <Sparkles className="w-4 h-4 text-emerald-200" />
                            Review AI Matches
                        </Link>
                    </div>
                </div>

                {/* Campus Safety Pulse Telemetry Card */}
                <div className="w-full lg:w-[310px] shrink-0 rounded-xl bg-[#F5F4F0] dark:bg-stone-800/70 border border-stone-200/80 dark:border-stone-700 p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-4 pb-3 border-b border-stone-200/80 dark:border-stone-700/80">
                        <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-widest">
                            Campus Safety Pulse
                        </span>
                        <span className="font-mono text-[11px] font-medium text-stone-600 dark:text-stone-300">
                            {todayLabel}
                        </span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-3.5">
                        <div>
                            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                                Active Zones
                            </p>
                            <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                                {activeZonesCount}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                                Match Queue
                            </p>
                            <p className="text-xl font-extrabold text-amber-700 dark:text-amber-400 mt-0.5 tabular-nums">
                                {pendingCount} Pending
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* KPI Cards Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
                <KPICard
                    title="Total Registered Users"
                    value={users?.total ?? 0}
                    activeText={`${users?.active ?? 0} ACTIVE`}
                    icon={<Users className="w-4 h-4 text-[#064E3B] dark:text-emerald-400" />}
                    iconBg="bg-[#E6EFEA] dark:bg-emerald-950/50"
                />
                <KPICard
                    title="Total Reports"
                    value={reports?.total ?? 0}
                    activeText={`${reports?.active ?? 0} ACTIVE`}
                    icon={<FileText className="w-4 h-4 text-[#064E3B] dark:text-emerald-400" />}
                    iconBg="bg-[#E6EFEA] dark:bg-emerald-950/50"
                />
                <KPICard
                    title="Recovery Rate"
                    value={`${reports?.recoveryRate ?? 0}%`}
                    activeText={`${resolvedCount} RESOLVED`}
                    icon={<Target className="w-4 h-4 text-[#064E3B] dark:text-emerald-400" />}
                    iconBg="bg-[#E6EFEA] dark:bg-emerald-950/50"
                />
                <KPICard
                    title="Match Engine Success"
                    value={`${matches?.successRate ?? 0}%`}
                    activeText={`${matches?.confirmed ?? 0} CONFIRMED`}
                    icon={<Bot className="w-4 h-4 text-amber-700 dark:text-amber-400" />}
                    iconBg="bg-[#FDECE4] dark:bg-amber-950/50"
                />
            </div>

            {/* Middle Charts Row */}
            <div className="grid lg:grid-cols-3 gap-5">
                {/* Incident Volume Area Chart */}
                <div className="lg:col-span-2 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 p-6 flex flex-col h-[340px] transition-colors duration-200">
                    <div className="flex justify-between items-center mb-5 gap-3">
                        <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-[#064E3B] dark:text-emerald-400" />
                            <h3 className="text-[15px] font-bold text-slate-900 dark:text-white">
                                Incident Volume ({timeRange} Days)
                            </h3>
                        </div>
                        <select
                            value={timeRange}
                            onChange={(e) => setTimeRange(Number(e.target.value))}
                            aria-label="Select incident volume time range"
                            className="text-xs font-semibold text-stone-600 dark:text-stone-300 bg-[#FAF9F6] dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 outline-none cursor-pointer"
                        >
                            <option value={7}>Last 7 Days</option>
                            <option value={14}>Last 14 Days</option>
                            <option value={30}>Last 30 Days</option>
                        </select>
                    </div>
                    <div className="flex-1 w-full min-h-0 -ml-3">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={volumeSeries} margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="volumeSageFill" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor={FOREST_GREEN} stopOpacity={0.16} />
                                        <stop offset="95%" stopColor={FOREST_GREEN} stopOpacity={0.01} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                                <XAxis
                                    dataKey="date"
                                    stroke="#78716c"
                                    fontSize={11}
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={10}
                                    minTickGap={28}
                                />
                                <YAxis
                                    stroke="#78716c"
                                    fontSize={11}
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                    width={36}
                                    allowDecimals={false}
                                />
                                <RechartsTooltip
                                    contentStyle={{
                                        backgroundColor: '#111827',
                                        borderRadius: '8px',
                                        border: 'none',
                                        color: '#f9fafb',
                                        padding: '6px 10px',
                                        fontSize: '12px',
                                    }}
                                    itemStyle={{ color: '#f9fafb', fontWeight: 600 }}
                                    formatter={(value) => [`${value} ${value === 1 ? 'report' : 'reports'}`]}
                                    labelStyle={{ color: '#9ca3af', fontSize: '11px', marginBottom: '2px' }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="count"
                                    stroke={FOREST_GREEN}
                                    strokeWidth={2}
                                    fillOpacity={1}
                                    fill="url(#volumeSageFill)"
                                    activeDot={{ r: 5, strokeWidth: 2, stroke: '#ffffff', fill: FOREST_GREEN }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Match Resolution Target */}
                <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 p-6 flex flex-col h-[340px] transition-colors duration-200">
                    <div className="flex items-center gap-2 mb-3">
                        <Target className="w-4 h-4 text-[#064E3B] dark:text-emerald-400" />
                        <h3 className="text-[15px] font-bold text-slate-900 dark:text-white">
                            Match Resolution Target
                        </h3>
                    </div>
                    <div className="flex-1 flex items-center justify-between gap-4">
                        <div className="relative h-[190px] w-[180px] shrink-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={pieData}
                                        innerRadius={62}
                                        outerRadius={82}
                                        paddingAngle={totalCases > 0 ? 3 : 0}
                                        dataKey="value"
                                        stroke="none"
                                        cornerRadius={3}
                                    >
                                        {pieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-3xl font-black text-slate-900 dark:text-white leading-none tabular-nums">
                                    {totalCases}
                                </span>
                                <span className="text-[9px] font-bold tracking-[0.16em] text-stone-500 dark:text-stone-400 mt-1.5 uppercase">
                                    Total Cases
                                </span>
                            </div>
                        </div>

                        <div className="flex-1 flex flex-col justify-center gap-4 text-xs font-semibold">
                            <div className="flex items-center justify-between gap-2">
                                <span className="flex items-center gap-2 text-slate-700 dark:text-stone-200">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#15803D] shrink-0" />
                                    {resolvedCount} Resolved
                                </span>
                                <span className="font-mono text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                                    [ {pct(resolvedCount)}% ]
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="flex items-center gap-2 text-slate-700 dark:text-stone-200">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] shrink-0" />
                                    {pendingCount} Pending
                                </span>
                                <span className="font-mono text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                                    [ {pct(pendingCount)}% ]
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="flex items-center gap-2 text-slate-700 dark:text-stone-200">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#6B7280] shrink-0" />
                                    {rejectedCount} Rejected
                                </span>
                                <span className="font-mono text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                                    [ {pct(rejectedCount)}% ]
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Charts Row */}
            <div className="grid lg:grid-cols-2 gap-5">
                {/* Incident Clusters Bar Chart */}
                <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 p-6 flex flex-col h-[320px] transition-colors duration-200">
                    <div className="flex justify-between items-center mb-5 gap-3">
                        <div className="flex items-center gap-2">
                            <Database className="w-4 h-4 text-[#064E3B] dark:text-emerald-400" />
                            <h3 className="text-[15px] font-bold text-slate-900 dark:text-white">
                                Incident Clusters (Category)
                            </h3>
                        </div>
                        <select
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            aria-label="Filter incident clusters by category"
                            className="text-xs font-semibold text-stone-600 dark:text-stone-300 bg-[#FAF9F6] dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 outline-none cursor-pointer"
                        >
                            <option value="all">All Categories</option>
                            {categories.map((cat) => (
                                <option key={cat._id || cat.name} value={cat.name}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex-1 w-full min-h-0 -ml-3">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={categoryChartData} margin={{ top: 18, right: 12, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                                <XAxis
                                    dataKey="name"
                                    stroke="#78716c"
                                    fontSize={11}
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={10}
                                />
                                <YAxis
                                    stroke="#78716c"
                                    fontSize={11}
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                    width={36}
                                    allowDecimals={false}
                                />
                                <RechartsTooltip
                                    contentStyle={{
                                        backgroundColor: '#111827',
                                        borderRadius: '8px',
                                        border: 'none',
                                        color: '#f9fafb',
                                        fontSize: '12px',
                                    }}
                                    cursor={{ fill: 'rgba(6, 78, 59, 0.05)' }}
                                />
                                <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={36} minPointSize={4}>
                                    {categoryChartData.map((entry, index) => (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={entry.count > 0 ? FOREST_GREEN : '#E5E7EB'}
                                        />
                                    ))}
                                    <LabelList
                                        dataKey="count"
                                        position="top"
                                        formatter={(val) => (val > 0 ? val : '')}
                                        style={{ fill: '#111827', fontSize: 11, fontWeight: 700 }}
                                    />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Spatial Heatmap */}
                <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 p-6 flex flex-col h-[320px] transition-colors duration-200">
                    <div className="flex justify-between items-center mb-5 gap-3">
                        <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-[#064E3B] dark:text-emerald-400" />
                            <h3 className="text-[15px] font-bold text-slate-900 dark:text-white">
                                Spatial Heatmap (Location)
                            </h3>
                        </div>
                        <select
                            value={selectedLocation}
                            onChange={(e) => setSelectedLocation(e.target.value)}
                            aria-label="Filter spatial heatmap by location"
                            className="text-xs font-semibold text-stone-600 dark:text-stone-300 bg-[#FAF9F6] dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 outline-none cursor-pointer"
                        >
                            <option value="all">All Locations</option>
                            {availableLocations.map((locName) => (
                                <option key={locName} value={locName}>
                                    {locName}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex-1 w-full rounded-xl overflow-hidden relative border border-stone-200/80 dark:border-stone-800">
                        <div className="absolute inset-0 z-0 dark:brightness-75 dark:contrast-125 dark:invert-[0.9] dark:hue-rotate-180">
                            <MapContainer
                                key={`${campusCenter[0]}-${campusCenter[1]}-${selectedLocation}`}
                                center={campusCenter}
                                zoom={15}
                                style={{ height: '100%', width: '100%' }}
                                zoomControl={true}
                                dragging={true}
                                scrollWheelZoom={false}
                            >
                                <TileLayer
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    attribution="&copy; OpenStreetMap contributors"
                                />
                                {heatmapPoints.map((pt, i) => (
                                    <CircleMarker
                                        key={i}
                                        center={[pt.lat, pt.lng]}
                                        radius={pt.intensity}
                                        pathOptions={{ fillColor: pt.color, color: pt.color, fillOpacity: 0.28, weight: 0 }}
                                    >
                                        <CircleMarker
                                            center={[pt.lat, pt.lng]}
                                            radius={pt.intensity / 3}
                                            pathOptions={{ fillColor: pt.color, color: 'transparent', fillOpacity: 0.85 }}
                                        />
                                    </CircleMarker>
                                ))}
                            </MapContainer>
                        </div>

                        <div className="absolute bottom-3 right-3 z-10 bg-white/95 dark:bg-stone-900/95 text-xs font-semibold px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-slate-800 dark:text-stone-200 flex flex-col gap-1.5 pointer-events-none">
                            {heatmapPoints.length === 0 ? (
                                <span className="text-stone-500 dark:text-stone-400">No GPS-tagged reports yet</span>
                            ) : (
                                <>
                                    <div className="flex items-center gap-2">
                                        <span className="w-2.5 h-2.5 rounded-full bg-red-600 block" />
                                        Lost Reports
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="w-2.5 h-2.5 rounded-full bg-green-600 block" />
                                        Found Reports
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

const KPICard = ({ title, value, activeText, icon, iconBg }) => (
    <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200/80 dark:border-stone-800 p-5 transition-colors duration-200">
        <div className="flex justify-between items-center gap-3 mb-4">
            <h4 className="text-xs font-semibold text-stone-500 dark:text-stone-400">{title}</h4>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
                {icon}
            </div>
        </div>

        <div>
            <h2 className="text-3xl sm:text-[34px] font-black text-slate-900 dark:text-white tracking-tight leading-none tabular-nums">
                {value}
            </h2>
            <p className="text-[11px] text-stone-400 dark:text-stone-500 font-bold tracking-wider mt-2.5 uppercase">
                {activeText}
            </p>
        </div>
    </div>
);

export default AdminDashboard;
