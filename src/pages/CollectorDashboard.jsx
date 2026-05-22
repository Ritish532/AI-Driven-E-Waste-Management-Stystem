import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Map, ClipboardList, TrendingUp, MapPin, Package, Clock, Navigation } from 'lucide-react';
import { restListDocs, restPatchDoc } from '../firebase/firestoreRest';
import toast from 'react-hot-toast';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet marker icon issues in React
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Helper to center map
const ChangeView = ({ center }) => {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.setView(center, 15);
        }
    }, [center, map]);
    return null;
};

const CollectorDashboard = () => {

    const { currentUser, logout } = useAuth();
    const [assignedPickups, setAssignedPickups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedPickup, setSelectedPickup] = useState(null);
    const [estimatedValue, setEstimatedValue] = useState('');
    const [updatingStatus, setUpdatingStatus] = useState(false);

    useEffect(() => {
        const fetchAssignedPickups = async () => {
            if (!currentUser?.uid) return;
            try {
                const idToken = await currentUser.getIdToken();
                const allPickups = await restListDocs('pickups', idToken);
                
                // Filter for pickups assigned to this collector
                const myPickups = allPickups
                    .filter(p => p.assignedCollectorId === currentUser.uid)
                    .sort((a, b) => b.createdAt - a.createdAt);
                    
                setAssignedPickups(myPickups);
                if (myPickups.length > 0 && !selectedPickup) {
                    setSelectedPickup(myPickups[0]); // auto-select first
                }
            } catch (error) {
                console.error("Failed to fetch assigned pickups", error);
                toast.error("Failed to load pickups");
            } finally {
                setLoading(false);
            }
        };

        fetchAssignedPickups();
    }, [currentUser]);

    const handleUpdateStatus = async (pickupId, newStatus) => {
        setUpdatingStatus(true);
        try {
            const idToken = await currentUser.getIdToken();
            const updates = { 
                status: newStatus, 
                updatedAt: Date.now() 
            };
            
            // If processing (assessing), move to 'assessed'
            if (newStatus === 'assessed') {
                updates.estimatedValue = Number(estimatedValue) || 0;
            }

            await restPatchDoc('pickups', pickupId, updates, idToken);
            
            // Update local state
            setAssignedPickups(prev => prev.map(p => p._id === pickupId ? { ...p, ...updates } : p));
            if (selectedPickup?._id === pickupId) {
                setSelectedPickup(prev => ({ ...prev, ...updates }));
            }
            
            toast.success(`Status updated to ${newStatus}`);
            if (newStatus === 'assessed') setEstimatedValue('');
            
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error('Failed to update status');
        } finally {
            setUpdatingStatus(false);
        }
    };

    return (
        <div className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-10">
                <div>
                    <h1 className="text-3xl font-heading font-bold text-white mb-2">Collector Dashboard</h1>
                    <p className="text-gray-400">Welcome, {currentUser?.name || 'Collector'}</p>
                </div>
                <button
                    onClick={logout}
                    className="flex items-center space-x-2 bg-red-500/10 text-red-500 px-4 py-2 rounded-lg hover:bg-red-500/20 transition-colors"
                >
                    <LogOut size={18} />
                    <span>Logout</span>
                </button>
            </div>

            <div className="flex flex-col space-y-8 max-w-4xl mx-auto">
                {/* Assigned Pickups */}
                <div className="glass-panel p-6 border-white/5 flex flex-col min-h-[400px]">
                    <div className="flex items-center space-x-3 mb-6">
                        <div className="p-2 bg-primary/20 text-primary rounded-lg"><ClipboardList size={20} /></div>
                        <h2 className="text-xl font-bold text-white">Assigned Pickups</h2>
                    </div>
                    <div className="space-y-4">
                        {loading ? (
                            <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
                        ) : assignedPickups.length === 0 ? (
                            <div className="text-center p-8 text-gray-400">
                                <p>No pickups assigned to you yet.</p>
                            </div>
                        ) : (
                            assignedPickups.map((pickup) => (
                                <div 
                                    key={pickup._id} 
                                    onClick={() => setSelectedPickup(pickup)}
                                    className={`p-4 rounded-xl border transition-all cursor-pointer ${
                                        selectedPickup?._id === pickup._id 
                                            ? 'bg-primary/20 border-primary shadow-[0_0_15px_rgba(61,220,132,0.2)]' 
                                            : 'bg-white/5 border-white/10 hover:border-primary/50 hover:bg-white/10'
                                    }`}
                                >
                                    <div className="flex justify-between items-start mb-2">
                                        <h3 className="font-bold text-white text-lg">{pickup.userName}</h3>
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                            pickup.status === 'processed' ? 'bg-green-500/20 text-green-500' :
                                            pickup.status === 'collected' ? 'bg-blue-500/20 text-blue-500' :
                                            'bg-yellow-500/20 text-yellow-500'
                                        }`}>
                                            {pickup.status}
                                        </span>
                                    </div>
                                    <div className="space-y-2 text-sm text-gray-300">
                                        <div className="flex items-start space-x-2">
                                            <MapPin size={14} className="text-primary shrink-0 mt-0.5" />
                                            <span className="line-clamp-2">{pickup.address}</span>
                                        </div>
                                        <div className="flex items-center space-x-2 text-gray-400">
                                            <Package size={14} />
                                            <span className="capitalize">{pickup.device} (x{pickup.quantity})</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="space-y-8 flex flex-col">
                     {/* Nearest Route Finder Scaffold */}
                    <div className="glass-panel p-6 border-white/5">
                        <div className="flex items-center space-x-3 mb-4">
                             <div className="p-2 bg-blue-500/20 text-blue-400 rounded-lg"><Map size={20} /></div>
                             <h2 className="text-xl font-bold text-white">Route to Next Pickup</h2>
                        </div>
                                <div className="space-y-4 text-center">
                                     <div className="bg-background/50 border border-white/5 rounded-xl h-64 md:h-96 overflow-hidden relative">
                                        {selectedPickup?.lat ? (
                                            <MapContainer center={[selectedPickup.lat, selectedPickup.lng]} zoom={15} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
                                                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                                <ChangeView center={[selectedPickup.lat, selectedPickup.lng]} />
                                                <Marker position={[selectedPickup.lat, selectedPickup.lng]}>
                                                    <Popup>{selectedPickup.address}</Popup>
                                                </Marker>
                                            </MapContainer>
                                        ) : (
                                            <div className="flex items-center justify-center h-full text-gray-500 text-sm">
                                                No location data for this request
                                            </div>
                                        )}
                                    </div>
                                    {selectedPickup && (
                                         <button
                                            onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${selectedPickup.lat},${selectedPickup.lng}`, '_blank')}
                                            className="w-full bg-primary/20 text-primary hover:bg-primary hover:text-background py-3 rounded-lg font-bold transition-colors flex items-center justify-center space-x-2"
                                        >
                                            <Navigation size={18} />
                                            <span>Open in Maps</span>
                                        </button>
                                    )}
                                </div>
                    </div>

                    {/* Device Assessment Scaffold */}
                    <div className="glass-panel p-6 border-white/5">
                         <div className="flex items-center space-x-3 mb-4">
                             <div className="p-2 bg-amber-500/20 text-amber-400 rounded-lg"><TrendingUp size={20} /></div>
                             <h2 className="text-xl font-bold text-white">Assess Device Value</h2>
                        </div>
                        <div className="p-4 bg-background/50 border border-white/5 rounded-xl">
                            {selectedPickup ? (
                                <div className="space-y-5">
                                    <div>
                                        <p className="text-sm font-medium text-gray-300 mb-1">Current Status: <span className="uppercase text-primary font-bold ml-2">{selectedPickup.status}</span></p>
                                    </div>
                                    
                                    {selectedPickup.status === 'accepted' && (
                                        <button 
                                            onClick={() => handleUpdateStatus(selectedPickup._id, 'collected')}
                                            disabled={updatingStatus}
                                            className="w-full py-3 bg-blue-500/20 text-blue-400 font-bold rounded-lg hover:bg-blue-500/30 transition-colors disabled:opacity-50"
                                        >
                                            {updatingStatus ? 'Updating...' : 'Mark as Collected'}
                                        </button>
                                    )}

                                    {selectedPickup.status === 'collected' && (
                                        <div className="space-y-4 pt-2 border-t border-white/10">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-300 mb-2">Estimated Value Recovered (₹)</label>
                                                <input 
                                                    type="number" 
                                                    value={estimatedValue}
                                                    onChange={(e) => setEstimatedValue(e.target.value)}
                                                    placeholder="Enter value based on components"
                                                    className="w-full bg-surface border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary"
                                                />
                                            </div>
                                            <button 
                                                onClick={() => handleUpdateStatus(selectedPickup._id, 'assessed')}
                                                disabled={updatingStatus || !estimatedValue}
                                                className="w-full py-3 bg-primary text-background font-bold rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                                            >
                                                {updatingStatus ? 'Processing...' : 'Complete Assessment & Send to Admin'}
                                            </button>
                                        </div>
                                    )}
                                    
                                    {selectedPickup.status === 'assessed' && (
                                        <div className="flex items-center justify-center p-4 bg-amber-500/10 text-amber-400 rounded-lg border border-amber-500/20">
                                            <Clock size={20} className="mr-2" />
                                            <span className="font-bold">Assessment Sent. Offer Pending Admin Approval.</span>
                                        </div>
                                    )}

                                    {selectedPickup.status === 'offered' && (
                                        <div className="flex items-center justify-center p-4 bg-blue-500/10 text-blue-400 rounded-lg border border-blue-500/20">
                                            <Clock size={20} className="mr-2" />
                                            <span className="font-bold">Price Offered to User. Awaiting Approval.</span>
                                        </div>
                                    )}
                                    
                                    {selectedPickup.status === 'processed' && (
                                        <div className="flex items-center justify-center p-4 bg-green-500/10 text-green-500 rounded-lg border border-green-500/20">
                                            <CheckCircle size={20} className="mr-2" />
                                            <span className="font-bold">Deal Completed! Value: ₹{selectedPickup.estimatedValue}</span>
                                        </div>
                                    )}

                                    {selectedPickup.status === 'rejected' && (
                                        <div className="flex items-center justify-center p-4 bg-red-500/10 text-red-500 rounded-lg border border-red-500/20">
                                            <X size={20} className="mr-2" />
                                            <span className="font-bold">User Rejected Offer.</span>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="text-center p-4 text-gray-500 text-sm">
                                    Select a pickup to assess value.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CollectorDashboard;
