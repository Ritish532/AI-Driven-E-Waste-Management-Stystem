import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell
} from 'recharts';
import { Award, Target, Zap, Activity, Smartphone, Plus, X, CheckCircle2, Laptop, Battery, Tv, Printer, Camera } from 'lucide-react';
import { restGetDoc, restPatchDoc, restListDocs } from '../firebase/firestoreRest';
import toast from 'react-hot-toast';

// Device types with point values and CO2/material data
const DEVICE_TYPES = [
    { id: 'smartphone', label: 'Smartphone / Tablet', icon: '📱', points: 50, co2: 30, materials: 15 },
    { id: 'laptop', label: 'Laptop / Notebook', icon: '💻', points: 80, co2: 60, materials: 40 },
    { id: 'desktop', label: 'Desktop Computer', icon: '🖥️', points: 100, co2: 90, materials: 70 },
    { id: 'tv', label: 'TV / Monitor', icon: '📺', points: 90, co2: 75, materials: 55 },
    { id: 'battery', label: 'Batteries / Power Banks', icon: '🔋', points: 30, co2: 20, materials: 10 },
    { id: 'printer', label: 'Printer / Scanner', icon: '🖨️', points: 60, co2: 45, materials: 30 },
    { id: 'other', label: 'Other E-Waste', icon: '♻️', points: 40, co2: 25, materials: 18 },
];

// Mock data for community and city impact
const cityData = [
    { name: 'Mumbai', amount: 4000 },
    { name: 'Delhi', amount: 3000 },
    { name: 'Bangalore', amount: 2000 },
    { name: 'Pune', amount: 2780 },
    { name: 'Chennai', amount: 1890 },
];

const COLORS = ['#3ddc84', '#60a5fa', '#fbbf24', '#f87171'];

// Log Recycling Modal Component
const LogRecyclingModal = ({ onClose, currentUser, onSuccess }) => {
    const [selectedDevice, setSelectedDevice] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(1); // 1 = pick device, 2 = confirm

    const device = DEVICE_TYPES.find(d => d.id === selectedDevice);
    const totalPoints = device ? device.points * quantity : 0;
    const totalCo2 = device ? device.co2 * quantity : 0;
    const totalMaterials = device ? device.materials * quantity : 0;

    const handleSubmit = async () => {
        if (!device || !currentUser?.uid) return;
        setLoading(true);
        try {
            // Get fresh auth token for REST API
            const idToken = await currentUser.getIdToken(true);

            // Read current values via REST (bypasses SDK offline state)
            const current = await Promise.race([
                restGetDoc('users', currentUser.uid, idToken),
                new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 10000))
            ]) || {};

            // Compute new totals
            const newData = {
                ecoPoints: (current.ecoPoints || 0) + totalPoints,
                devicesRecycled: (current.devicesRecycled || 0) + quantity,
                co2Saved: (current.co2Saved || 0) + totalCo2,
                materialsRecovered: (current.materialsRecovered || 0) + totalMaterials,
            };

            // Write via REST PATCH (no SDK, no WebSocket, just plain fetch)
            await Promise.race([
                restPatchDoc('users', currentUser.uid, newData, idToken),
                new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 10000))
            ]);

            toast.success(`🎉 +${totalPoints} EcoPoints earned! Great job recycling!`);
            onSuccess();
            onClose();
        } catch (err) {
            console.error('Failed to log recycling:', err);
            if (err.message === 'timeout') {
                toast.error('Connection timeout — check your internet and try again.');
            } else if (err.message?.includes('PERMISSION_DENIED')) {
                toast.error('Permission denied — update your Firestore security rules.');
            } else {
                toast.error(`Error: ${err?.message || 'Unknown error'}`);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
            <div
                className="relative glass-panel w-full max-w-lg p-6 rounded-2xl border border-white/10 shadow-2xl max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >

                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-2xl font-heading font-bold text-white">Log Recycling</h2>
                        <p className="text-sm text-gray-400 mt-1">Earn EcoPoints for each device you recycle</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
                    >
                        <X size={18} className="text-gray-400" />
                    </button>
                </div>

                {step === 1 ? (
                    <>
                        {/* Device Selection Grid */}
                        <p className="text-sm font-medium text-gray-300 mb-4">Select device type:</p>
                        <div className="flex flex-col space-y-3 mb-5 max-w-sm mx-auto">
                            {DEVICE_TYPES.map(d => (
                                <button
                                    key={d.id}
                                    onClick={() => setSelectedDevice(d.id)}
                                    className={`flex items-center space-x-4 p-4 rounded-xl border transition-all duration-200 ${selectedDevice === d.id
                                        ? 'border-primary bg-primary/10 shadow-[0_0_15px_rgba(61,220,132,0.2)]'
                                        : 'border-white/10 bg-white/5 hover:border-white/30 hover:bg-white/10'
                                        }`}
                                >
                                    <span className="text-3xl shrink-0">{d.icon}</span>
                                    <div className="text-left flex-1">
                                        <p className="text-sm text-white font-bold">{d.label}</p>
                                        <p className="text-xs text-primary font-bold">+{d.points} EcoPoints</p>
                                    </div>
                                </button>
                            ))}
                        </div>

                        {/* Quantity */}
                        <div className="mb-5">
                            <p className="text-sm font-medium text-gray-300 mb-3">Quantity:</p>
                            <div className="flex items-center space-x-4">
                                <button
                                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                                    className="w-10 h-10 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 flex items-center justify-center text-white font-bold text-lg transition-colors"
                                >−</button>
                                <span className="text-2xl font-bold font-mono text-white w-8 text-center">{quantity}</span>
                                <button
                                    onClick={() => setQuantity(q => Math.min(20, q + 1))}
                                    className="w-10 h-10 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 flex items-center justify-center text-white font-bold text-lg transition-colors"
                                >+</button>
                            </div>
                        </div>

                        {/* Preview */}
                        {device && (
                            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-5">
                                <p className="text-sm text-gray-400 mb-2">You will earn:</p>
                                <div className="flex justify-between items-center">
                                    <div className="text-center">
                                        <p className="text-xl font-bold text-primary font-mono">+{totalPoints}</p>
                                        <p className="text-xs text-gray-400">EcoPoints</p>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xl font-bold text-blue-400 font-mono">+{totalCo2}kg</p>
                                        <p className="text-xs text-gray-400">CO₂ Saved</p>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xl font-bold text-purple-400 font-mono">+{totalMaterials}g</p>
                                        <p className="text-xs text-gray-400">Materials</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        <button
                            disabled={!selectedDevice}
                            onClick={() => setStep(2)}
                            className="w-full py-3 rounded-xl font-bold text-background bg-primary hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            Continue →
                        </button>
                    </>
                ) : (
                    <>
                        {/* Confirm Step */}
                        <div className="flex flex-col items-center text-center py-4">
                            <span className="text-6xl mb-4">{device?.icon}</span>
                            <h3 className="text-xl font-bold text-white mb-1">{device?.label}</h3>
                            <p className="text-gray-400 mb-6">Quantity: <span className="text-white font-bold">{quantity}</span></p>

                            <div className="w-full bg-primary/5 border border-primary/20 rounded-xl p-5 mb-6">
                                <p className="text-sm text-gray-400 mb-4 font-medium uppercase tracking-wider">Impact Summary</p>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                                        <p className="text-gray-400 text-sm">EcoPoints</p>
                                        <p className="text-xl font-bold text-primary font-mono">+{totalPoints}</p>
                                    </div>
                                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                                        <p className="text-gray-400 text-sm">CO₂ Saved</p>
                                        <p className="text-xl font-bold text-blue-400 font-mono">+{totalCo2}kg</p>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <p className="text-gray-400 text-sm">Materials Recovered</p>
                                        <p className="text-xl font-bold text-purple-400 font-mono">+{totalMaterials}g</p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex w-full space-x-3">
                                <button
                                    onClick={() => setStep(1)}
                                    className="flex-1 py-3 rounded-xl font-bold text-white bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
                                >
                                    ← Back
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={loading}
                                    className="flex-1 py-3 rounded-xl font-bold text-background bg-primary hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center justify-center space-x-2"
                                >
                                    {loading ? (
                                        <span>Saving...</span>
                                    ) : (
                                        <>
                                            <CheckCircle2 size={18} />
                                            <span>Confirm & Earn</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

const Dashboard = () => {
    const { currentUser } = useAuth();
    const [userData, setUserData] = useState({
        ecoPoints: 0,
        devicesRecycled: 0,
        co2Saved: 0,
        materialsRecovered: 0
    });
    const [showModal, setShowModal] = useState(false);

    const [leaderboard, setLeaderboard] = useState([]);

    const fetchUserData = async () => {
        if (!currentUser?.uid) return;
        try {
            const idToken = await currentUser.getIdToken();
            const data = await restGetDoc('users', currentUser.uid, idToken);

            // If profile is missing name or email, patch it from Firebase Auth
            const needsPatch = data && (!data.name && !data.email);
            if (needsPatch) {
                const patch = {};
                if (currentUser.displayName) patch.name = currentUser.displayName;
                if (currentUser.email) patch.email = currentUser.email;
                if (Object.keys(patch).length > 0) {
                    await restPatchDoc('users', currentUser.uid, patch, idToken);
                    Object.assign(data, patch);
                }
            }

            if (data) {
                setUserData({
                    ecoPoints: data.ecoPoints || 0,
                    devicesRecycled: data.devicesRecycled || 0,
                    co2Saved: data.co2Saved || 0,
                    materialsRecovered: data.materialsRecovered || 0,
                    city: data.city || 'Unknown',
                    name: data.name || currentUser.displayName || null,
                });
            }
        } catch (err) {
            console.warn('Could not load user data:', err.message);
        }
    };

    const fetchLeaderboard = async () => {
        if (!currentUser?.uid) return;
        try {
            const idToken = await currentUser.getIdToken();
            const allUsers = await restListDocs('users', idToken);
            const sorted = allUsers
                .sort((a, b) => (b.ecoPoints || 0) - (a.ecoPoints || 0))
                .map((u, i) => {
                    const isMe = u._id === currentUser.uid;
                    // For the current user, fall back to Firebase Auth profile if Firestore is missing it
                    const displayName = u.name
                        || u.email?.split('@')[0]
                        || (isMe ? (currentUser.displayName || currentUser.email?.split('@')[0]) : 'Anonymous');
                    return {
                        rank: i + 1,
                        name: displayName,
                        points: u.ecoPoints || 0,
                        isUser: isMe,
                    };
                });
            setLeaderboard(sorted);
        } catch (err) {
            console.warn('Could not load leaderboard:', err.message);
        }
    };

    const refreshAll = async () => {
        await Promise.all([fetchUserData(), fetchLeaderboard()]);
    };

    useEffect(() => {
        refreshAll();
    }, [currentUser]);

    // If user has 0 devices, show mock data for the pie chart so it's not empty
    const compositionData = userData.devicesRecycled > 0 ? [
        { name: 'Smartphones', value: Math.floor(userData.devicesRecycled * 0.5) || 1 },
        { name: 'Laptops', value: Math.floor(userData.devicesRecycled * 0.3) || 0 },
        { name: 'Batteries', value: Math.floor(userData.devicesRecycled * 0.2) || 0 }
    ].filter(d => d.value > 0) : [
        { name: 'Smartphones', value: 45 },
        { name: 'Laptops', value: 30 },
        { name: 'Batteries', value: 25 },
    ];

    return (
        <div className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10">
                <div>
                    <h1 className="text-3xl font-heading font-bold text-white mb-2">
                        Welcome back, {userData.name || currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Eco Warrior'}!
                    </h1>
                    <p className="text-gray-400">Track your environmental impact and rewards here.</p>
                </div>
                <div className="mt-4 md:mt-0 flex space-x-4">
                    <button
                        onClick={() => setShowModal(true)}
                        className="bg-primary text-background px-5 py-2.5 rounded-lg hover:bg-primary/90 transition-colors font-bold text-sm flex items-center space-x-2 shadow-[0_0_20px_rgba(61,220,132,0.3)]"
                    >
                        <Plus size={18} />
                        <span>Log Recycling</span>
                    </button>
                    <Link to="/ai-guide" className="bg-surfaceHighlight text-white border border-white/10 px-4 py-2.5 rounded-lg hover:bg-white/5 transition-colors font-medium text-sm flex items-center">
                        Ask AI
                    </Link>
                </div>
            </div>

            {/* Top Stats Cards */}
            <div className="flex flex-col space-y-4 mb-10 max-w-2xl">
                {[
                    { title: 'Total EcoPoints', value: userData.ecoPoints, icon: Award, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
                    { title: 'Devices Recycled', value: userData.devicesRecycled, icon: Smartphone, color: 'text-primary', bg: 'bg-primary/10' },
                    { title: 'CO₂ Saved (kg)', value: userData.co2Saved, icon: Zap, color: 'text-blue-400', bg: 'bg-blue-400/10' },
                    { title: 'Materials Recovered (g)', value: userData.materialsRecovered, icon: Activity, color: 'text-purple-400', bg: 'bg-purple-400/10' },
                ].map((stat, i) => (
                    <div key={i} className="glass-panel p-6 flex items-center justify-between relative overflow-hidden group hover:bg-white/5 transition-colors">
                        <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full ${stat.bg} blur-xl group-hover:scale-150 transition-transform duration-500`}></div>
                        <div className="flex items-center space-x-6 relative z-10 transition-transform group-hover:translate-x-2">
                             <div className={`p-4 rounded-2xl ${stat.bg} ${stat.color} shadow-lg shadow-black/20`}>
                                <stat.icon size={28} />
                            </div>
                            <div>
                                <p className="text-gray-400 text-sm font-medium mb-1">{stat.title}</p>
                                <p className="text-3xl font-bold font-mono text-white">
                                    {stat.value.toLocaleString()}
                                </p>
                            </div>
                        </div>
                        <div className="relative z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                             <Plus className="text-primary/40" size={24} />
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex flex-col space-y-10 max-w-4xl">
                {/* Main Content Vertical Stack */}
                <div className="space-y-10 w-full">

                    <div className="glass-panel p-6">
                        <h3 className="text-xl font-heading font-bold text-white mb-6">City-Level E-Waste Impact (kg)</h3>
                        <div className="h-72 w-full" style={{ minHeight: '200px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={cityData} margin={{ top: 5, right: 30, left: -20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" vertical={false} />
                                    <XAxis dataKey="name" stroke="#9ca3af" axisLine={false} tickLine={false} />
                                    <YAxis stroke="#9ca3af" axisLine={false} tickLine={false} />
                                    <Tooltip
                                        cursor={{ fill: '#ffffff05' }}
                                        contentStyle={{ backgroundColor: '#1a291a', borderColor: '#3ddc8433', borderRadius: '8px', color: '#fff' }}
                                        itemStyle={{ color: '#3ddc84' }}
                                    />
                                    <Bar dataKey="amount" fill="#3ddc84" radius={[4, 4, 0, 0]} maxBarSize={50} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="glass-panel p-6">
                        <h3 className="text-xl font-heading font-bold text-white mb-6">Your Device Composition</h3>
                        <div className="flex flex-col md:flex-row items-center justify-between">
                            <div className="h-64 w-full md:w-1/2" style={{ minHeight: '200px', minWidth: '100px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={compositionData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                            stroke="none"
                                        >
                                            {compositionData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#1a291a', borderColor: '#3ddc8433', borderRadius: '8px', color: '#fff' }}
                                            itemStyle={{ color: '#fff' }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="w-full md:w-1/2 mt-6 md:mt-0 space-y-4">
                                {compositionData.map((item, index) => (
                                    <div key={index} className="flex items-center justify-between">
                                        <div className="flex items-center space-x-2">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                                            <span className="text-gray-300">{item.name}</span>
                                        </div>
                                        <span className="font-mono text-white font-bold">{item.value}%</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        {userData.devicesRecycled === 0 && (
                            <div className="mt-4 text-center">
                                <p className="text-sm text-yellow-500 bg-yellow-500/10 py-2 rounded-lg">
                                    Log your first device to see real personalized data!
                                </p>
                                <button
                                    onClick={() => setShowModal(true)}
                                    className="mt-3 inline-flex items-center space-x-2 text-primary text-sm font-medium hover:underline"
                                >
                                    <Plus size={16} />
                                    <span>Log a device now</span>
                                </button>
                            </div>
                        )}
                    </div>

                </div>

                {/* Sidebar Features Stack */}
                <div className="space-y-10 w-full pb-12 border-t border-white/5 pt-10">

                    {/* Profile Card */}
                    <div className="glass-panel p-6">
                        <div className="flex flex-col items-center text-center">
                            {/* Avatar */}
                            {currentUser?.photoURL ? (
                                <img
                                    src={currentUser.photoURL}
                                    alt="Profile"
                                    className="w-20 h-20 rounded-full border-2 border-primary/50 mb-4 object-cover"
                                />
                            ) : (
                                <div className="w-20 h-20 rounded-full bg-primary/20 border-2 border-primary/50 flex items-center justify-center mb-4">
                                    <span className="text-3xl font-bold text-primary">
                                        {(userData.name || currentUser?.displayName || currentUser?.email || 'U')[0].toUpperCase()}
                                    </span>
                                </div>
                            )}

                            {/* Name */}
                            <h3 className="text-xl font-bold font-heading text-white mb-0.5">
                                {userData.name || currentUser?.displayName || 'Eco Warrior'}
                            </h3>

                            {/* Auth provider badge */}
                            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full mb-4 ${currentUser?.providerData?.[0]?.providerId === 'google.com'
                                ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                : 'bg-primary/10 text-primary border border-primary/30'
                                }`}>
                                {currentUser?.providerData?.[0]?.providerId === 'google.com' ? '🔵 Google Account' : '📧 Email Account'}
                            </span>

                            {/* Details */}
                            <div className="w-full space-y-2 text-left">
                                <div className="flex items-center space-x-3 p-2.5 bg-white/5 rounded-lg">
                                    <span className="text-gray-400 text-sm">📧</span>
                                    <span className="text-sm text-gray-300 truncate">{currentUser?.email || '—'}</span>
                                </div>
                                {userData.city && userData.city !== 'Unknown' && (
                                    <div className="flex items-center space-x-3 p-2.5 bg-white/5 rounded-lg">
                                        <span className="text-gray-400 text-sm">📍</span>
                                        <span className="text-sm text-gray-300">{userData.city}</span>
                                    </div>
                                )}
                                <div className="flex items-center space-x-3 p-2.5 bg-white/5 rounded-lg">
                                    <span className="text-gray-400 text-sm">📅</span>
                                    <span className="text-sm text-gray-300">
                                        Joined {currentUser?.metadata?.creationTime
                                            ? new Date(currentUser.metadata.creationTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                                            : '—'
                                        }
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Quick Log CTA */}
                    <div className="glass-panel p-6 border-primary/30 bg-primary/5">
                        <h3 className="text-lg font-heading font-bold text-white mb-2 flex items-center">
                            <Plus className="mr-2 text-primary" size={20} /> Ready to Recycle?
                        </h3>
                        <p className="text-sm text-gray-400 mb-4">Log your e-waste to earn EcoPoints and track your environmental impact.</p>
                        <button
                            onClick={() => setShowModal(true)}
                            className="w-full flex justify-center items-center space-x-2 py-3 px-4 bg-primary text-background font-bold rounded-lg hover:bg-primary/90 transition-colors shadow-[0_0_20px_rgba(61,220,132,0.25)]"
                        >
                            <Plus size={18} />
                            <span>Log New Recycling</span>
                        </button>
                    </div>

                    {/* AI Scanner CTA */}
                    <div className="glass-panel p-6 border-blue-500/30 bg-blue-500/5 transition-all hover:bg-blue-500/10 group">
                        <h3 className="text-lg font-heading font-bold text-white mb-2 flex items-center">
                            <Camera className="mr-2 text-blue-400 group-hover:scale-110 transition-transform" size={20} /> AI Eco Scanner
                        </h3>
                        <p className="text-sm text-gray-400 mb-4">Unsure what to do with a device? Take a photo and let our AI guide you with an instant review.</p>
                        <Link
                            to="/scanner"
                            className="w-full flex justify-center items-center space-x-2 py-3 px-4 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-500 transition-colors shadow-[0_0_20px_rgba(59,130,246,0.3)]"
                        >
                            <Camera size={18} />
                            <span>Identify with AI</span>
                        </Link>
                    </div>

                    {/* Badge System */}
                    <div className="glass-panel p-6">
                        <h3 className="text-xl font-heading font-bold text-white mb-6 flex items-center">
                            <Award className="mr-2 text-primary" /> Earned Badges
                        </h3>
                        <div className="flex flex-col space-y-4">
                            <div className="flex items-center space-x-6 p-4 bg-white/5 border border-primary/30 rounded-xl relative group">
                                <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center transition-transform group-hover:scale-110">
                                    <span className="text-3xl">🌱</span>
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-white">Starter Badge</p>
                                    <p className="text-xs text-gray-500">Log your first device</p>
                                </div>
                            </div>
                            <div className={`flex items-center space-x-6 p-4 bg-white/5 border ${userData.devicesRecycled >= 5 ? 'border-primary/50' : 'border-white/10 opacity-50'} rounded-xl relative group`}>
                                <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${userData.devicesRecycled >= 5 ? 'bg-primary/20' : 'bg-gray-800'}`}>
                                    <span className="text-3xl">{userData.devicesRecycled >= 5 ? '🏅' : '🔒'}</span>
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-white">Level 5 Recycler</p>
                                    <p className="text-xs text-gray-500">Recycle 5 devices</p>
                                </div>
                            </div>
                            <div className={`flex items-center space-x-6 p-4 bg-white/5 border ${userData.ecoPoints >= 500 ? 'border-yellow-500/50' : 'border-white/10 opacity-50'} rounded-xl relative group`}>
                                <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${userData.ecoPoints >= 500 ? 'bg-yellow-500/20' : 'bg-gray-800'}`}>
                                    <span className="text-3xl">{userData.ecoPoints >= 500 ? '👑' : '🔒'}</span>
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-white">Gold Warrior</p>
                                    <p className="text-xs text-gray-500">Reach 500 points</p>
                                </div>
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-6 text-center italic">Complete more actions to unlock more badges!</p>
                    </div>

                    {/* Leaderboard */}
                    <div className="glass-panel p-6">
                        <h3 className="text-xl font-heading font-bold text-white mb-1 flex items-center">
                            <Target className="mr-2 text-blue-400" /> Leaderboard
                        </h3>
                        <p className="text-xs text-gray-500 mb-5">All registered users · sorted by EcoPoints</p>
                        <div className="space-y-3">
                            {leaderboard.length === 0 ? (
                                <p className="text-sm text-gray-500 text-center py-4">No users yet — be the first!</p>
                            ) : (
                                leaderboard.slice(0, 10).map((user, i) => (
                                    <div key={i} className={`flex items-center justify-between p-3 rounded-lg transition-colors ${user.isUser
                                        ? 'bg-primary/15 border border-primary/40'
                                        : 'bg-white/5 border border-white/5'
                                        }`}>
                                        <div className="flex items-center space-x-3">
                                            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${user.rank === 1 ? 'bg-yellow-500 text-black' :
                                                user.rank === 2 ? 'bg-gray-300 text-black' :
                                                    user.rank === 3 ? 'bg-amber-700 text-white' :
                                                        'bg-surfaceHighlight text-gray-400'
                                                }`}>
                                                {user.rank === 1 ? '🥇' : user.rank === 2 ? '🥈' : user.rank === 3 ? '🥉' : user.rank}
                                            </span>
                                            <span className={`font-medium truncate max-w-[120px] ${user.isUser ? 'text-primary font-bold' : 'text-gray-300'
                                                }`}>
                                                {user.name}{user.isUser ? ' (you)' : ''}
                                            </span>
                                        </div>
                                        <span className="font-mono text-white text-sm shrink-0">{user.points.toLocaleString()} pts</span>
                                    </div>
                                ))
                            )}
                        </div>
                        {/* Show current user's rank if outside top 10 */}
                        {(() => {
                            const me = leaderboard.find(u => u.isUser);
                            if (me && me.rank > 10) {
                                return (
                                    <div className="mt-3 pt-3 border-t border-white/10">
                                        <div className="flex items-center justify-between p-3 rounded-lg bg-primary/15 border border-primary/40">
                                            <div className="flex items-center space-x-3">
                                                <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-surfaceHighlight text-gray-400">{me.rank}</span>
                                                <span className="font-bold text-primary">{me.name} (you)</span>
                                            </div>
                                            <span className="font-mono text-white text-sm">{me.points.toLocaleString()} pts</span>
                                        </div>
                                    </div>
                                );
                            }
                            return null;
                        })()}
                    </div>

                </div>
            </div>

            {/* Log Recycling Modal */}
            {showModal && (
                <LogRecyclingModal
                    onClose={() => setShowModal(false)}
                    currentUser={currentUser}
                    onSuccess={refreshAll}
                />
            )}
        </div>
    );
};

export default Dashboard;
