import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Upload, Trash2, Save, FlaskConical, Database, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { restPostDoc } from '../firebase/firestoreRest';
import toast from 'react-hot-toast';

const DatasetCollector = () => {
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [image, setImage] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [metadata, setMetadata] = useState({
        deviceModel: '',
        serialNumber: '',
        label: 'intact', // 'intact' or 'missing'
        notes: ''
    });
    const fileInputRef = useRef(null);

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImage(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!image) {
            toast.error("Please provide an image first!");
            return;
        }

        if (!metadata.deviceModel) {
            toast.error("Please enter the device model.");
            return;
        }

        setLoading(true);
        try {
            const idToken = await currentUser.getIdToken();
            
            // Convert file to base64
            const base64Data = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result.split(',')[1]);
                reader.readAsDataURL(image);
            });

            const payload = {
                ...metadata,
                imageData: base64Data,
                mimeType: image.type,
                collectorId: currentUser.uid,
                collectorName: currentUser.displayName || currentUser.name || 'Anonymous',
                timestamp: new Date().toISOString()
            };

            await restPostDoc('dataset', payload, idToken);
            
            toast.success("Training sample saved to forensic lab!");
            // Reset form
            setImage(null);
            setPreview(null);
            setMetadata({
                deviceModel: '',
                serialNumber: '',
                label: 'intact',
                notes: ''
            });
        } catch (error) {
            console.error("Dataset upload error:", error);
            toast.error("Failed to save training sample. Check your connection.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-10">
                <div>
                    <h1 className="text-3xl font-heading font-bold text-white flex items-center">
                        <FlaskConical className="mr-3 text-amber-500" />
                        Forensic Dataset Lab
                    </h1>
                    <p className="text-gray-400 mt-1">Collecting training data for hardware integrity identification.</p>
                </div>
                <div className="hidden md:flex items-center gap-4 bg-white/5 border border-white/10 px-4 py-2 rounded-xl">
                    <Database size={18} className="text-primary" />
                    <span className="text-sm font-medium text-gray-300 italic">Future Model Version: <span className="text-primary">v0.1-training</span></span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                {/* Left: Image Capture */}
                <div className="glass-card p-8 flex flex-col items-center justify-center min-h-[450px] relative group">
                    {preview ? (
                        <div className="w-full h-full flex flex-col animate-fade-in">
                            <div className="relative w-full h-80 rounded-2xl overflow-hidden mb-6 border border-white/10 shadow-2xl">
                                <img src={preview} alt="Sample" className="w-full h-full object-cover" />
                                <div className="absolute top-4 right-4">
                                    <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                        metadata.label === 'intact' ? 'bg-emerald-500/80 text-white' : 'bg-red-500/80 text-white'
                                    }`}>
                                        {metadata.label}
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => { setImage(null); setPreview(null); }}
                                className="flex items-center justify-center gap-2 text-gray-500 hover:text-red-400 transition-colors py-2 text-sm"
                            >
                                <Trash2 size={16} />
                                Remove and Retake
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center text-center">
                            <div className="w-20 h-20 rounded-2xl bg-white/5 flex items-center justify-center mb-6 text-gray-500 border border-white/10 group-hover:border-amber-500/30 group-hover:bg-amber-500/5 transition-all duration-300">
                                <Camera size={32} />
                            </div>
                            <h3 className="text-xl font-bold text-white mb-2">Capture Interior Image</h3>
                            <p className="text-sm text-gray-500 mb-8 max-w-[280px]">
                                Upload a clear, high-resolution photo of the device's internal circuitry or open chassis.
                            </p>
                            <button
                                onClick={() => fileInputRef.current.click()}
                                className="btn-primary-premium !rounded-full !px-8"
                            >
                                <Upload size={18} className="mr-2" />
                                Browse Forensic Sample
                            </button>
                        </div>
                    )}
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleImageChange}
                        accept="image/*"
                        className="hidden"
                    />
                </div>

                {/* Right: Metadata & Tagging */}
                <div className="glass-panel p-8">
                    <h3 className="text-lg font-bold text-white mb-6 flex items-center">
                        <Info size={18} className="mr-2 text-amber-500" />
                        Sample Metadata
                    </h3>

                    <form onSubmit={handleUpload} className="space-y-5">
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">Device Model</label>
                            <input
                                type="text"
                                placeholder="e.g., iPhone 13 Pro Max"
                                className="input-premium w-full !bg-background/30"
                                value={metadata.deviceModel}
                                onChange={(e) => setMetadata({ ...metadata, deviceModel: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">Serial / IMEI (Optional)</label>
                            <input
                                type="text"
                                placeholder="Unique identifier for the unit"
                                className="input-premium w-full !bg-background/30"
                                value={metadata.serialNumber}
                                onChange={(e) => setMetadata({ ...metadata, serialNumber: e.target.value })}
                            />
                        </div>

                        <div className="space-y-3">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">Condition Label</label>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setMetadata({ ...metadata, label: 'intact' })}
                                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border transition-all ${
                                        metadata.label === 'intact'
                                            ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.1)]'
                                            : 'bg-white/5 border-white/5 text-gray-500 hover:border-white/20'
                                    }`}
                                >
                                    <CheckCircle2 size={18} />
                                    <span className="font-bold text-sm">Intact</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMetadata({ ...metadata, label: 'missing' })}
                                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border transition-all ${
                                        metadata.label === 'missing'
                                            ? 'bg-red-500/10 border-red-500 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.1)]'
                                            : 'bg-white/5 border-white/5 text-gray-500 hover:border-white/20'
                                    }`}
                                >
                                    <AlertCircle size={18} />
                                    <span className="font-bold text-sm">Missing Parts</span>
                                </button>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">Forensic Notes</label>
                            <textarea
                                rows={4}
                                placeholder="Describe visible damage or specific missing components (e.g., 'Battery extracted, copper traces cut')"
                                className="input-premium w-full !bg-background/30 resize-none h-24"
                                value={metadata.notes}
                                onChange={(e) => setMetadata({ ...metadata, notes: e.target.value })}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading || !image}
                            className="w-full btn-premium bg-amber-500 text-white font-bold h-14 !rounded-xl disabled:opacity-50 disabled:cursor-not-allowed group relative overflow-hidden"
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-amber-600 to-amber-400 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <div className="relative flex items-center justify-center gap-2">
                                {loading ? (
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                ) : (
                                    <Save size={20} />
                                )}
                                <span>{loading ? 'Committing to Dataset...' : 'Save to Dataset'}</span>
                            </div>
                        </button>
                    </form>
                </div>
            </div>

            <div className="mt-12 p-6 glass-panel border-amber-500/10 bg-amber-500/5">
                <div className="flex gap-4">
                    <AlertCircle className="text-amber-500 shrink-0" size={24} />
                    <div>
                        <h4 className="font-bold text-white mb-1">Dataset Governance Notice</h4>
                        <p className="text-sm text-gray-500 leading-relaxed">
                            Every sample you upload is part of a high-integrity training pipeline. Please ensure images are well-lit and metadata is accurate. Incorrect labels can significantly degrade model performance during the inference phase.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DatasetCollector;
