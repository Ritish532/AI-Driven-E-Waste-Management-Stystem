import { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { restGetDoc, restPatchDoc, restListDocs } from '../firebase/firestoreRest';
import { Package, Truck, CheckCircle2, Loader2, MapPin, Calendar, Clock, ArrowRight, Plus, X, Navigation, Search, Map as MapIcon, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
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

const STATUS_STEPS = [
    { id: 'requested', label: 'Requested', icon: Package, description: 'Pickup request submitted' },
    { id: 'accepted', label: 'Accepted', icon: CheckCircle2, description: 'Collector accepted' },
    { id: 'collected', label: 'Collected', icon: Truck, description: 'Waste picked up' },
    { id: 'assessed', label: 'Assessed', icon: CheckCircle2, description: 'Price assessed by collector' },
    { id: 'offered', label: 'Offered', icon: CheckCircle2, description: 'Price offered by admin' },
    { id: 'processed', label: 'Accepted', icon: CheckCircle2, description: 'Offer accepted by user' },
    { id: 'rejected', label: 'Rejected', icon: X, description: 'Offer rejected' }
];

const DEVICE_TYPES = [
    { id: 'smartphone', label: 'Smartphone / Tablet', icon: '📱' },
    { id: 'laptop', label: 'Laptop / Notebook', icon: '💻' },
    { id: 'desktop', label: 'Desktop Computer', icon: '🖥️' },
    { id: 'battery', label: 'Batteries / Power Banks', icon: '🔋' },
    { id: 'other', label: 'Other E-Waste', icon: '♻️' }
];

// Helper to handle map events
const MapEvents = ({ onLocationClick }) => {
    useMapEvents({
        click(e) {
            onLocationClick(e.latlng);
        },
    });
    return null;
};

// Helper to center map
const ChangeView = ({ center }) => {
    const map = useMap();
    useEffect(() => {
        if (center) map.setView(center, 16);
    }, [center, map]);
    return null;
};

const Tracking = () => {
    const { currentUser } = useAuth();
    const [pickups, setPickups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedPickup, setSelectedPickup] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [locating, setLocating] = useState(false);

    // Map & Suggestion state
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [searching, setSearching] = useState(false);
    const [mapCenter, setMapCenter] = useState([20.5937, 78.9629]); // Default to India
    const [markerPos, setMarkerPos] = useState(null);
    const [showMap, setShowMap] = useState(false);

    // Form state
    const [formData, setFormData] = useState({
        device: 'smartphone',
        quantity: 1,
        address: '',
        lat: null,
        lng: null
    });

    const fetchPickups = async () => {
        if (!currentUser?.uid) return;
        try {
            const idToken = await currentUser.getIdToken();
            const allPickups = await restListDocs('pickups', idToken);
            setPickups(allPickups.filter(p => p.userId === currentUser.uid).sort((a, b) => b.createdAt - a.createdAt));
        } catch (err) {
            console.error('Failed to fetch pickups:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPickups();
    }, [currentUser]);

    // Handle Search Suggestions (Photon API - Free/Open)
    useEffect(() => {
        const fetchSuggestions = async () => {
            if (formData.address.length < 3) {
                setSuggestions([]);
                return;
            }

            setSearching(true);
            try {
                const response = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(formData.address)}&limit=5`);
                const data = await response.json();

                const results = data.features.map(f => {
                    const p = f.properties;
                    const parts = [p.name || p.street, p.city, p.state, p.country].filter(Boolean);
                    return {
                        label: parts.join(', '),
                        id: f.geometry.coordinates.join(','),
                        coords: [f.geometry.coordinates[1], f.geometry.coordinates[0]]
                    };
                });

                setSuggestions(results);
            } catch (err) {
                console.error("Search error:", err);
            } finally {
                setSearching(false);
            }
        };

        const timeoutId = setTimeout(fetchSuggestions, 500);
        return () => clearTimeout(timeoutId);
    }, [formData.address]);

    const reverseGeocode = async (lat, lon) => {
        const toastId = toast.loading("Fetching address...");
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1&zoom=18`);
            const data = await res.json();

            if (data.display_name) {
                const addr = data.address;
                const mainPart = [addr.house_number, addr.road, addr.neighbourhood, addr.suburb].filter(Boolean).join(', ');
                const secondaryPart = [addr.city || addr.town || addr.village, addr.postcode].filter(Boolean).join(' - ');
                const formatted = mainPart ? `${mainPart}, ${secondaryPart}` : data.display_name;

                setFormData(prev => ({ ...prev, address: formatted, lat, lng: lon }));
                toast.success("Address updated!", { id: toastId });
            }
        } catch (err) {
            toast.error("Address fetch failed", { id: toastId });
        }
    };

    const handleUseCurrentLocation = () => {
        if (!navigator.geolocation) {
            toast.error("Geolocation not supported");
            return;
        }

        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                setMapCenter([latitude, longitude]);
                setMarkerPos([latitude, longitude]);
                setShowMap(true);
                await reverseGeocode(latitude, longitude);
                setLocating(false);
            },
            (err) => {
                toast.error("Permission denied or location unavailable");
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    };

    const handleRequestPickup = async (e) => {
        e.preventDefault();
        if (!currentUser?.uid) return;
        setSubmitting(true);
        try {
            const idToken = await currentUser.getIdToken();
            const newPickup = {
                userId: currentUser.uid,
                userName: currentUser.displayName || 'Eco Warrior',
                device: formData.device,
                quantity: formData.quantity,
                address: formData.address,
                lat: markerPos ? markerPos[0] : formData.lat,
                lng: markerPos ? markerPos[1] : formData.lng,
                status: 'requested',
                createdAt: Date.now(),
                updatedAt: Date.now()
            };

            const pickupId = `pickup_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
            await restPatchDoc('pickups', pickupId, newPickup, idToken);

            toast.success('Pickup request submitted!');
            setShowModal(false);
            setFormData({ device: 'smartphone', quantity: 1, address: '', lat: null, lng: null });
            setShowMap(false);
            setMarkerPos(null);
            fetchPickups();
        } catch (err) {
            toast.error('Failed to submit request.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleAdvanceStatus = async (pickup, forcedStatus = null) => {
        if (!currentUser?.uid) return;
        const currentIndex = STATUS_STEPS.findIndex(s => s.id === pickup.status);
        if (!forcedStatus && (currentIndex === -1 || currentIndex >= STATUS_STEPS.length - 1)) return;

        const nextStatus = forcedStatus || STATUS_STEPS[currentIndex + 1].id;
        try {
            const idToken = await currentUser.getIdToken();
            const updates = { status: nextStatus, updatedAt: Date.now() };

            await restPatchDoc('pickups', pickup._id, updates, idToken);
            toast.success(`Successfully ${nextStatus === 'processed' ? 'accepted' : 'updated to ' + nextStatus}`);
            fetchPickups();
        } catch (err) {
            toast.error('Update failed.');
        }
    };

    const handleDeletePickup = async (pickupId) => {
        if (!confirm('Cancel this request?')) return;
        try {
            const idToken = await currentUser.getIdToken();
            const url = `https://firestore.googleapis.com/v1/projects/${import.meta.env.VITE_FIREBASE_PROJECT_ID}/databases/(default)/documents/pickups/${pickupId}`;
            const res = await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${idToken}` } });
            if (res.ok) {
                toast.success('Deleted.');
                fetchPickups();
            }
        } catch (err) {
            toast.error('Delete failed.');
        }
    };

    const StatusStepper = ({ currentStatus }) => {
        const currentIndex = STATUS_STEPS.findIndex(s => s.id === currentStatus);
        return (
            <div className="w-full py-6">
                <div className="relative flex items-center justify-between">
                    <div className="absolute left-0 top-1/2 w-full h-0.5 bg-white/10 -translate-y-1/2 z-0" />
                    <div
                        className="absolute left-0 top-1/2 h-0.5 bg-primary -translate-y-1/2 z-0 transition-all duration-500"
                        style={{ width: `${(currentIndex / (STATUS_STEPS.length - 1)) * 100}%` }}
                    />
                    {STATUS_STEPS.map((step, idx) => {
                        const Icon = step.icon;
                        const isCompleted = idx <= currentIndex;
                        const isActive = idx === currentIndex;
                        return (
                            <div key={step.id} className="relative z-10 flex flex-col items-center">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${isCompleted ? 'bg-primary border-primary text-background' : 'bg-surface border-white/20 text-gray-500'
                                    } ${isActive ? 'scale-125 shadow-[0_0_15px_rgba(61,220,132,0.5)]' : ''}`}>
                                    <Icon size={18} />
                                </div>
                                <span className={`absolute top-full mt-2 text-[10px] font-bold uppercase tracking-wider ${isCompleted ? 'text-primary' : 'text-gray-500'
                                    }`}>
                                    {step.label}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    const dragHandlers = useMemo(() => ({
        dragend(e) {
            const marker = e.target;
            const position = marker.getLatLng();
            setMarkerPos([position.lat, position.lng]);
            reverseGeocode(position.lat, position.lng);
        },
    }), []);

    return (
        <div className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <style>
                {`
                    .leaflet-container {
                        width: 100%;
                        height: 250px;
                        border-radius: 12px;
                        margin-bottom: 1rem;
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        z-index: 10;
                    }
                `}
            </style>

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10">
                <div>
                    <h1 className="text-3xl font-heading font-bold text-white mb-2">Track Your E-Waste</h1>
                    <p className="text-gray-400">Real-time updates on your recycling pickup requests.</p>
                </div>
                <div className="flex flex-wrap gap-4 mt-4 md:mt-0">
                    <button
                        onClick={() => setShowModal(true)}
                        className="bg-primary text-background px-6 py-3 rounded-xl hover:bg-primary/90 transition-all font-bold flex items-center space-x-2 shadow-[0_0_20px_rgba(61,220,132,0.3)]"
                    >
                        <Plus size={20} />
                        <span>Request New Pickup</span>
                    </button>
                    <button
                        onClick={fetchPickups}
                        className="bg-white/5 border border-white/10 text-white px-4 py-3 rounded-xl hover:bg-white/10 transition-all font-bold flex items-center space-x-2"
                    >
                        <ArrowRight className="rotate-90" size={18} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center p-20">
                    <Loader2 className="text-primary animate-spin" size={40} />
                </div>
            ) : pickups.length === 0 ? (
                <div className="glass-panel p-12 text-center flex flex-col items-center">
                    <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                        <Package size={32} className="text-primary" />
                    </div>
                    <h2 className="text-xl font-bold text-white mb-2">No active tracks found</h2>
                    <p className="text-gray-400 max-w-sm mb-8">You haven't requested any pickups yet.</p>
                    <button onClick={() => setShowModal(true)} className="text-primary border border-primary/30 px-6 py-2 rounded-lg hover:bg-primary/10 font-medium">Request my first pickup</button>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6">
                    {pickups.map((pickup) => (
                        <div key={pickup._id} className="glass-panel p-6 border-white/5 hover:border-primary/20 transition-colors">
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                                <div className="flex-1">
                                    <div className="flex items-center space-x-3 mb-4">
                                        <span className="text-3xl">{DEVICE_TYPES.find(d => d.id === pickup.device)?.icon || '♻️'}</span>
                                        <div>
                                            <div className="flex items-center space-x-2">
                                                <h3 className="text-lg font-bold text-white capitalize">{pickup.device} • {pickup.quantity} Units</h3>
                                                {pickup.lat && (
                                                    <button
                                                        onClick={() => { setSelectedPickup(pickup); setShowViewModal(true); }}
                                                        className="text-[10px] bg-primary/10 text-primary border border-primary/30 px-2 py-0.5 rounded-full flex items-center space-x-1 hover:bg-primary/20"
                                                    >
                                                        <Eye size={10} />
                                                        <span>View Map</span>
                                                    </button>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-400 flex items-center mt-1">
                                                <Calendar size={12} className="mr-1" />
                                                Requested on {new Date(pickup.createdAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-start space-x-4 text-sm text-gray-300">
                                        <div className="flex items-center bg-white/5 px-3 py-1.5 rounded-lg">
                                            <MapPin size={14} className="mr-2 text-primary" />
                                            <span className="truncate max-w-[200px]">{pickup.address}</span>
                                        </div>
                                        <div className="flex items-center bg-white/5 px-3 py-1.5 rounded-lg">
                                            <Clock size={14} className="mr-2 text-blue-400" />
                                            <span className="capitalize">{pickup.status}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="lg:w-1/2"><StatusStepper currentStatus={pickup.status} /></div>
                                <div className="flex flex-col items-end space-y-3">
                                    {pickup.status === 'offered' && (
                                        <div className="flex flex-col space-y-2 w-full sm:w-auto">
                                            <div className="bg-primary/10 border border-primary/20 p-2 rounded-lg text-center mb-1">
                                                <p className="text-[10px] uppercase text-gray-400 font-bold">Offer Price</p>
                                                <p className="text-lg font-bold text-primary">₹{pickup.estimatedValue}</p>
                                            </div>
                                            <div className="flex space-x-2">
                                                <button 
                                                    onClick={() => handleAdvanceStatus(pickup, 'processed')} 
                                                    className="flex-1 px-4 py-2 bg-primary text-background rounded-lg text-sm font-bold hover:bg-primary/90 transition-all"
                                                >
                                                    Accept
                                                </button>
                                                <button 
                                                    onClick={() => handleAdvanceStatus(pickup, 'rejected')} 
                                                    className="flex-1 px-4 py-2 bg-red-500/20 text-red-500 border border-red-500/30 rounded-lg text-sm font-bold hover:bg-red-500 hover:text-white transition-all"
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                    
                                    {pickup.status !== 'processed' && pickup.status !== 'rejected' && pickup.status !== 'offered' && (
                                        <div className="text-xs text-gray-500 font-medium italic">
                                            {pickup.status === 'assessed' ? 'Awaiting offer from admin...' : 'Awaiting collector updates...'}
                                        </div>
                                    )}

                                    {pickup.status === 'processed' && (
                                        <div className="flex items-center space-x-2 text-primary font-bold bg-primary/10 px-3 py-1 rounded-lg border border-primary/20">
                                            <CheckCircle2 size={16} />
                                            <span>Deal Completed: ₹{pickup.estimatedValue}</span>
                                        </div>
                                    )}

                                    {pickup.status === 'rejected' && (
                                        <div className="flex items-center space-x-2 text-red-400 font-bold bg-red-500/10 px-3 py-1 rounded-lg border border-red-500/20">
                                            <X size={16} />
                                            <span>Offer Rejected</span>
                                        </div>
                                    )}
                                    
                                    {(pickup.status === 'requested' || pickup.status === 'rejected') && (
                                        <button onClick={() => handleDeletePickup(pickup._id)} className="p-2 text-gray-500 hover:text-red-400 transition-colors"><X size={20} /></button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Request Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => { setShowModal(false); setShowMap(false); setMarkerPos(null); }} />
                    <div className="relative glass-panel w-full max-w-lg p-6 rounded-2xl border border-white/10 shadow-2xl overflow-y-auto max-h-[90vh]">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-2xl font-bold text-white">Request Pickup</h2>
                            <button onClick={() => { setShowModal(false); setShowMap(false); setMarkerPos(null); }} className="text-gray-400 hover:text-white"><X size={24} /></button>
                        </div>
                        <form onSubmit={handleRequestPickup} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Device Category</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {DEVICE_TYPES.map(type => (
                                        <button key={type.id} type="button" onClick={() => setFormData({ ...formData, device: type.id })}
                                            className={`p-2 rounded-xl border text-center transition-all ${formData.device === type.id ? 'bg-primary/20 border-primary text-primary' : 'bg-white/5 border-white/10 text-gray-400'}`}>
                                            <span className="text-xl block">{type.icon}</span>
                                            <span className="text-[10px] font-bold uppercase mt-1">{type.label.split(' ')[0]}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Quantity</label>
                                    <input type="number" min="1" required value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) })}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-primary" />
                                </div>
                                <div className="flex items-end">
                                    <button
                                        type="button"
                                        onClick={() => setShowMap(!showMap)}
                                        className={`w-full py-2.5 rounded-xl border flex items-center justify-center space-x-2 font-bold transition-all ${showMap ? 'bg-primary border-primary text-background focus:ring-2 focus:ring-primary/50' : 'bg-white/5 border-white/10 text-white hover:bg-white/10'}`}
                                    >
                                        <MapIcon size={18} />
                                        <span>{showMap ? 'Hide Map' : 'Use Map'}</span>
                                    </button>
                                </div>
                            </div>

                            {showMap && (
                                <div className="relative group">
                                    <MapContainer center={mapCenter} zoom={16} scrollWheelZoom={true}>
                                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                        <ChangeView center={mapCenter} />
                                        <MapEvents onLocationClick={(latlng) => {
                                            setMarkerPos([latlng.lat, latlng.lng]);
                                            reverseGeocode(latlng.lat, latlng.lng);
                                        }} />
                                        {markerPos && <Marker position={markerPos} draggable={true} eventHandlers={dragHandlers} />}
                                    </MapContainer>
                                    <p className="text-[10px] text-gray-500 mb-2 mt-[-8px]">Click to drop pin or drag the marker to your exact location</p>
                                </div>
                            )}

                            <div className="relative">
                                <div className="flex items-center justify-between mb-2">
                                    <label className="block text-sm font-medium text-gray-300">Pickup Address</label>
                                    <button type="button" onClick={handleUseCurrentLocation} disabled={locating} className="text-xs font-bold text-primary flex items-center space-x-1 hover:underline disabled:opacity-50">
                                        {locating ? <Loader2 size={12} className="animate-spin" /> : <Navigation size={12} />}
                                        <span>Live Location</span>
                                    </button>
                                </div>
                                <div className="relative">
                                    <input
                                        type="text"
                                        required
                                        value={formData.address}
                                        onChange={(e) => {
                                            setFormData({ ...formData, address: e.target.value });
                                            setShowSuggestions(true);
                                        }}
                                        onFocus={() => setShowSuggestions(true)}
                                        placeholder="Start typing or use the map..."
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary text-sm"
                                    />
                                    {searching && <div className="absolute right-3 top-3.5"><Loader2 size={16} className="text-primary animate-spin" /></div>}
                                </div>

                                {showSuggestions && suggestions.length > 0 && (
                                    <div className="absolute z-[100] left-0 right-0 mt-2 bg-[#121c12] border border-white/10 rounded-xl shadow-2xl overflow-hidden max-h-48 overflow-y-auto">
                                        {suggestions.map((s, i) => (
                                            <button
                                                key={i}
                                                type="button"
                                                onClick={() => {
                                                    setFormData({ ...formData, address: s.label, lat: s.coords[0], lng: s.coords[1] });
                                                    setMapCenter(s.coords);
                                                    setMarkerPos(s.coords);
                                                    setShowMap(true);
                                                    setShowSuggestions(false);
                                                }}
                                                className="w-full text-left px-4 py-3 text-sm text-gray-300 hover:bg-primary/10 hover:text-white border-b border-white/5 last:border-0 flex items-start space-x-2"
                                            >
                                                <Search size={14} className="mt-1 text-primary shrink-0" />
                                                <span>{s.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <button type="submit" disabled={submitting} className="w-full py-4 rounded-xl bg-primary text-background font-bold hover:bg-primary/90 disabled:opacity-50 text-lg uppercase tracking-wider shadow-[0_0_25px_rgba(61,220,132,0.2)]">
                                {submitting ? 'Submitting...' : 'Confirm Request'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* View Location Modal */}
            {showViewModal && selectedPickup && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setShowViewModal(false)} />
                    <div className="relative glass-panel w-full max-w-2xl p-6 rounded-3xl border border-white/10 shadow-2xl">
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h2 className="text-2xl font-bold text-white leading-tight">Pickup Location</h2>
                                <p className="text-sm text-gray-400 mt-1">{selectedPickup.address}</p>
                            </div>
                            <button onClick={() => setShowViewModal(false)} className="bg-white/5 p-2 rounded-full text-gray-400 hover:text-white transition-colors">
                                <X size={24} />
                            </button>
                        </div>
                        <div className="relative rounded-2xl overflow-hidden border border-white/10">
                            <MapContainer center={[selectedPickup.lat, selectedPickup.lng]} zoom={16} scrollWheelZoom={true} style={{ height: '400px' }}>
                                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                <Marker position={[selectedPickup.lat, selectedPickup.lng]} />
                            </MapContainer>
                        </div>
                        <div className="mt-6 flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                                <div className="bg-primary/10 p-3 rounded-2xl">
                                    <MapPin className="text-primary" size={24} />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Coordinates</p>
                                    <p className="text-white font-mono text-sm">{selectedPickup.lat.toFixed(6)}, {selectedPickup.lng.toFixed(6)}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => window.open(`https://www.google.com/maps?q=${selectedPickup.lat},${selectedPickup.lng}`, '_blank')}
                                className="bg-white/5 border border-white/10 text-white px-6 py-3 rounded-xl hover:bg-white/10 transition-all font-bold text-sm flex items-center space-x-2"
                            >
                                <span>Open in Google Maps</span>
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Tracking;
