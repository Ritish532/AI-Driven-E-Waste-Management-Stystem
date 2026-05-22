import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, LogIn, AlertCircle, Loader2, ArrowRight, User, ShieldCheck, Truck } from 'lucide-react';
import { restGetDoc } from '../firebase/firestoreRest';
import { auth } from '../firebase/config';

const Login = () => {
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const initialRole = queryParams.get('role') || 'user';

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [intendedRole, setIntendedRole] = useState(initialRole);
    const { currentUser, login, loginWithGoogle } = useAuth();
    const navigate = useNavigate();

    const roleConfig = {
        user: { label: 'User', icon: User, color: 'primary' },
        collector: { label: 'Collector', icon: Truck, color: 'blue-500' },
        admin: { label: 'Admin', icon: ShieldCheck, color: 'amber-500' }
    };

    const currentRole = roleConfig[intendedRole] || roleConfig.user;
    const Icon = currentRole.icon;

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setError('');
            setLoading(true);
            const userCred = await login(email, password);
            
            // Fetch role to determine redirect
            try {
                const idToken = await userCred.user.getIdToken();
                const profile = await restGetDoc('users', userCred.user.uid, idToken);
                const actualRole = profile?.role || 'user';
                
                if (actualRole === 'admin') navigate('/admin-dashboard');
                else if (actualRole === 'collector') navigate('/collector-dashboard');
                else navigate('/dashboard');
            } catch (err) {
                 navigate('/dashboard'); // fallback
            }

        } catch (err) {
            setError('Failed to log in. Please check your credentials.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        try {
            setError('');
            setLoading(true);
            const userCred = await loginWithGoogle();
            
            // Fetch role to determine redirect
            try {
                const idToken = await userCred.getIdToken();
                const profile = await restGetDoc('users', userCred.uid, idToken);
                const role = profile?.role || 'user';
                if (role === 'admin') navigate('/admin-dashboard');
                else if (role === 'collector') navigate('/collector-dashboard');
                else navigate('/dashboard');
            } catch (err) {
                 navigate('/dashboard'); // fallback
            }

        } catch (err) {
            setError('Failed to log in with Google.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-[80vh] flex items-center justify-center pt-24 pb-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full glass-panel p-8">
                <div className="text-center mb-8">
                    <div className={`w-16 h-16 bg-${currentRole.color}/20 text-${currentRole.color} rounded-full flex items-center justify-center mx-auto mb-4 border border-${currentRole.color}/30 transition-colors duration-500 shadow-[0_0_15px_rgba(0,0,0,0.5)]`}>
                        <Icon size={32} />
                    </div>
                    <h2 className="text-3xl font-heading font-bold text-white leading-tight">
                        {currentRole.label} <span className="text-gray-500 font-light">Login</span>
                    </h2>
                    <p className="text-gray-400 mt-2">Log in to your specialized portal</p>
                </div>

                {/* Role Switcher */}
                <div className="flex bg-background/50 p-1 rounded-xl border border-white/10 mb-8">
                    {['user', 'collector', 'admin'].map((r) => (
                        <button
                            key={r}
                            onClick={() => setIntendedRole(r)}
                            className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                                intendedRole === r 
                                ? `bg-${roleConfig[r].color}/20 text-${roleConfig[r].color} border border-${roleConfig[r].color}/30` 
                                : 'text-gray-500 hover:text-gray-300'
                            }`}
                        >
                            {r}
                        </button>
                    ))}
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/50 text-red-500 rounded-lg p-4 mb-6 flex items-start space-x-3 text-sm">
                        <AlertCircle size={20} className="shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Email Address</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Mail className="h-5 w-5 text-gray-500" />
                            </div>
                            <input
                                type="email"
                                required
                                className={`block w-full pl-10 pr-3 py-3 border border-white/10 rounded-lg bg-background text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-${currentRole.color} focus:border-transparent transition-all`}
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Lock className="h-5 w-5 text-gray-500" />
                            </div>
                            <input
                                type="password"
                                required
                                className={`block w-full pl-10 pr-3 py-3 border border-white/10 rounded-lg bg-background text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-${currentRole.color} focus:border-transparent transition-all`}
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold transition-all ${
                            loading ? 'opacity-50' : `bg-${currentRole.color} text-background hover:brightness-110 shadow-[0_0_15px_rgba(0,0,0,0.3)]`
                        }`}
                    >
                        {loading ? 'Logging in...' : `Log in as ${currentRole.label}`}
                    </button>
                </form>

                <div className="mt-6">
                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-white/10"></div>
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="px-2 bg-surfaceHighlight text-gray-400">Or continue with</span>
                        </div>
                    </div>

                    <div className="mt-6">
                        <button
                            onClick={handleGoogleLogin}
                            disabled={loading}
                            className="w-full flex justify-center items-center space-x-2 py-3 px-4 border border-white/20 rounded-lg shadow-sm text-sm font-medium text-white bg-white/5 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary focus:ring-offset-background transition-colors"
                        >
                            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                            </svg>
                            <span>Google</span>
                        </button>
                    </div>
                </div>

                <p className="mt-8 text-center text-sm text-gray-400">
                    New to EcoRecycle AI?{' '}
                    <Link to="/signup" className="font-medium text-primary hover:text-primary/80 transition-colors">
                        Create an account
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
