import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, User, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isMoreOpen, setIsMoreOpen] = useState(false);
    const moreMenuRef = useRef(null);
    const location = useLocation();
    const navigate = useNavigate();
    const { currentUser, logout } = useAuth();

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/login');
            setIsOpen(false);
            setIsMoreOpen(false);
        } catch (error) {
            console.error("Failed to log out", error);
        }
    };

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (moreMenuRef.current && !moreMenuRef.current.contains(event.target)) {
                setIsMoreOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const userRole = currentUser?.role || 'user';

    const getPrimaryLinks = () => {
        if (!currentUser) return [{ name: 'Home', path: '/' }, { name: 'Scanner', path: '/scanner' }, { name: 'Centers', path: '/centers' }];
        if (userRole === 'admin') return [{ name: 'Admin Dashboard', path: '/admin-dashboard' }, { name: 'Scanner', path: '/scanner' }, { name: 'Centers', path: '/centers' }];
        if (userRole === 'collector') return [{ name: 'Collector Dashboard', path: '/collector-dashboard' }, { name: 'Scanner', path: '/scanner' }];
        return [{ name: 'Home', path: '/' }, { name: 'Dashboard', path: '/dashboard' }, { name: 'Scanner', path: '/scanner' }, { name: 'Centers', path: '/centers' }];
    };

    const getSecondaryLinks = () => {
        if (userRole === 'admin') return [{ name: 'Home', path: '/' }, { name: 'Track', path: '/track' }, { name: 'About', path: '/about' }];
        if (userRole === 'collector') return [{ name: 'Home', path: '/' }, { name: 'Centers', path: '/centers' }, { name: 'About', path: '/about' }];
        return [{ name: 'AI Guide', path: '/ai-guide' }, { name: 'Track', path: '/track' }, { name: 'About', path: '/about' }];
    };

    const primaryLinks = getPrimaryLinks();
    const secondaryLinks = getSecondaryLinks();

    const isActive = (path) => location.pathname === path;

    return (
        <nav className="fixed w-full z-50 glass-panel !rounded-none border-b border-white/5 top-0 left-0 right-0 animate-fade-in">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-20 items-center">
                    {/* Logo */}
                    <Link to="/" className="flex items-center space-x-2 group">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white shadow-lg shadow-primary/20 group-hover:scale-110 transition-transform duration-300">
                            <span className="text-xl">♻</span>
                        </div>
                        <span className="font-heading font-bold text-xl tracking-tight text-white group-hover:text-primary transition-colors">
                            EcoRecycle <span className="text-primary-light">AI</span>
                        </span>
                    </Link>

                    {/* Desktop Nav */}
                    <div className="hidden md:flex space-x-8 items-center">
                        {primaryLinks.map((link) => (
                            <Link
                                key={link.name}
                                to={link.path}
                                className={`text-sm font-medium transition-colors hover:text-primary ${isActive(link.path) ? 'text-primary' : 'text-gray-300'
                                    }`}
                            >
                                {link.name}
                            </Link>
                        ))}

                        {/* More Dropdown */}
                        <div className="relative" ref={moreMenuRef}>
                            <button
                                onClick={() => setIsMoreOpen(!isMoreOpen)}
                                className={`flex items-center space-x-1 text-sm font-medium transition-colors hover:text-primary ${secondaryLinks.some(l => isActive(l.path)) ? 'text-primary' : 'text-gray-300'
                                    }`}
                            >
                                <span>More</span>
                                <ChevronDown size={14} className={`transition-transform duration-300 ${isMoreOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isMoreOpen && (
                                <div className="absolute top-full right-0 mt-2 w-48 glass-panel border border-white/10 py-2 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
                                    {secondaryLinks.map((link) => (
                                        <Link
                                            key={link.name}
                                            to={link.path}
                                            onClick={() => setIsMoreOpen(false)}
                                            className={`block px-4 py-2 text-sm transition-colors hover:bg-white/5 ${isActive(link.path) ? 'text-primary bg-primary/5' : 'text-gray-300'
                                                }`}
                                        >
                                            {link.name}
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex items-center space-x-4 ml-4 border-l border-white/10 pl-4">
                            {currentUser ? (
                                <div className="flex items-center space-x-4">
                                    <Link to={userRole === 'admin' ? '/admin-dashboard' : userRole === 'collector' ? '/collector-dashboard' : '/dashboard'} className="flex items-center space-x-2 text-sm font-medium text-gray-300 hover:text-white transition-colors">
                                        <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center border border-primary/30">
                                            <User size={16} />
                                        </div>
                                        <span>{currentUser.displayName || currentUser.name || 'User'}</span>
                                    </Link>
                                    <button
                                        onClick={handleLogout}
                                        className="text-sm font-medium text-gray-400 hover:text-red-400 transition-colors flex items-center space-x-1"
                                    >
                                        <LogOut size={16} />
                                        <span>Logout</span>
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <Link to="/login" className="text-sm font-medium text-gray-400 hover:text-white transition-colors">
                                        Login
                                    </Link>
                                    <Link to="/signup" className="btn-primary-premium !py-2 !px-5 text-sm">
                                        Sign Up
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Mobile menu button */}
                    <div className="md:hidden flex items-center">
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className="text-gray-300 hover:text-white focus:outline-none"
                        >
                            {isOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Nav */}
            {isOpen && (
                <div className="md:hidden bg-surface border-b border-white/10">
                    <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
                        {[...primaryLinks, ...secondaryLinks].map((link) => (
                            <Link
                                key={link.name}
                                to={link.path}
                                onClick={() => setIsOpen(false)}
                                className={`block px-3 py-2 rounded-md text-base font-medium ${isActive(link.path) ? 'text-primary bg-primary/10' : 'text-gray-300 hover:text-white hover:bg-white/5'
                                    }`}
                            >
                                {link.name}
                            </Link>
                        ))}
                        <div className="pt-4 pb-2 border-t border-white/10">
                            {currentUser ? (
                                <>
                                    <Link
                                        to={userRole === 'admin' ? '/admin-dashboard' : userRole === 'collector' ? '/collector-dashboard' : '/dashboard'}
                                        onClick={() => setIsOpen(false)}
                                        className="flex items-center space-x-2 px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:text-white hover:bg-white/5"
                                    >
                                        <User size={18} />
                                        <span>{currentUser.displayName || currentUser.name || 'User Profile'}</span>
                                    </Link>
                                    <button
                                        onClick={handleLogout}
                                        className="w-full flex items-center space-x-2 px-3 py-2 mt-2 rounded-md text-base font-medium text-red-400 hover:bg-white/5"
                                    >
                                        <LogOut size={18} />
                                        <span>Logout</span>
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link
                                        to="/login"
                                        onClick={() => setIsOpen(false)}
                                        className="block px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:text-white hover:bg-white/5"
                                    >
                                        Login
                                    </Link>
                                    <Link
                                        to="/signup"
                                        onClick={() => setIsOpen(false)}
                                        className="block px-3 py-2 mt-2 rounded-md text-base font-medium bg-primary/20 text-primary hover:bg-primary/30"
                                    >
                                        Sign Up
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar
