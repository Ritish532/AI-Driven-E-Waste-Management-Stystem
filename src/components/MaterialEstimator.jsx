import { useState } from 'react';
import { Smartphone, Laptop, Battery, Tv, Printer, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const devices = [
    {
        id: 'smartphone',
        name: 'Smartphone',
        icon: Smartphone,
        materials: [
            { name: 'Gold', amount: '0.034g', color: 'bg-yellow-400' },
            { name: 'Silver', amount: '0.34g', color: 'bg-gray-300' },
            { name: 'Copper', amount: '15g', color: 'bg-amber-600' }
        ],
        value: '₹185',
        points: 50
    },
    {
        id: 'laptop',
        name: 'Laptop',
        icon: Laptop,
        materials: [
            { name: 'Gold', amount: '0.006g', color: 'bg-yellow-400' },
            { name: 'Silver', amount: '0.70g', color: 'bg-gray-300' },
            { name: 'Copper', amount: '30g', color: 'bg-amber-600' }
        ],
        value: '₹290',
        points: 120
    },
    {
        id: 'battery',
        name: 'Battery',
        icon: Battery,
        materials: [
            { name: 'Lithium', amount: 'Trace', color: 'bg-blue-400' },
            { name: 'Cobalt', amount: 'Trace', color: 'bg-indigo-400' },
            { name: 'Copper', amount: '5g', color: 'bg-amber-600' }
        ],
        value: '₹40',
        points: 30
    },
    {
        id: 'tv',
        name: 'Television',
        icon: Tv,
        materials: [
            { name: 'Gold', amount: '0.002g', color: 'bg-yellow-400' },
            { name: 'Silver', amount: '0.50g', color: 'bg-gray-300' },
            { name: 'Copper', amount: '900g', color: 'bg-amber-600' }
        ],
        value: '₹520',
        points: 200
    },
    {
        id: 'printer',
        name: 'Printer',
        icon: Printer,
        materials: [
            { name: 'Gold', amount: '0.001g', color: 'bg-yellow-400' },
            { name: 'Silver', amount: '0.10g', color: 'bg-gray-300' },
            { name: 'Copper', amount: '20g', color: 'bg-amber-600' }
        ],
        value: '₹110',
        points: 40
    }
];

const MaterialEstimator = () => {
    const [selectedDevice, setSelectedDevice] = useState(devices[0]);
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="glass-panel p-6 max-w-md w-full mx-auto relative z-10">
            <h3 className="text-xl font-heading font-bold text-white mb-4">Material Value Estimator</h3>
            <p className="text-gray-400 text-sm mb-6">See what valuable resources are hiding in your old electronics.</p>

            {/* Dropdown */}
            <div className="relative mb-6">
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="w-full bg-surfaceHighlight border border-white/10 rounded-lg p-4 flex items-center justify-between hover:border-primary/50 transition-colors"
                >
                    <div className="flex items-center space-x-3 text-white">
                        <selectedDevice.icon className="text-primary" size={20} />
                        <span className="font-medium">{selectedDevice.name}</span>
                    </div>
                    <ChevronDown size={20} className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                    {isOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute top-full left-0 right-0 mt-2 bg-surfaceHighlight border border-white/10 rounded-lg overflow-hidden shadow-2xl z-20"
                        >
                            {devices.map(device => (
                                <button
                                    key={device.id}
                                    onClick={() => {
                                        setSelectedDevice(device);
                                        setIsOpen(false);
                                    }}
                                    className={`w-full text-left px-4 py-3 flex items-center space-x-3 hover:bg-white/5 transition-colors ${selectedDevice.id === device.id ? 'bg-primary/10 text-primary' : 'text-gray-300'
                                        }`}
                                >
                                    <device.icon size={18} />
                                    <span>{device.name}</span>
                                </button>
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Results */}
            <div className="bg-background/50 rounded-lg p-5 border border-white/5">
                <div className="flex justify-between items-end mb-6">
                    <div>
                        <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Estimated Value</span>
                        <div className="text-3xl font-bold text-primary">{selectedDevice.value}</div>
                    </div>
                    <div className="text-right">
                        <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">EcoPoints</span>
                        <div className="text-xl font-bold text-white flex items-center gap-1 justify-end">
                            <span className="text-yellow-400">★</span> {selectedDevice.points}
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Recoverable Materials</span>
                    {selectedDevice.materials.map((mat, i) => (
                        <div key={i} className="flex items-center justify-between">
                            <div className="flex items-center space-x-2 text-gray-300 text-sm">
                                <div className={`w-2 h-2 rounded-full ${mat.color}`}></div>
                                <span>{mat.name}</span>
                            </div>
                            <span className="text-white font-mono text-sm">{mat.amount}</span>
                        </div>
                    ))}
                </div>
            </div>

            <p className="text-center text-xs text-primary/80 mt-6 bg-primary/10 py-2 rounded-md">
                Recycling this properly helps recover these materials!
            </p>
        </div>
    );
};

export default MaterialEstimator;
