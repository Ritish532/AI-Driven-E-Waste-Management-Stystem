import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Search, Navigation, Star, Phone, Clock, X, Route, Loader } from 'lucide-react';
import L from 'leaflet';
import toast from 'react-hot-toast';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const ecoIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

const userIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

const mockCenters = [
    { id: 1, name: "EcoMart Recycling Hub", address: "Andheri East, Mumbai, MH", city: "Mumbai", lat: 19.1129, lng: 72.8837, accepts: ["Mobiles", "Laptops", "Batteries"], rating: 4.8, open: true, phone: "+91 98765 43210" },
    { id: 2, name: "GreenConnect Dropoff", address: "Bandra Kurla Complex, Mumbai", city: "Mumbai", lat: 19.0620, lng: 72.8596, accepts: ["All E-waste", "Large Appliances"], rating: 4.5, open: true, phone: "+91 87654 32109" },
    { id: 3, name: "TechRescue India", address: "Connaught Place, New Delhi", city: "Delhi", lat: 28.6304, lng: 77.2177, accepts: ["Laptops", "Mobiles", "Printers"], rating: 4.9, open: false, phone: "+91 76543 21098" },
    { id: 4, name: "RecycleIT Centre", address: "Nehru Place, New Delhi", city: "Delhi", lat: 28.5494, lng: 77.2519, accepts: ["Motherboards", "Batteries"], rating: 4.2, open: true, phone: "+91 65432 10987" },
    { id: 5, name: "E-Waste Solutions", address: "Koramangala, Bangalore", city: "Bangalore", lat: 12.9352, lng: 77.6245, accepts: ["All E-waste"], rating: 4.7, open: true, phone: "+91 54321 09876" },
    { id: 6, name: "CleanTech Bangalore", address: "Electronic City, Bangalore", city: "Bangalore", lat: 12.8452, lng: 77.6602, accepts: ["Large Appliances", "Laptops", "Batteries"], rating: 4.6, open: true, phone: "+91 43210 98765" },
    { id: 7, name: "Pune E-Smashers", address: "Viman Nagar, Pune", city: "Pune", lat: 18.5679, lng: 73.9143, accepts: ["Mobiles", "Laptops", "TVs"], rating: 4.4, open: true, phone: "+91 32109 87654" },
    { id: 8, name: "EcoCycle Chennai", address: "T Nagar, Chennai", city: "Chennai", lat: 13.0418, lng: 80.2341, accepts: ["Printers", "Mobiles", "Batteries"], rating: 4.5, open: false, phone: "+91 21098 76543" },
    { id: 9, name: "Hyderabad Green E-waste", address: "HITEC City, Hyderabad", city: "Hyderabad", lat: 17.4435, lng: 78.3772, accepts: ["All E-waste"], rating: 4.8, open: true, phone: "+91 10987 65432" },
];

const filters = ["All", "Mobiles", "Laptops", "Batteries", "Large Appliances"];

// Haversine distance in km
function haversine(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const ChangeView = ({ center, zoom }) => {
    const map = useMap();
    useEffect(() => { map.setView(center, zoom); }, [center, zoom]);
    return null;
};

// Route line layer
const RouteLine = ({ coords }) => {
    if (!coords || coords.length === 0) return null;
    return (
        <Polyline
            positions={coords}
            color="#3ddc84"
            weight={5}
            opacity={0.85}
            dashArray="8 4"
        />
    );
};

const FindCenters = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState('All');
    const [mapCenter, setMapCenter] = useState([20.5937, 78.9629]);
    const [mapZoom, setMapZoom] = useState(5);
    const [userLocation, setUserLocation] = useState(null);
    const [routeCoords, setRouteCoords] = useState(null);
    const [routeInfo, setRouteInfo] = useState(null); // { distance, duration, centerName }
    const [routingTo, setRoutingTo] = useState(null); // center id being routed
    const [centersWithDist, setCentersWithDist] = useState(mockCenters);

    // Recompute distances when user location changes
    useEffect(() => {
        if (userLocation) {
            const [ulat, ulng] = userLocation;
            const withDist = mockCenters
                .map(c => ({ ...c, distance: haversine(ulat, ulng, c.lat, c.lng) }))
                .sort((a, b) => a.distance - b.distance);
            setCentersWithDist(withDist);
        } else {
            setCentersWithDist(mockCenters);
        }
    }, [userLocation]);

    const filteredCenters = centersWithDist.filter(center => {
        const matchesSearch = center.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            center.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
            center.address.toLowerCase().includes(searchQuery.toLowerCase());
        if (activeFilter === 'All') return matchesSearch;
        return matchesSearch && (center.accepts.includes(activeFilter) || center.accepts.includes("All E-waste"));
    });

    const handleUseLocation = () => {
        if (!("geolocation" in navigator)) {
            toast.error('Geolocation is not supported by your browser.');
            return;
        }
        toast.loading('Locating you...', { id: 'location' });
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                setMapCenter([latitude, longitude]);
                setUserLocation([latitude, longitude]);
                setMapZoom(11);
                toast.success('Location found! Centers sorted by distance.', { id: 'location' });
            },
            () => toast.error('Could not get your location. Please check permissions.', { id: 'location' })
        );
    };

    const getRoute = async (center) => {
        if (!userLocation) {
            toast.error('Please share your location first to get directions.');
            handleUseLocation();
            return;
        }
        setRoutingTo(center.id);
        setRouteCoords(null);
        setRouteInfo(null);
        try {
            const [ulat, ulng] = userLocation;
            const url = `https://router.project-osrm.org/route/v1/driving/${ulng},${ulat};${center.lng},${center.lat}?overview=full&geometries=geojson`;
            const res = await fetch(url);
            const data = await res.json();
            if (data.code !== 'Ok' || !data.routes?.length) throw new Error('No route found');

            const route = data.routes[0];
            // OSRM returns [lng, lat] — Leaflet needs [lat, lng]
            const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
            setRouteCoords(coords);

            const distKm = (route.distance / 1000).toFixed(1);
            const durationMin = Math.ceil(route.duration / 60);
            setRouteInfo({ distKm, durationMin, centerName: center.name });

            // Fit map to show full route
            setMapCenter([ulat, ulng]);
            setMapZoom(12);
            focusCenter(center.lat, center.lng, false);

            toast.success(`Route found — ${distKm} km, ~${durationMin} min`);
        } catch (err) {
            toast.error('Could not calculate route. Try again.');
            console.error(err);
        } finally {
            setRoutingTo(null);
        }
    };

    const clearRoute = () => {
        setRouteCoords(null);
        setRouteInfo(null);
    };

    const focusCenter = (lat, lng, pan = true) => {
        if (pan) {
            setMapCenter([lat, lng]);
            setMapZoom(15);
        }
    };

    const formatDist = (km) => km < 1 ? `${(km * 1000).toFixed(0)} m` : `${km.toFixed(1)} km`;

    return (
        <div className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto">
            <div className="mb-8">
                <h1 className="text-3xl md:text-4xl font-heading font-bold text-white mb-2">Find E-Waste Centers</h1>
                <p className="text-gray-400">Locate certified recycling drop-off points near you — with turn-by-turn routing.</p>
            </div>

            {/* Route Info Banner */}
            {routeInfo && (
                <div className="mb-6 glass-panel p-4 border-primary/40 bg-primary/5 flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                            <Route size={20} className="text-primary" />
                        </div>
                        <div>
                            <p className="text-white font-bold text-sm">{routeInfo.centerName}</p>
                            <p className="text-gray-400 text-sm">
                                🚗 <span className="text-white font-mono font-bold">{routeInfo.distKm} km</span>
                                {'  ·  '}
                                ⏱ <span className="text-white font-mono font-bold">~{routeInfo.durationMin} min</span> by road
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={clearRoute}
                        className="flex items-center space-x-1 text-sm text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg transition-colors"
                    >
                        <X size={14} />
                        <span>Clear Route</span>
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Sidebar */}
                <div className="space-y-6 lg:col-span-1 h-[700px] flex flex-col">
                    {/* Search + Location */}
                    <div className="glass-panel p-4">
                        <div className="relative mb-4">
                            <input
                                type="text"
                                placeholder="Search city, center name..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-background border border-white/10 rounded-lg pl-10 pr-4 py-3 text-white focus:outline-none focus:border-primary transition-colors"
                            />
                            <Search className="absolute left-3 top-3.5 text-gray-500" size={20} />
                        </div>
                        <button
                            onClick={handleUseLocation}
                            className="w-full flex items-center justify-center space-x-2 bg-primary/10 text-primary border border-primary/30 py-3 rounded-lg hover:bg-primary/20 transition-colors font-medium"
                        >
                            <Navigation size={18} />
                            <span>Use My Location & Sort by Distance</span>
                        </button>
                    </div>

                    {/* Filters */}
                    <div className="flex flex-nowrap overflow-x-auto gap-2 pb-2 scrollbar-hide">
                        {filters.map(filter => (
                            <button
                                key={filter}
                                onClick={() => setActiveFilter(filter)}
                                className={`px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium transition-colors border ${activeFilter === filter
                                    ? 'bg-primary text-background border-primary'
                                    : 'bg-surfaceHighlight text-gray-300 border-white/10 hover:border-white/30'
                                    }`}
                            >
                                {filter}
                            </button>
                        ))}
                    </div>

                    {/* Results List */}
                    <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                        {filteredCenters.length > 0 ? (
                            filteredCenters.map(center => (
                                <div
                                    key={center.id}
                                    className="glass-panel p-5 cursor-pointer hover:border-primary/50 transition-colors"
                                    onClick={() => focusCenter(center.lat, center.lng)}
                                >
                                    <div className="flex justify-between items-start mb-2">
                                        <h3 className="text-base font-bold text-white font-heading leading-tight pr-2">{center.name}</h3>
                                        <div className="flex items-center space-x-1 bg-yellow-500/10 px-2 py-1 rounded text-yellow-500 text-xs font-bold shrink-0">
                                            <Star size={11} className="fill-current" />
                                            <span>{center.rating}</span>
                                        </div>
                                    </div>
                                    <p className="text-sm text-gray-400 mb-1">{center.address}</p>

                                    {/* Distance badge */}
                                    {center.distance !== undefined && (
                                        <p className="text-xs text-primary font-medium mb-3">
                                            📍 {formatDist(center.distance)} away
                                        </p>
                                    )}

                                    <div className="flex items-center justify-between text-xs">
                                        <div className={`flex items-center space-x-1 font-medium ${center.open ? 'text-green-400' : 'text-red-400'}`}>
                                            <Clock size={13} />
                                            <span>{center.open ? 'Open Now' : 'Closed'}</span>
                                        </div>
                                        <div className="flex items-center space-x-1 text-gray-400">
                                            <Phone size={13} />
                                            <span>{center.phone}</span>
                                        </div>
                                    </div>

                                    <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap gap-1.5 mb-3">
                                        {center.accepts.map((item, i) => (
                                            <span key={i} className="text-xs bg-white/5 border border-white/10 text-gray-300 px-2 py-0.5 rounded-md">
                                                {item}
                                            </span>
                                        ))}
                                    </div>

                                    {/* Get Directions button */}
                                    <button
                                        onClick={(e) => { e.stopPropagation(); getRoute(center); }}
                                        disabled={routingTo === center.id}
                                        className="w-full bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 font-bold py-2 rounded-lg transition-colors flex items-center justify-center space-x-2 disabled:opacity-60"
                                    >
                                        {routingTo === center.id ? (
                                            <>
                                                <Loader size={15} className="animate-spin" />
                                                <span>Calculating route...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Route size={15} />
                                                <span>Get Fastest Route</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            ))
                        ) : (
                            <div className="text-center p-8 bg-surfaceHighlight border border-white/10 rounded-2xl">
                                <MapPin className="mx-auto text-gray-500 mb-3" size={32} />
                                <p className="text-gray-300 font-medium mb-1">No centers found</p>
                                <p className="text-sm text-gray-500">Try adjusting your filters or search area</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Map */}
                <div className="lg:col-span-2 h-[500px] lg:h-[700px] rounded-2xl overflow-hidden border border-white/10 shadow-2xl relative z-0">
                    <MapContainer
                        center={mapCenter}
                        zoom={mapZoom}
                        style={{ height: '100%', width: '100%', background: '#0a0f0a' }}
                        zoomControl={true}
                    >
                        <ChangeView center={mapCenter} zoom={mapZoom} />
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        {/* Route polyline */}
                        <RouteLine coords={routeCoords} />

                        {/* Center markers */}
                        {filteredCenters.map(center => (
                            <Marker position={[center.lat, center.lng]} icon={ecoIcon} key={center.id}>
                                <Popup>
                                    <div className="p-1 min-w-[180px]">
                                        <h3 className="font-bold text-gray-900 mb-1 text-sm">{center.name}</h3>
                                        <p className="text-xs text-gray-600 mb-2">{center.address}</p>
                                        <div className="flex gap-1 flex-wrap mb-2">
                                            {center.accepts.map(a => (
                                                <span key={a} className="text-[10px] bg-green-100 text-green-800 px-1.5 py-0.5 rounded">
                                                    {a}
                                                </span>
                                            ))}
                                        </div>
                                        <button
                                            onClick={() => getRoute(center)}
                                            className="w-full text-xs font-bold bg-green-500 text-white py-1.5 rounded hover:bg-green-600 transition-colors flex items-center justify-center gap-1"
                                        >
                                            <span>🗺 Get Route</span>
                                        </button>
                                    </div>
                                </Popup>
                            </Marker>
                        ))}

                        {/* User location marker */}
                        {userLocation && (
                            <Marker position={userLocation} icon={userIcon}>
                                <Popup>📍 You are here</Popup>
                            </Marker>
                        )}
                    </MapContainer>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
        .leaflet-popup-content-wrapper { background: #fff; border-radius: 10px; box-shadow: 0 4px 20px rgba(0,0,0,0.3); }
        .leaflet-popup-tip { background: #fff; }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255,255,255,0.05); border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(61,220,132,0.3); border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(61,220,132,0.5); }
      `}} />
        </div>
    );
};

export default FindCenters;
