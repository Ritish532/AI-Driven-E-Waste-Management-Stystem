import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
    Home, Camera, MapPin, BarChart, Info, 
    User, LogOut, ChevronRight, Menu, X,
    ShieldCheck, Truck, ClipboardList, HelpCircle, MessageSquare, FlaskConical
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const { currentUser, logout } = useAuth();

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/login');
            setMobileOpen(false);
        } catch (error) {
            console.error("Failed to log out", error);
        }
    };

    const userRole = currentUser?.role || 'user';

    const menuItems = [
        { name: 'Home', path: '/', icon: Home, roles: ['user', 'admin', 'collector', null] },
        { name: 'Dashboard', path: '/dashboard', icon: BarChart, roles: ['user'] },
        { name: 'Admin Panel', path: '/admin-dashboard', icon: ShieldCheck, roles: ['admin'] },
        { name: 'Collector Panel', path: '/collector-dashboard', icon: Truck, roles: ['collector'] },
        { name: 'Scanner', path: '/scanner', icon: Camera, roles: ['user', 'admin', 'collector', null] },
        { name: 'Find Centers', path: '/centers', icon: MapPin, roles: ['user', 'admin', 'collector', null] },
        { name: 'Track Requests', path: '/track', icon: ClipboardList, roles: ['user', 'admin', 'collector'] },
        { name: 'AI Guide', path: '/ai-guide', icon: HelpCircle, roles: ['user', 'admin', 'collector', null] },
        { name: 'Feedback', path: '/feedback', icon: MessageSquare, roles: ['user', 'admin', 'collector'] },
        { name: 'Dataset Lab', path: '/dataset-lab', icon: FlaskConical, roles: ['admin', 'collector'] },
        { name: 'About', path: '/about', icon: Info, roles: ['user', 'admin', 'collector', null] },
    ];

    const filteredMenu = menuItems.filter(item => 
        item.roles.includes(userRole) || (item.roles.includes(null) && !currentUser)
    );

    const isActive = (path) => location.pathname === path;

    const SidebarContent = () => (
        <div className="flex flex-col h-full py-8 px-4">
            {/* Logo */}
            <Link to="/" className="flex items-center space-x-3 px-2 mb-10 group" onClick={() => setMobileOpen(false)}>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white shadow-lg shadow-primary/20 transition-transform duration-300 group-hover:scale-110">
                    <span className="text-xl">♻</span>
                </div>
                {!isCollapsed && (
                    <span className="font-heading font-bold text-xl tracking-tight text-white">
                        EcoRecycle <span className="text-primary">AI</span>
                    </span>
                )}
            </Link>

            {/* Navigation Links */}
            <nav className="flex-1 space-y-2">
                {filteredMenu.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.path);
                    return (
                        <Link
                            key={item.name}
                            to={item.path}
                            onClick={() => setMobileOpen(false)}
                            className={`flex items-center group px-3 py-3 rounded-xl transition-all duration-300 ${
                                active 
                                ? 'bg-primary/20 text-primary border border-primary/20 shadow-[0_0_15px_rgba(61,220,132,0.1)]' 
                                : 'text-gray-400 hover:bg-white/5 hover:text-white border border-transparent'
                            }`}
                        >
                            <Icon size={22} className={`${active ? 'text-primary' : 'group-hover:text-primary-light'} transition-colors`} />
                            {!isCollapsed && (
                                <div className="ml-3 flex-1 flex items-center justify-between">
                                    <span className="font-medium text-sm tracking-wide">{item.name}</span>
                                    {active && <ChevronRight size={14} className="animate-in slide-in-from-left-2" />}
                                </div>
                            )}
                            {isCollapsed && (
                                <div className="absolute left-20 bg-surface border border-white/10 px-3 py-1.5 rounded-lg text-xs font-bold text-white opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">
                                    {item.name}
                                </div>
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* User Profile / Auth */}
            <div className="mt-8 pt-6 border-t border-white/5 space-y-3">
                {currentUser ? (
                    <>
                        <div className={`flex items-center px-3 py-2 ${isCollapsed ? 'justify-center' : 'space-x-3'}`}>
                             <div className="w-9 h-9 rounded-full bg-primary/20 text-primary flex items-center justify-center border border-primary/30 flex-shrink-0">
                                <User size={18} />
                            </div>
                            {!isCollapsed && (
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-white truncate">{currentUser.displayName || currentUser.name || 'User'}</p>
                                    <p className="text-xs text-gray-500 truncate capitalize">{userRole}</p>
                                </div>
                            )}
                        </div>
                        <button
                            onClick={handleLogout}
                            className={`w-full flex items-center px-3 py-3 rounded-xl text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-all ${isCollapsed ? 'justify-center' : 'space-x-3'}`}
                        >
                            <LogOut size={20} />
                            {!isCollapsed && <span className="text-sm font-medium">Log out</span>}
                        </button>
                    </>
                ) : (
                    <div className="space-y-3">
                        <Link 
                            to="/login" 
                            className={`w-full flex items-center px-3 py-3 rounded-xl text-gray-400 hover:bg-white/5 hover:text-white transition-all ${isCollapsed ? 'justify-center' : 'space-x-3'}`}
                            onClick={() => setMobileOpen(false)}
                        >
                            <User size={20} />
                            {!isCollapsed && <span className="text-sm font-medium">Login</span>}
                        </Link>
                        {!isCollapsed && (
                            <Link 
                                to="/signup" 
                                className="w-full btn-primary-premium !py-2.5 !text-xs !rounded-xl text-center block"
                                onClick={() => setMobileOpen(false)}
                            >
                                Get Started
                            </Link>
                        )}
                    </div>
                )}
            </div>

            {/* Collapse Toggle (Desktop only) */}
            <button 
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="hidden md:flex items-center justify-center w-full mt-6 py-2 text-gray-600 hover:text-gray-400 transition-colors"
            >
                {isCollapsed ? <ChevronRight size={20} /> : <div className="w-8 h-1 bg-white/10 rounded-full"></div>}
            </button>
        </div>
    );

    return (
        <>
            {/* Mobile Toggle */}
            <div className="md:hidden fixed top-4 right-4 z-[60]">
                <button 
                    onClick={() => setMobileOpen(!mobileOpen)}
                    className="p-3 bg-surface border border-white/10 rounded-xl text-white shadow-xl"
                >
                    {mobileOpen ? <X size={24} /> : <Menu size={24} />}
                </button>
            </div>

            {/* Desktop Sidebar */}
            <aside 
                className={`fixed top-0 left-0 h-full z-50 glass-panel !rounded-none border-r border-white/5 transition-all duration-500 hidden md:block ${
                    isCollapsed ? 'w-20' : 'w-72'
                }`}
            >
                <SidebarContent />
            </aside>

            {/* Mobile Sidebar Overlay */}
            <div 
                className={`fixed inset-0 bg-background/80 backdrop-blur-sm z-[55] transition-opacity md:hidden ${
                    mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                }`}
                onClick={() => setMobileOpen(false)}
            ></div>
            <aside 
                className={`fixed top-0 left-0 h-full w-72 z-[56] bg-surface border-r border-white/10 transition-transform duration-500 md:hidden ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <SidebarContent />
            </aside>
        </>
    );
};

export default Sidebar;
