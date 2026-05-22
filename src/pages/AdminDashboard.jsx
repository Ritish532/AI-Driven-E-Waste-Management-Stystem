import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Users, Box, Truck, CheckCircle, MapPin, Calendar, ArrowRight, Star, MessageSquare, FlaskConical } from 'lucide-react';
import { restListDocs, restPatchDoc } from '../firebase/firestoreRest';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
    const { currentUser, logout } = useAuth();
    const [stats, setStats] = useState({ users: 0, items: 0, activeRequests: 0, feedback: 0, trainingSamples: 0 });
    const [allPickups, setAllPickups] = useState([]);
    const [collectors, setCollectors] = useState([]);
    const [feedback, setFeedback] = useState([]);
    const [loading, setLoading] = useState(true);
    const [assigning, setAssigning] = useState(null); // stores pickup ID currently being assigned

    useEffect(() => {
        const fetchStats = async () => {
            if (!currentUser?.uid) return;
            try {
                const idToken = await currentUser.getIdToken();
                const [allUsers, allPickups, feedbackList, datasetList] = await Promise.all([
                    restListDocs('users', idToken),
                    restListDocs('pickups', idToken),
                    restListDocs('feedback', idToken),
                    restListDocs('dataset', idToken)
                ]);

                // Calculate stats
                const totalUsers = allUsers.length;
                let totalItems = 0;
                let activeReqs = 0;

                const sortedPickups = allPickups.sort((a, b) => b.createdAt - a.createdAt);
                setAllPickups(sortedPickups);

                // Filter collectors
                const collectorList = allUsers.filter(u => u.role === 'collector');
                setCollectors(collectorList);

                sortedPickups.forEach(pickup => {
                    if (pickup.status === 'processed') {
                        totalItems += (pickup.quantity || 1);
                    } else if (pickup.status !== 'cancelled' && pickup.status !== 'rejected') {
                        activeReqs++;
                    }
                });

                setFeedback(feedbackList.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));

                setStats({ 
                    users: totalUsers, 
                    items: totalItems, 
                    activeRequests: activeReqs, 
                    feedback: feedbackList.length,
                    trainingSamples: datasetList.length 
                });
            } catch (err) {
                console.error("Failed to fetch admin stats:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, [currentUser]);

    const handleAssignCollector = async (pickupId, collectorId, forceUpdateStatus = null) => {
        if (!collectorId) return;
        setAssigning(pickupId);
        try {
            const idToken = await currentUser.getIdToken();
            const collector = collectors.find(c => c._id === collectorId || c.uid === collectorId);
            const updates = { 
                assignedCollectorId: collectorId,
                assignedCollectorName: collector?.name || 'Assigned Collector',
                status: forceUpdateStatus || 'accepted',
                updatedAt: Date.now()
            };
            
            await restPatchDoc('pickups', pickupId, updates, idToken);
            
            // Update local state
            setAllPickups(prev => prev.map(p => p._id === pickupId ? { ...p, ...updates } : p));
            toast.success('Pickup assigned successfully');
        } catch (error) {
            console.error('Error assigning collector:', error);
            toast.error('Failed to assign collector');
        } finally {
            setAssigning(null);
        }
    };

    return (
        <div className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-10">
                <div>
                    <h1 className="text-3xl font-heading font-bold text-white mb-2">Admin Dashboard</h1>
                    <p className="text-gray-400">Welcome back, {currentUser?.name || 'Administrator'}</p>
                </div>
                <button
                    onClick={logout}
                    className="flex items-center space-x-2 bg-red-500/10 text-red-500 px-4 py-2 rounded-lg hover:bg-red-500/20 transition-colors"
                >
                    <LogOut size={18} />
                    <span>Logout</span>
                </button>
            </div>

            <div className="flex flex-col space-y-4 mb-8 max-w-2xl">
                <div className="glass-panel p-6 border-white/5 flex items-center justify-between group hover:bg-white/5 transition-colors">
                    <div className="flex items-center space-x-4">
                        <div className="p-3 bg-blue-500/20 text-blue-400 rounded-xl group-hover:scale-110 transition-transform"><Users size={24} /></div>
                        <div>
                            <p className="text-sm text-gray-400 font-medium">Total Users</p>
                            <p className="text-3xl font-bold text-white">{loading ? '...' : stats.users}</p>
                        </div>
                    </div>
                </div>
                <div className="glass-panel p-6 border-white/5 flex items-center justify-between group hover:bg-white/5 transition-colors">
                    <div className="flex items-center space-x-4">
                        <div className="p-3 bg-green-500/20 text-green-400 rounded-xl group-hover:scale-110 transition-transform"><Box size={24} /></div>
                        <div>
                            <p className="text-sm text-gray-400 font-medium">Items Processed</p>
                            <p className="text-3xl font-bold text-white">{loading ? '...' : stats.items}</p>
                        </div>
                    </div>
                </div>
                <div className="glass-panel p-6 border-white/5 flex items-center justify-between group hover:bg-white/5 transition-colors">
                    <div className="flex items-center space-x-4">
                        <div className="p-3 bg-yellow-500/20 text-yellow-400 rounded-xl group-hover:scale-110 transition-transform"><Truck size={24} /></div>
                        <div>
                            <p className="text-sm text-gray-400 font-medium">Active Requests</p>
                            <p className="text-3xl font-bold text-white">{loading ? '...' : stats.activeRequests}</p>
                        </div>
                    </div>
                </div>
                <div className="glass-panel p-6 border-white/5 flex items-center justify-between group hover:bg-white/5 transition-colors">
                    <div className="flex items-center space-x-4">
                        <div className="p-3 bg-purple-500/20 text-purple-400 rounded-xl group-hover:scale-110 transition-transform"><Star size={24} /></div>
                        <div>
                            <p className="text-sm text-gray-400 font-medium">User Reviews</p>
                            <p className="text-3xl font-bold text-white">{loading ? '...' : stats.feedback}</p>
                        </div>
                    </div>
                </div>
                <div className="glass-panel p-6 border-white/5 flex items-center justify-between group hover:bg-white/5 transition-colors">
                    <div className="flex items-center space-x-4">
                        <div className="p-3 bg-amber-500/20 text-amber-400 rounded-xl group-hover:scale-110 transition-transform"><FlaskConical size={24} /></div>
                        <div>
                            <p className="text-sm text-gray-400 font-medium">Forensic Samples</p>
                            <p className="text-3xl font-bold text-white">{loading ? '...' : stats.trainingSamples}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Feedback Section */}
            <div className="glass-panel p-8 border-white/5 mb-8">
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center space-x-4">
                        <div className="p-3 bg-primary/20 text-primary rounded-2xl"><Star size={24} /></div>
                        <div>
                            <h2 className="text-2xl font-bold text-white">Recent Feedback</h2>
                            <p className="text-sm text-gray-400">What users are saying about the platform</p>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    {loading ? (
                        <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
                    ) : feedback.length === 0 ? (
                        <div className="text-center py-12 bg-white/5 rounded-3xl border border-dashed border-white/10">
                            <p className="text-gray-500">No feedback submissions yet.</p>
                        </div>
                    ) : (
                        feedback.map((f, i) => (
                            <div key={i} className="glass-panel p-6 border-white/5 hover:bg-white/5 transition-all group">
                                <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-4">
                                    <div className="flex items-center space-x-4">
                                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                            {f.userName?.[0]?.toUpperCase() || 'U'}
                                        </div>
                                        <div>
                                            <p className="text-white font-bold">{f.userName}</p>
                                            <p className="text-xs text-gray-500">{new Date(f.timestamp).toLocaleDateString()}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center space-x-1">
                                        {[...Array(5)].map((_, i) => (
                                            <Star key={i} size={16} className={i < f.rating ? "text-yellow-400 fill-yellow-400" : "text-gray-700"} />
                                        ))}
                                        <span className={`ml-3 px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest ${
                                            f.type === 'bug' ? 'bg-red-500/20 text-red-400' : 
                                            f.type === 'praise' ? 'bg-blue-500/20 text-blue-400' : 
                                            'bg-green-500/20 text-primary'
                                        }`}>
                                            {f.type}
                                        </span>
                                    </div>
                                </div>
                                <p className="text-gray-400 leading-relaxed italic">"{f.message}"</p>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <div className="glass-panel p-6 border-white/5">
                <h2 className="text-xl font-bold text-white mb-6">Manage Pickup Requests</h2>
                
                {loading ? (
                    <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
                ) : allPickups.length === 0 ? (
                    <div className="text-center p-8 text-gray-400">
                        <p>No pickup requests available.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-white/10 text-gray-400 text-sm">
                                    <th className="pb-3 font-medium">Date</th>
                                    <th className="pb-3 font-medium">User & Address</th>
                                    <th className="pb-3 font-medium">Items</th>
                                    <th className="pb-3 font-medium">Status</th>
                                    <th className="pb-3 font-medium text-right">Assign Collector</th>
                                </tr>
                            </thead>
                            <tbody>
                                {allPickups.map((pickup) => (
                                    <tr key={pickup._id} className="border-b border-white/5 hover:bg-white/5 transition-colors group">
                                        <td className="py-4 text-sm text-gray-300">
                                            {new Date(pickup.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="py-4">
                                            <p className="text-sm font-bold text-white">{pickup.userName}</p>
                                            <p className="text-xs text-gray-400 flex items-center mt-1 truncate max-w-[200px]">
                                                <MapPin size={10} className="mr-1 inline" /> {pickup.address}
                                            </p>
                                        </td>
                                        <td className="py-4 text-sm">
                                            <span className="capitalize text-gray-300">{pickup.device}</span>
                                            <span className="text-xs text-gray-500 ml-1">x{pickup.quantity}</span>
                                        </td>
                                        <td className="py-4">
                                            <span className={`px-2 py-1 rounded text-xs font-bold capitalize ${
                                                pickup.status === 'requested' ? 'bg-yellow-500/20 text-yellow-500' :
                                                pickup.status === 'processed' ? 'bg-green-500/20 text-green-500' :
                                                pickup.status === 'rejected' ? 'bg-red-500/20 text-red-500' :
                                                pickup.status === 'offered' ? 'bg-blue-500/20 text-blue-500' :
                                                pickup.status === 'assessed' ? 'bg-amber-500/20 text-amber-400' :
                                                'bg-blue-500/20 text-blue-500'
                                            }`}>
                                                {pickup.status}
                                            </span>
                                        </td>
                                        <td className="py-4 text-right">
                                            {pickup.status === 'requested' || !pickup.assignedCollectorId ? (
                                                <select 
                                                    className="bg-background border border-white/10 text-sm text-white rounded-lg px-3 py-1.5 focus:outline-none focus:border-primary w-40"
                                                    onChange={(e) => handleAssignCollector(pickup._id, e.target.value)}
                                                    defaultValue=""
                                                    disabled={assigning === pickup._id}
                                                >
                                                    <option value="" disabled>Select Collector</option>
                                                    {collectors.map(c => (
                                                        <option key={c._id || c.uid} value={c._id || c.uid}>{c.name || c.email}</option>
                                                    ))}
                                                </select>
                                            ) : pickup.status === 'assessed' ? (
                                                <button 
                                                    onClick={() => handleAssignCollector(pickup._id, pickup.assignedCollectorId, 'offered')}
                                                    className="bg-primary/20 text-primary border border-primary/30 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-primary hover:text-background transition-all"
                                                >
                                                    Offer Price: ₹{pickup.estimatedValue}
                                                </button>
                                            ) : (
                                                <span className="text-sm text-gray-400 flex items-center justify-end space-x-2">
                                                    <CheckCircle size={14} className="text-primary"/>
                                                    <span className="capitalize">{pickup.status === 'offered' ? `Offered: ₹${pickup.estimatedValue}` : pickup.assignedCollectorName || 'Assigned'}</span>
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminDashboard;
