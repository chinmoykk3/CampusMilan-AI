import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Radar, Menu, X, LogOut, ChevronDown, User, Bell, Settings } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { ThemeToggle } from '../ui/ThemeToggle';

const Navbar = () => {
    const { isAuthenticated, user, logout } = useAuthStore();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);

    const handleLogout = async () => {
        await logout();
        navigate('/');
    };

    useEffect(() => {
        setMobileMenuOpen(false);
    }, [location.pathname]);

    return (
        <header className="w-full bg-white dark:bg-stone-950 border-b border-stone-200/80 dark:border-stone-800 sticky top-0 z-50 transition-colors">
            <nav className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center bg-white dark:bg-stone-950">
                {/* Logo Section */}
                <Link
                    to="/"
                    className="flex-shrink-0 flex items-center gap-2.5 cursor-pointer group rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
                >
                    <div className="bg-[#064E3B] text-white p-2 rounded-xl transition-transform group-hover:scale-105">
                        <Radar className="h-5 w-5" />
                    </div>
                    <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 dark:text-stone-100 font-display">
                        Campus Search AI
                    </span>
                </Link>

                {/* Desktop Nav Links */}
                <div className="hidden md:flex items-center space-x-2 text-sm font-semibold">
                    <NavLink to="/" current={location.pathname}>Home</NavLink>
                    {!isAuthenticated && (
                        <>
                            <NavLink to="/wall" current={location.pathname}>Lost &amp; Found</NavLink>
                            <NavLink to="/#how-it-works" current={location.pathname}>How it Works</NavLink>
                            <NavLink to="/#campuses" current={location.pathname}>Campuses</NavLink>
                            <NavLink to="/#about" current={location.pathname}>About</NavLink>
                        </>
                    )}
                    {isAuthenticated && (
                        <>
                            <NavLink to="/dashboard" current={location.pathname}>Dashboard</NavLink>
                            <NavLink to="/wall" current={location.pathname}>Explore Logs</NavLink>
                            <NavLink to="/matches" current={location.pathname}>Matches</NavLink>
                            {user?.role === 'admin' && (
                                <NavLink to="/admin" current={location.pathname}>Admin</NavLink>
                            )}
                        </>
                    )}
                </div>

                {/* Desktop Actions */}
                <div className="hidden md:flex items-center space-x-3">
                    {isAuthenticated ? (
                        <>
                            <ThemeToggle />
                            <Link
                                to="/report/new"
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-[#053e2f] text-white text-xs sm:text-sm font-semibold transition-colors"
                            >
                                <Plus className="h-4 w-4" />
                                <span>Report Item</span>
                            </Link>
                            <div
                                className="relative group"
                                onMouseEnter={() => setAvatarMenuOpen(true)}
                                onMouseLeave={() => setAvatarMenuOpen(false)}
                            >
                                <button className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#F5F4F0] dark:bg-stone-800 text-slate-800 dark:text-stone-200 font-semibold text-sm border border-stone-200 dark:border-stone-700 focus-visible:ring-2 focus-visible:ring-[#064E3B] hover:bg-stone-200/70 transition-colors">
                                    <span className="w-6 h-6 rounded-full bg-[#E3EDE8] dark:bg-emerald-950/60 text-[#064E3B] dark:text-emerald-300 flex items-center justify-center text-xs font-bold">
                                        {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                                    </span>
                                    <span className="hidden sm:block">{user?.name?.split(' ')[0] || 'User'}</span>
                                    <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-stone-500" />
                                </button>

                                <AnimatePresence>
                                    {avatarMenuOpen && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 10 }}
                                            transition={{ duration: 0.15 }}
                                            className="absolute right-0 mt-2 w-56 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl shadow-lg shadow-stone-200/50 dark:shadow-black/30 py-2 z-50 overflow-hidden"
                                        >
                                            <div className="px-4 py-2 border-b border-stone-100 dark:border-stone-800 mb-1">
                                                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{user?.name}</p>
                                                <p className="text-xs text-stone-500 dark:text-stone-400 truncate">{user?.email}</p>
                                            </div>
                                            <Link
                                                to="/profile"
                                                className="flex items-center gap-3 px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-[#064E3B] transition-colors"
                                            >
                                                <User className="w-4 h-4 text-stone-500 dark:text-stone-400" />
                                                Profile Setup
                                            </Link>
                                            {user?.role === 'admin' ? (
                                                <>
                                                    <Link
                                                        to="/admin/notifications"
                                                        className="flex items-center gap-3 px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-[#064E3B] transition-colors"
                                                    >
                                                        <Bell className="w-4 h-4 text-stone-500 dark:text-stone-400" />
                                                        System Broadcasts
                                                    </Link>
                                                    <Link
                                                        to="/admin/settings"
                                                        className="flex items-center gap-3 px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-[#064E3B] transition-colors"
                                                    >
                                                        <Settings className="w-4 h-4 text-stone-500 dark:text-stone-400" />
                                                        Admin Settings
                                                    </Link>
                                                </>
                                            ) : (
                                                <>
                                                    <Link
                                                        to="/notifications"
                                                        className="flex items-center gap-3 px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-[#064E3B] transition-colors"
                                                    >
                                                        <Bell className="w-4 h-4 text-stone-500 dark:text-stone-400" />
                                                        My Notifications
                                                    </Link>
                                                    <Link
                                                        to="/profile"
                                                        className="flex items-center gap-3 px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-[#064E3B] transition-colors"
                                                    >
                                                        <Settings className="w-4 h-4 text-stone-500 dark:text-stone-400" />
                                                        Account Settings
                                                    </Link>
                                                </>
                                            )}
                                            <div className="h-px bg-stone-100 dark:bg-stone-800 my-1" />
                                            <button
                                                onClick={handleLogout}
                                                className="flex w-full items-center gap-3 px-4 py-2 text-sm font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer text-left"
                                            >
                                                <LogOut className="w-4 h-4 text-red-500 dark:text-red-400" />
                                                Sign Out
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center gap-2 lg:gap-4">
                            <ThemeToggle />
                            <Link
                                to="/login"
                                className="text-sm font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-full px-5 py-2.5 transition-colors"
                            >
                                Log In
                            </Link>
                            <Link
                                to="/register"
                                className="text-sm font-semibold bg-[#064E3B] text-white rounded-full px-5 py-2.5 hover:bg-[#053e2f] transition-colors"
                            >
                                Sign Up
                            </Link>
                        </div>
                    )}
                </div>

                {/* Mobile Hamburger & Theme Toggle */}
                <div className="flex bg-white dark:bg-stone-950 z-50 md:hidden items-center gap-3 transition-colors">
                    <ThemeToggle />
                    <button
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="p-2 text-stone-600 dark:text-stone-300 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] transition-colors"
                        aria-expanded={mobileMenuOpen}
                        aria-label="Toggle navigation menu"
                    >
                        {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                </div>
            </nav>

            {/* Mobile Dropdown Menu */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: '100vh' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="absolute top-full left-0 right-0 bg-white dark:bg-stone-950 border-b border-stone-200 dark:border-stone-800 overflow-y-auto md:hidden overflow-hidden transition-colors shadow-lg"
                    >
                        <div className="flex flex-col px-4 py-6 gap-2">
                            <MobileNavLink to="/" current={location.pathname}>Home</MobileNavLink>
                            {isAuthenticated ? (
                                <>
                                    <MobileNavLink to="/dashboard" current={location.pathname}>Dashboard</MobileNavLink>
                                    <MobileNavLink to="/wall" current={location.pathname}>Explore Logs</MobileNavLink>
                                    <MobileNavLink to="/matches" current={location.pathname}>Matches</MobileNavLink>
                                    <Link
                                        to="/report/new"
                                        className="w-full text-center mt-2 px-4 py-3 bg-[#064E3B] text-white font-semibold rounded-xl shadow-sm"
                                    >
                                        + Report Item
                                    </Link>
                                    {user?.role === 'admin' && (
                                        <MobileNavLink to="/admin" current={location.pathname}>Admin Panel</MobileNavLink>
                                    )}
                                    <div className="h-px w-full bg-stone-100 my-4" />
                                    <button
                                        onClick={handleLogout}
                                        className="w-full text-left px-4 py-3 text-red-600 font-semibold rounded-lg hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-600 outline-none transition-colors"
                                    >
                                        Log Out
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link
                                        to="/login"
                                        className="w-full text-center px-4 py-3 bg-stone-50 dark:bg-stone-900 text-slate-900 dark:text-white font-semibold rounded-lg border border-stone-200 dark:border-stone-800 transition-colors hover:bg-stone-100 dark:hover:bg-stone-800"
                                    >
                                        Log In
                                    </Link>
                                    <Link
                                        to="/register"
                                        className="w-full text-center px-4 py-3 bg-[#064E3B] text-white font-semibold rounded-lg mt-2 transition-colors hover:bg-[#053e2f]"
                                    >
                                        Create Account
                                    </Link>
                                </>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    );
};

const NavLink = ({ to, current, children }) => {
    const isActive = current === to;
    return (
        <Link
            to={to}
            className={`px-3.5 py-1.5 rounded-lg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] ${
                isActive
                    ? 'bg-[#E3EDE8] dark:bg-emerald-950/50 text-[#064E3B] dark:text-emerald-300'
                    : 'text-stone-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-white hover:bg-stone-100/70 dark:hover:bg-stone-800/60'
            }`}
        >
            {children}
        </Link>
    );
};

const MobileNavLink = ({ to, current, children }) => {
    const isActive = current === to;
    return (
        <Link
            to={to}
            className={`px-4 py-3 rounded-lg text-base font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] ${
                isActive
                    ? 'bg-[#E3EDE8] dark:bg-emerald-950/40 text-[#064E3B] dark:text-emerald-300'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-900/50'
            }`}
        >
            {children}
        </Link>
    );
};

export default Navbar;
