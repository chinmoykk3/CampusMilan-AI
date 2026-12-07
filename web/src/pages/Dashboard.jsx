import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { motion } from 'framer-motion';
import api from '../api/axios';
import {
    Search,
    ShieldCheck,
    Sparkles,
    ArrowRight,
    MapPin,
    HandHeart,
    BellOff,
    FileText,
    Plus,
    ChevronRight,
    BarChart3,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';

const BACKEND = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const Dashboard = () => {
    const { user } = useAuthStore();
    const [stats, setStats] = useState({
        lost: 0,
        found: 0,
        matches: 0,
        pendingMatches: 0,
        confirmedMatches: 0,
        rejectedMatches: 0,
        myReports: 0,
    });
    const [recentReports, setRecentReports] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const [pubRes, matchRes, myRes, notifRes] = await Promise.allSettled([
                    api.get('/reports/public'),
                    api.get('/matching'),
                    api.get('/reports?limit=6'),
                    api.get('/notifications'),
                ]);

                if (pubRes.status === 'fulfilled') {
                    const all = pubRes.value.data.data || [];
                    setStats((prev) => ({
                        ...prev,
                        lost: all.filter((r) => r.type === 'lost').length,
                        found: all.filter((r) => r.type === 'found').length,
                    }));
                    setRecentReports(all.slice(0, 6));
                }

                if (matchRes.status === 'fulfilled') {
                    const matchList = Array.isArray(matchRes.value.data?.data)
                        ? matchRes.value.data.data
                        : [];
                    const pendingMatches = matchList.filter(
                        (m) => m.status === 'potential' || m.status === 'reviewed'
                    ).length;
                    const confirmedMatches = matchList.filter((m) => m.status === 'confirmed').length;
                    const rejectedMatches = matchList.filter((m) => m.status === 'rejected').length;

                    setStats((prev) => ({
                        ...prev,
                        matches: matchList.length,
                        pendingMatches,
                        confirmedMatches,
                        rejectedMatches,
                    }));
                }

                if (myRes.status === 'fulfilled') {
                    setStats((prev) => ({
                        ...prev,
                        myReports: myRes.value.data.data?.pagination?.total || 0,
                    }));
                }

                if (notifRes.status === 'fulfilled') {
                    const { notifications: n } = notifRes.value.data.data || {};
                    setNotifications((n || []).slice(0, 4));
                }
            } catch (error) {
                console.error('Dashboard fetch error:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    const itemV = {
        hidden: { opacity: 0, y: 10 },
        show: {
            opacity: 1,
            y: 0,
            transition: { type: 'spring', stiffness: 260, damping: 24 },
        },
    };

    const firstName = user?.name?.split(' ')[0] || 'Student';

    if (loading) {
        return (
            <div className="min-h-full bg-[#FAF9F6] dark:bg-stone-950">
                <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="space-y-5">
                        <Skeleton className="h-44 w-full rounded-2xl" />
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            {[...Array(4)].map((_, i) => (
                                <Skeleton key={i} className="h-28 rounded-2xl" />
                            ))}
                        </div>
                        <div className="grid lg:grid-cols-12 gap-5">
                            <Skeleton className="lg:col-span-8 h-80 rounded-2xl" />
                            <Skeleton className="lg:col-span-4 h-80 rounded-2xl" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const statCards = [
        {
            label: 'Active Lost Items',
            value: stats.lost,
            icon: Search,
            iconBox: 'bg-[#FDECE4] dark:bg-amber-950/40 text-[#C2410C] dark:text-amber-400',
            href: '/wall',
        },
        {
            label: 'Items Found',
            value: stats.found,
            icon: ShieldCheck,
            iconBox: 'bg-[#E6EFEA] dark:bg-emerald-950/40 text-[#064E3B] dark:text-emerald-400',
            href: '/wall',
        },
        {
            label: 'AI Matches',
            value: stats.matches,
            icon: Sparkles,
            iconBox: 'bg-[#E6EFEA] dark:bg-emerald-950/40 text-[#064E3B] dark:text-emerald-400',
            href: '/matches',
        },
        {
            label: 'My Reports',
            value: stats.myReports,
            icon: FileText,
            iconBox: 'bg-[#F4F3EF] dark:bg-stone-800 text-stone-700 dark:text-stone-300',
            href: '/my-reports',
        },
    ];

    const quickActions = [
        {
            title: 'Report Lost Item',
            description: 'File a new report',
            href: '/report/lost',
            icon: Plus,
            iconBox: 'bg-[#FDECE4] dark:bg-amber-950/40 text-[#C2410C] dark:text-amber-400',
        },
        {
            title: 'Register Found Item',
            description: 'Return to owner',
            href: '/report/found',
            icon: HandHeart,
            iconBox: 'bg-[#E6EFEA] dark:bg-emerald-950/40 text-[#064E3B] dark:text-emerald-400',
        },
        {
            title: 'Explore Matches',
            description: 'View AI suggestions',
            href: '/matches',
            icon: Sparkles,
            iconBox: 'bg-[#E6EFEA] dark:bg-emerald-950/40 text-[#064E3B] dark:text-emerald-400',
        },
        {
            title: 'My Reports',
            description: 'Track submissions',
            href: '/my-reports',
            icon: FileText,
            iconBox: 'bg-[#E9E7E2] dark:bg-stone-800 text-stone-700 dark:text-stone-300',
        },
    ];

    // Calculate conic-gradient segments for AI Match Overview donut
    const totalMatches = stats.matches;
    const pendingDeg = totalMatches > 0 ? Math.round((stats.pendingMatches / totalMatches) * 360) : 360;
    const confirmedDeg =
        totalMatches > 0 ? Math.round((stats.confirmedMatches / totalMatches) * 360) : 0;
    const donutGradient =
        totalMatches > 0
            ? `conic-gradient(#064E3B 0deg ${pendingDeg}deg, #15803D ${pendingDeg}deg ${
                  pendingDeg + confirmedDeg
              }deg, #DC2626 ${pendingDeg + confirmedDeg}deg 360deg)`
            : 'conic-gradient(#E5E7EB 0deg 360deg)';

    return (
        <div className="min-h-full bg-[#FAF9F6] dark:bg-stone-950">
            <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pb-16 pt-5">
                {/* Breadcrumb */}
                <div className="flex items-center text-xs font-medium text-stone-500 dark:text-stone-400 mb-4 gap-2">
                    <Link to="/" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                        Home
                    </Link>
                    <span className="text-stone-300 dark:text-stone-600">/</span>
                    <span className="text-slate-900 dark:text-stone-200 font-semibold">Dashboard</span>
                </div>

                <motion.div
                    variants={{
                        hidden: { opacity: 0 },
                        show: { opacity: 1, transition: { staggerChildren: 0.05 } },
                    }}
                    initial="hidden"
                    animate="show"
                    className="space-y-5"
                >
                    {/* Hero Banner */}
                    <motion.section
                        variants={itemV}
                        className="rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 sm:p-8"
                    >
                        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                            <div className="max-w-xl">
                                <p className="text-[11px] font-bold uppercase tracking-widest text-stone-500 dark:text-stone-400">
                                    Campus Activity Hub
                                </p>
                                <p className="mt-2.5 text-sm font-medium text-stone-500 dark:text-stone-400">
                                    Good to see you again,
                                </p>
                                <h1 className="mt-0.5 text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                                    Welcome back, {firstName}!
                                </h1>
                                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                                    Manage reports, review AI matches, and keep track of what is happening around campus.
                                </p>

                                <div className="mt-5 flex flex-wrap gap-3">
                                    <Link
                                        to="/report/lost"
                                        className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] hover:bg-[#053e2f] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Report an item
                                    </Link>
                                    <Link
                                        to="/matches"
                                        className="inline-flex items-center gap-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors"
                                    >
                                        Review matches
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>
                                </div>
                            </div>

                            {/* Clean Editorial Motto Card */}
                            <div className="w-full lg:w-[340px] shrink-0 rounded-xl bg-[#F5F4F0] dark:bg-stone-800/70 border border-stone-200/80 dark:border-stone-700 p-5">
                                <div className="pb-4 border-b border-stone-200/80 dark:border-stone-700/80">
                                    <p className="text-sm font-bold text-slate-900 dark:text-white">A safer campus</p>
                                    <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">Starts with everyone.</p>
                                </div>
                                <div className="pt-4">
                                    <p className="text-lg font-extrabold leading-snug text-slate-900 dark:text-white">
                                        Lost today.
                                        <span className="block">Found tomorrow.</span>
                                    </p>
                                </div>
                            </div>
                        </div>
                    </motion.section>

                    {/* KPI Stats Row */}
                    <motion.div variants={itemV} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {statCards.map(({ label, value, icon: Icon, iconBox, href }) => (
                            <Link
                                key={label}
                                to={href}
                                className="group rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 transition-colors hover:border-stone-300 dark:hover:border-stone-700"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconBox}`}>
                                        <Icon className="h-4 w-4" />
                                    </div>
                                    <ChevronRight className="h-4 w-4 text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700 dark:group-hover:text-stone-200" />
                                </div>
                                <p className="mt-4 text-3xl font-black tracking-tight text-slate-900 dark:text-white tabular-nums">
                                    {value}
                                </p>
                                <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                                    {label}
                                </p>
                            </Link>
                        ))}
                    </motion.div>

                    {/* Main Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        <motion.div variants={itemV} className="lg:col-span-8 space-y-5">
                            {/* Quick Actions */}
                            <section className="rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 sm:p-6">
                                <div className="flex items-start justify-between gap-4 mb-5">
                                    <div>
                                        <h2 className="text-base font-bold text-slate-900 dark:text-white">Quick Actions</h2>
                                        <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                                            What would you like to do today?
                                        </p>
                                    </div>
                                    <span className="hidden sm:block text-[10px] font-bold uppercase tracking-widest text-stone-500 dark:text-stone-400">
                                        Get started
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                                    {quickActions.map(({ title, description, href, icon: Icon, iconBox }) => (
                                        <Link
                                            key={title}
                                            to={href}
                                            className="group relative min-h-[126px] rounded-xl border border-stone-200/80 dark:border-stone-800 bg-[#F5F4F0]/70 dark:bg-stone-800/50 p-4 transition-colors hover:bg-[#F5F4F0] dark:hover:bg-stone-800 hover:border-stone-300 dark:hover:border-stone-700"
                                        >
                                            <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconBox}`}>
                                                <Icon className="h-4 w-4" />
                                            </div>
                                            <p className="mt-4 text-xs font-bold text-slate-900 dark:text-white">{title}</p>
                                            <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                                                {description}
                                            </p>
                                            <ArrowRight className="absolute right-3.5 bottom-3.5 h-3.5 w-3.5 text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-[#064E3B] dark:group-hover:text-emerald-400" />
                                        </Link>
                                    ))}
                                </div>
                            </section>

                            {/* Recent Campus Activity */}
                            <section className="rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 sm:p-6">
                                <div className="flex items-center justify-between mb-5">
                                    <div>
                                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                                            Recent Campus Activity
                                        </h2>
                                        <p className="text-xs text-stone-500 dark:text-stone-400">
                                            Latest reports from campus
                                        </p>
                                    </div>
                                    <Link
                                        to="/wall"
                                        className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-stone-200 hover:text-[#064E3B] dark:hover:text-emerald-400"
                                    >
                                        View all <ArrowRight className="h-3 w-3" />
                                    </Link>
                                </div>

                                {recentReports.length === 0 ? (
                                    <EmptyState
                                        icon={BarChart3}
                                        title="No activity on campus yet."
                                        description="Once a report is filed or something is found, the latest activity will appear here."
                                    />
                                ) : (
                                    <ul className="divide-y divide-stone-100 dark:divide-stone-800">
                                        {recentReports.map((report) => {
                                            const img = report.images?.[0];

                                            return (
                                                <li key={report._id}>
                                                    <Link
                                                        to={`/report/${report._id}`}
                                                        className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0 hover:opacity-90 transition-opacity"
                                                    >
                                                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-stone-200/80 dark:border-stone-700 bg-stone-100 dark:bg-stone-800">
                                                            {img ? (
                                                                <img
                                                                    src={`${BACKEND}${img.url}`}
                                                                    alt=""
                                                                    className="h-full w-full object-cover"
                                                                    onError={(e) => {
                                                                        e.currentTarget.style.display = 'none';
                                                                    }}
                                                                />
                                                            ) : (
                                                                <div
                                                                    className={`h-full w-full flex items-center justify-center ${
                                                                        report.type === 'lost'
                                                                            ? 'bg-[#FDECE4] text-[#C2410C]'
                                                                            : 'bg-[#E6EFEA] text-[#064E3B]'
                                                                    }`}
                                                                >
                                                                    {report.type === 'lost' ? (
                                                                        <Search className="h-4 w-4" />
                                                                    ) : (
                                                                        <ShieldCheck className="h-4 w-4" />
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                                                                {report.itemName}
                                                            </p>
                                                            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-stone-500 dark:text-stone-400">
                                                                <MapPin className="h-3 w-3 shrink-0" />
                                                                {report.locationId?.name || 'Unknown location'}
                                                            </p>
                                                        </div>

                                                        <span
                                                            className={`shrink-0 text-[10px] font-extrabold uppercase tracking-wider ${
                                                                report.type === 'lost'
                                                                    ? 'text-[#C2410C] dark:text-amber-400'
                                                                    : 'text-[#064E3B] dark:text-emerald-400'
                                                            }`}
                                                        >
                                                            {report.type}
                                                        </span>
                                                    </Link>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </section>
                        </motion.div>

                        <motion.div variants={itemV} className="lg:col-span-4 space-y-5">
                            {/* AI Match Overview */}
                            <section className="rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 sm:p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                                            AI Match Overview
                                        </h2>
                                        <p className="text-xs text-stone-500 dark:text-stone-400">Your matching activity</p>
                                    </div>
                                    <Link
                                        to="/matches"
                                        className="text-xs font-semibold text-stone-700 dark:text-stone-300 hover:text-[#064E3B] dark:hover:text-emerald-400"
                                    >
                                        View all
                                    </Link>
                                </div>

                                <div className="mt-5 flex items-center gap-5">
                                    <div
                                        className="relative h-28 w-28 shrink-0 rounded-full p-[10px]"
                                        style={{ background: donutGradient }}
                                    >
                                        <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white dark:bg-stone-900">
                                            <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white tabular-nums">
                                                {stats.matches}
                                            </span>
                                            <span className="text-[9px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                                                Matches
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex-1 space-y-2.5">
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="flex items-center gap-2 text-stone-600 dark:text-stone-300">
                                                <span className="h-2 w-2 rounded-full bg-amber-600" />
                                                Pending Review
                                            </span>
                                            <b className="text-slate-900 dark:text-white tabular-nums">
                                                {stats.pendingMatches}
                                            </b>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="flex items-center gap-2 text-stone-600 dark:text-stone-300">
                                                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                                                Confirmed
                                            </span>
                                            <b className="text-slate-900 dark:text-white tabular-nums">
                                                {stats.confirmedMatches}
                                            </b>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="flex items-center gap-2 text-stone-600 dark:text-stone-300">
                                                <span className="h-2 w-2 rounded-full bg-rose-600" />
                                                Rejected
                                            </span>
                                            <b className="text-slate-900 dark:text-white tabular-nums">
                                                {stats.rejectedMatches}
                                            </b>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-5 rounded-xl border border-stone-200/80 dark:border-stone-700 bg-[#F5F4F0] dark:bg-stone-800/70 p-3.5">
                                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                                        AI matching is active
                                    </p>
                                    <p className="mt-1 text-[11px] leading-4 text-stone-500 dark:text-stone-400">
                                        Review suggested matches regularly to help reconnect items faster.
                                    </p>
                                </div>
                            </section>

                            {/* Notifications */}
                            <section className="rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 sm:p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-base font-bold text-slate-900 dark:text-white">Notifications</h2>
                                    <Link
                                        to="/notifications"
                                        className="text-xs font-semibold text-stone-700 dark:text-stone-300 hover:text-[#064E3B] dark:hover:text-emerald-400"
                                    >
                                        View all
                                    </Link>
                                </div>

                                {notifications.length === 0 ? (
                                    <EmptyState
                                        icon={BellOff}
                                        title="All clear"
                                        description="You have no new notifications right now."
                                    />
                                ) : (
                                    <ul className="space-y-2.5">
                                        {notifications.map((n) => (
                                            <li
                                                key={n._id}
                                                className={`rounded-xl border p-3.5 transition-colors ${
                                                    !n.isRead
                                                        ? 'bg-[#F5F4F0] dark:bg-stone-800/80 border-stone-200/80 dark:border-stone-700'
                                                        : 'bg-white dark:bg-stone-900 border-stone-200/60 dark:border-stone-800'
                                                }`}
                                            >
                                                <div className="flex gap-2.5 items-start">
                                                    <span
                                                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                                            !n.isRead
                                                                ? 'bg-[#064E3B] dark:bg-emerald-400'
                                                                : 'bg-stone-300 dark:bg-stone-700'
                                                        }`}
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <p
                                                            className={`text-xs leading-4 ${
                                                                !n.isRead
                                                                    ? 'font-bold text-slate-900 dark:text-stone-100'
                                                                    : 'font-semibold text-stone-600 dark:text-stone-400'
                                                            }`}
                                                        >
                                                            {n.title}
                                                        </p>
                                                        <p className="mt-1 text-[11px] leading-4 text-stone-500 dark:text-stone-400">
                                                            {n.message}
                                                        </p>
                                                    </div>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </section>

                            {/* Tip Card */}
                            <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-900/40 bg-[#DCE5DF] dark:bg-emerald-950/30 p-5">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-stone-600 dark:text-emerald-300">
                                    Campus Search AI Tip
                                </p>
                                <p className="mt-2 text-sm font-bold leading-5 text-slate-900 dark:text-white">
                                    Add clear details and locations to improve matching.
                                </p>
                            </div>
                        </motion.div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default Dashboard;
