import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Upload, RefreshCcw, CheckCircle2, Info, ArrowRight, Zap, AlertCircle } from 'lucide-react';
import { GoogleGenerativeAI } from "@google/generative-ai";
import { useAuth } from '../context/AuthContext';
import { restGetDoc, restPatchDoc } from '../firebase/firestoreRest';
import toast from 'react-hot-toast';

const analyzeWithFallback = async (key, base64Data, mimeType, isSecurityMode = false) => {
    // Expanded list of models to try
    const configSets = [
        { version: 'v1', models: ["gemini-flash-latest", "gemini-2.5-flash", "gemini-2.0-flash", "gemini-pro-latest"] },
        { version: 'v1beta', models: ["gemini-flash-latest", "gemini-pro-latest", "gemini-2.0-flash-exp"] }
    ];

    // Check if key is too short (truncated env issue)
    if (!key || key.length < 30) {
        throw new Error(`API Key looks truncated (Length: ${key?.length || 0}). Please ensure VITE_GEMINI_API_KEY is correctly set in .env.local and the server is restarted.`);
    }

    const genAI = new GoogleGenerativeAI(key);
    let lastError = null;

    for (const config of configSets) {
        for (const modelName of config.models) {
            try {
                console.log(`[AI] Trying model: ${modelName} on ${config.version}`);
                const model = genAI.getGenerativeModel({ model: modelName }, { apiVersion: config.version });

                let prompt = "";
                
                if (isSecurityMode === 'component') {
                    prompt = `SYSTEM: You are in HARDWARE FORENSIC MODE.
                    TASK: Analyze the image for INTERNAL COMPONENTS and ARCHITECTURAL INTEGRITY.
                    OUTPUT FORMAT:
                    1. **Device Integrity**: [Intact/Damaged/Parts Missing]
                    2. **Visible Components**: List specific tech parts (e.g., CMOS, Ribbon cables, capacitors).
                    3. **Security Audit**: Note any tampering or non-standard parts.
                    TONE: Technical, cold, forensic. DO NOT talk about recycling or sustainability.`;
                } else {
                    prompt = `SYSTEM: You are in ECOLOGICAL SUSTAINABILITY MODE.
                    TASK: Analyze the image for ENVIRONMENTAL IMPACT and DISPOSAL.
                    OUTPUT FORMAT:
                    1. **Product ID**: What is this?
                    2. **Toxicity Level**: List hazardous materials (e.g., Lead, Mercury).
                    3. **Recycling Path**: Step-by-step eco-friendly disposal instructions.
                    TONE: Encouraging, green-focused, conversational yet professional. DO NOT talk about hardware forensic details or circuit components.`;
                }

                const imagePart = { inlineData: { data: base64Data, mimeType } };

                const result = await model.generateContent([prompt, imagePart]);
                const response = await result.response;
                const text = response.text();

                if (text) {
                    console.log(`[AI] Success with model: ${modelName} (${config.version})`);
                    return text;
                }
            } catch (err) {
                console.warn(`[AI] ${modelName} (${config.version}) failed:`, err.message);
                lastError = err;

                // Handle fatal errors immediately
                if (err.message?.includes('403')) {
                    throw new Error("Permission denied. Please ensure 'Generative Language API' is enabled in your Google Cloud Project at https://console.cloud.google.com/apis/library/generativelanguage.googleapis.com");
                }
                if (err.message?.includes('API_KEY_INVALID')) {
                    throw new Error("Invalid API Key. Please verify the key in .env.local and restart the dev server.");
                }
            }
        }
    }
    throw lastError;
};

const EcoScanner = () => {
    const navigate = useNavigate();
    const [image, setImage] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [scannerMode, setScannerMode] = useState('standard'); // 'standard' or 'security'
    const { currentUser } = useAuth();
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
            setResult(null);
        }
    };

    const analyzeImage = async () => {
        if (!image) {
            toast.error("Please provide an image first!");
            return;
        }

        let keyToUse = import.meta.env.VITE_GEMINI_API_KEY;

        // If not in env, try fetching from backend (Firestore config)
        if (!keyToUse && currentUser) {
            setLoading(true);
            try {
                // Now using the fixed getIdToken method from our AuthContext
                const idToken = await currentUser.getIdToken();
                const config = await restGetDoc('config', 'ai', idToken);
                if (config?.apiKey && config.apiKey.length > 30) {
                    keyToUse = config.apiKey;
                    console.log("[Scanner] Successfully loaded key from backend Firestore.");
                }
            } catch (err) {
                console.warn("[Scanner] Could not fetch backend AI config:", err.message);
            }
        }

        if (!keyToUse || keyToUse.length < 30) {
            console.error("AI functionality is not configured properly.");
            toast.error("AI not configured. Please click the 'Repair' button below to fix it.");
            setLoading(false);
            return;
        }

        console.log(`[Scanner] Using API Key: ${keyToUse.substring(0, 8)}...${keyToUse.substring(keyToUse.length - 4)}`);


        setLoading(true);
        try {
            // Convert file to base64
            const base64Data = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result.split(',')[1]);
                reader.readAsDataURL(image);
            });

            const text = await analyzeWithFallback(keyToUse, base64Data, image.type, scannerMode === 'component' ? 'component' : false);
            setResult(text);
            toast.success(
                scannerMode === 'component' ? "Component identification complete!" : 
                "Eco analysis complete!"
            );
        } catch (error) {
            console.error("AI Analysis full error:", error);

            if (error.message?.includes('429')) {
                toast.error("AI is resting (Quota Exceeded). Please wait a minute before retrying.", { duration: 6000 });
            } else if (error.message?.includes('403')) {
                toast.error("Permission denied. Ensure the API is enabled in your Google Console.");
            } else {
                toast.error(error.message || "AI Analysis failed. See console for details.");
            }
        } finally {
            setLoading(false);
        }
    };

    const fixConfiguration = async () => {
        if (!currentUser) {
            toast.error("Please log in first to fix configuration.");
            return;
        }
        setLoading(true);
        try {
            const idToken = await currentUser.getIdToken(true);
            const key = "AIzaSyC7edsIt3x73aoEaS_qGhmleEMZVOM28A0";
            await restPatchDoc('config', 'ai', { apiKey: key }, idToken);
            toast.success("AI Configuration fixed in backend! Please try scanning now.");
            // Refresh local state if needed
        } catch (err) {
            console.error("Failed to fix config:", err);
            toast.error("Failed to update backend config. Check your permissions.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen pt-32 pb-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto animate-fade-in">
            <div className="text-center mb-16 px-4">
                <div className="inline-flex items-center space-x-2 bg-primary/10 rounded-full px-4 py-1.5 border border-primary/20 mb-6">
                    <Zap size={14} className="text-primary animate-pulse" />
                    <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-primary-light">Gemini AI Enhanced</span>
                </div>
                <h1 className="text-4xl md:text-6xl font-heading font-extrabold text-white mb-6">
                    AI <span className="text-gradient">Eco Scanner</span>
                </h1>
                <p className="text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed">
                    Take a photo of any electronic device to get an instant sustainability review or check for missing internal parts powered by Gemini AI.
                </p>
                
                {/* Mode Toggle */}
                <div className="mt-10 flex flex-wrap justify-center gap-4">
                    <button 
                        onClick={() => { setScannerMode('standard'); setResult(null); }}
                        className={`px-6 py-2.5 rounded-full text-sm font-bold transition-all flex items-center gap-2 border ${
                            scannerMode === 'standard' 
                            ? 'bg-primary text-background border-primary shadow-[0_4px_15px_rgba(61,220,132,0.3)]' 
                            : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10'
                        }`}
                    >
                        <Zap size={16} />
                        Standard Scan
                    </button>
                    <button 
                        onClick={() => { setScannerMode('component'); setResult(null); }}
                        className={`px-6 py-2.5 rounded-full text-sm font-bold transition-all flex items-center gap-2 border ${
                            scannerMode === 'component' 
                            ? 'bg-amber-500 text-white border-amber-400 shadow-[0_4px_15px_rgba(245,158,11,0.3)]' 
                            : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10'
                        }`}
                    >
                        <Info size={16} />
                        Component Analysis
                    </button>
                </div>
            </div>

            {/* Error / Setup State */}
            {!import.meta.env.VITE_GEMINI_API_KEY && !result && (
                <div className="glass-panel p-6 mb-8 border-primary/30 bg-primary/5 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                            <Zap size={24} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Integrate AI with Backend</h3>
                            <p className="text-sm text-gray-400">Environment variables are not loading. Let's fix it by saving the key to your Firestore backend.</p>
                        </div>
                    </div>
                    <button
                        onClick={fixConfiguration}
                        disabled={loading}
                        className="w-full md:w-auto py-3 px-8 bg-primary text-background font-bold rounded-xl hover:bg-primary/90 transition-all shadow-[0_0_20px_rgba(61,220,132,0.2)]"
                    >
                        {loading ? "Fixing..." : "Repair AI Config"}
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                {/* Upload Section */}
                <div className="glass-card p-10 flex flex-col items-center justify-center min-h-[400px] relative overflow-hidden group">
                    <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                    
                    {preview ? (
                        <div className="w-full h-full flex flex-col animate-fade-in">
                            <div className="relative w-full h-72 rounded-2xl overflow-hidden mb-8 border border-white/10 shadow-inner group/preview">
                                <img src={preview} alt="Preview" className="w-full h-full object-cover transition-transform duration-700 group-hover/preview:scale-110" />
                                <div className="absolute inset-0 bg-black/20 group-hover/preview:bg-black/10 transition-colors"></div>
                                
                                {loading && (
                                    <div className="absolute inset-0 overflow-hidden pointer-events-none">
                                        <div className={`absolute top-0 left-0 w-full h-0.5 ${
                                            scannerMode === 'component' ? 'bg-amber-500 shadow-[0_0_15px_#f59e0b]' :
                                            'bg-primary shadow-[0_0_15px_#10b981]'
                                        } animate-scan-line`}></div>
                                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/5 to-transparent opacity-30 animate-pulse"></div>
                                    </div>
                                )}
                            </div>
                            <div className="flex flex-col sm:flex-row gap-4">
                                <button
                                    onClick={() => fileInputRef.current.click()}
                                    className="flex-1 btn-premium bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm"
                                >
                                    <RefreshCcw size={16} />
                                    <span>Retake</span>
                                </button>
                                <button
                                    onClick={analyzeImage}
                                    disabled={loading}
                                    className="flex-[1.5] btn-primary-premium !py-3 text-sm"
                                >
                                    {loading ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                            <span>Analyzing...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Zap size={16} />
                                            <span>Start AI Review</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center text-center animate-slide-up">
                            <div className="w-24 h-24 rounded-3xl bg-primary/10 flex items-center justify-center mb-8 text-primary group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 border border-primary/20 shadow-lg shadow-primary/5">
                                <Camera size={38} />
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-3 font-heading">Capture or Upload</h3>
                            <p className="text-gray-400 text-sm mb-10 max-w-[250px] leading-relaxed">
                                Upload a clear photo of the electronic product you want to recycle.
                            </p>
                            <button
                                onClick={() => fileInputRef.current.click()}
                                className="btn-primary-premium !rounded-full !px-10"
                            >
                                <Upload size={18} />
                                <span>Select Image</span>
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

                {/* Result Section */}
                <div className="glass-panel p-6 flex flex-col h-full min-h-[350px]">
                    <div className="flex items-center space-x-2 mb-6 border-b border-white/5 pb-4">
                        <div className={`w-8 h-8 rounded bg-primary/20 flex items-center justify-center ${
                            scannerMode === 'component' ? 'text-amber-400' : 
                            'text-primary'
                        }`}>
                            {scannerMode === 'component' ? <Info size={18} /> : 
                             <CheckCircle2 size={18} />}
                        </div>
                        <h3 className="text-xl font-bold text-white font-heading">
                            {scannerMode === 'component' ? 'Component Analysis' : 
                             'Recycle Analysis'}
                        </h3>
                    </div>

                    <div className="flex-grow overflow-y-auto max-h-[400px] pr-2 custom-scrollbar">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center h-full space-y-4 py-12">
                                <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${scannerMode === 'component' ? 'border-amber-500' : 'border-primary'}`}></div>
                                <p className="text-gray-400 animate-pulse text-sm">
                                    {scannerMode === 'component' ? 'Running hardware forensic scan...' : 
                                     'Analyzing ecological impact...'}
                                </p>
                            </div>
                        ) : result ? (
                            <div className="prose prose-invert prose-sm max-w-none">
                                <div className={`p-4 rounded-xl border mb-4 ${
                                    scannerMode === 'component' ? 'bg-amber-500/5 border-amber-500/20' :
                                    'bg-white/5 border-white/10'
                                }`}>
                                    <div dangerouslySetInnerHTML={{ __html: result.replace(/\n/g, '<br/>') }} className="text-gray-300 leading-relaxed forensic-report" />
                                </div>

                                <div
                                    onClick={() => navigate('/centers')}
                                    className="flex items-center justify-between p-6 bg-primary/10 border border-primary/20 rounded-2xl cursor-pointer hover:bg-primary/20 transition-all group/cta"
                                >
                                    <div>
                                        <p className="text-primary font-bold">Find Nearby Centers</p>
                                        <p className="text-xs text-gray-400 mt-1">Ready to dispose properly?</p>
                                    </div>
                                    <button className="w-10 h-10 bg-primary text-background rounded-full flex items-center justify-center group-hover/cta:scale-110 group-hover/cta:bg-primary-light transition-all">
                                        <ArrowRight size={20} />
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full opacity-30 py-12 animate-pulse">
                                <Info size={64} className="text-gray-500 mb-6" />
                                <p className="text-gray-500 text-center text-sm font-medium">
                                    Waiting for image upload to provide expert ecological advice.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                .prose strong { color: #10b981; font-weight: 700; }
                .prose h1, .prose h2, .prose h3 { color: #fff; margin-top: 1.5rem; margin-bottom: 0.75rem; font-family: 'Syne', sans-serif; }
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255,255,255,0.02); border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(16,185,129,0.2); border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(16,185,129,0.4); }
                
                @keyframes scan {
                    0% { top: 0%; }
                    100% { top: 100%; }
                }
                .animate-scan-line {
                    animation: scan 2s linear infinite;
                }
                .forensic-report b { color: #f59e0b; }
                .forensic-report { font-family: 'JetBrains Mono', monospace, ui-monospace; font-size: 0.85rem; }
            `}} />
        </div >
    );
};

export default EcoScanner;
