import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    MapPin, MessageSquare, Award, Zap,
    BarChart, Camera, Recycle, Leaf, TrendingUp,
    User, ShieldCheck, Truck, Star, ChevronRight
} from 'lucide-react';
import MaterialEstimator from '../components/MaterialEstimator';
import ScrollVideo from '../components/ScrollVideo';
import { restListDocs } from '../firebase/firestoreRest';

const Home = () => {
    const [count, setCount] = useState({ tons: 0, value: 0, recycled: 0 });
    const [testimonials, setTestimonials] = useState([]);

    // Animated stats and testimonials fetch
    useEffect(() => {
        // Fetch stats
        setCount({ tons: 50, value: 62, recycled: 17 });
        
        // Fetch testimonials (limit to 3 for home page)
        const fetchTestimonials = async () => {
            try {
                const data = await restListDocs('feedback');
                setTestimonials(data.filter(f => f.type === 'praise' || f.rating >= 4).slice(0, 3));
            } catch (err) {
                console.error("Testimonials fetch error:", err);
            }
        };
        fetchTestimonials();
    }, []);

    return (
        <div className="relative min-h-screen bg-forest-dark">
            <ScrollVideo />
            {/* Hero Section */}
            <motion.section 
                className="relative pt-40 pb-24 overflow-hidden"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ margin: "-200px" }}
                transition={{ duration: 1 }}
            >
                {/* Lush Gradient Background */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(16,185,129,0.1),transparent_50%),radial-gradient(circle_at_80%_70%,rgba(5,150,105,0.05),transparent_50%)]"></div>
                
                {/* Animated Background Orbs */}
                <div className="absolute top-[-10%] left-[-5%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[120px] animate-pulse-slow"></div>
                <div className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[40%] bg-primary-dark/5 rounded-full blur-[120px]"></div>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 1, ease: "easeOut" }}
                        >
                            <div className="inline-flex items-center space-x-2 bg-primary/10 rounded-full px-4 py-2 border border-primary/20 mb-8 animate-fade-in">
                                <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse"></span>
                                <span className="text-xs font-bold tracking-widest uppercase text-primary-light">The Future of E-Waste Management</span>
                            </div>
                            <h1 className="text-6xl md:text-7xl font-heading font-extrabold text-white leading-[1.1] mb-8">
                                Dispose E-Waste the <span className="text-gradient">Right Way</span>
                            </h1>
                            <p className="text-xl text-gray-400 mb-10 max-w-xl leading-relaxed">
                                Don't let your old electronics pollute the planet. Discover local drop-off centers, get AI guidance on safe disposal, and earn rewards for going green.
                            </p>
                            <div className="flex flex-wrap gap-4">
                                <Link to="/login?role=user" className="btn-primary-premium text-lg group">
                                    <User className="group-hover:animate-bounce" size={22} />
                                    User Access
                                </Link>
                                <Link to="/login?role=collector" className="btn-premium bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 text-lg backdrop-blur-md flex items-center space-x-2 px-6 py-3 rounded-xl transition-all">
                                    <Truck size={22} />
                                    <span>Collector Login</span>
                                </Link>
                                <Link to="/login?role=admin" className="btn-premium bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400 text-lg backdrop-blur-md flex items-center space-x-2 px-6 py-3 rounded-xl transition-all">
                                    <ShieldCheck size={22} />
                                    <span>Admin Portal</span>
                                </Link>
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.8, delay: 0.2 }}
                            className="flex justify-center lg:justify-end"
                        >
                            <MaterialEstimator />
                        </motion.div>
                    </div>
                </div>
            </motion.section>

            {/* Stats Section */}
            <section className="py-16 bg-forest relative overflow-hidden border-y border-white/5">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="flex flex-col space-y-8 bg-surface/50 backdrop-blur-3xl rounded-[2.5rem] p-12 border border-white/5 shadow-2xl">
                        <div className="text-center animate-slide-up">
                            <div className="text-5xl md:text-6xl font-bold text-white font-heading mb-2">
                                <motion.span
                                    initial={{ count: 0 }}
                                    animate={{ count: count.tons }}
                                    transition={{ duration: 2 }}
                                >{count.tons}</motion.span>M+
                            </div>
                            <p className="text-primary-light font-bold tracking-widest uppercase text-xs">Tons of E-Waste Yearly</p>
                        </div>
                        <div className="text-center py-8 border-y border-white/5 animate-slide-up animate-delay-100">
                            <div className="text-5xl md:text-6xl font-bold text-white font-heading mb-2">
                                $<motion.span
                                    initial={{ count: 0 }}
                                    animate={{ count: count.value }}
                                    transition={{ duration: 2 }}
                                >{count.value}</motion.span>B
                            </div>
                            <p className="text-red-400 font-bold tracking-widest uppercase text-xs">Lost Material Value</p>
                        </div>
                        <div className="text-center animate-slide-up animate-delay-200">
                            <div className="text-5xl md:text-6xl font-bold text-primary-light font-heading mb-2">
                                <motion.span
                                    initial={{ count: 0 }}
                                    animate={{ count: count.recycled }}
                                    transition={{ duration: 2 }}
                                >{count.recycled}</motion.span>%
                            </div>
                            <p className="text-primary-light font-bold tracking-widest uppercase text-xs">Properly Recycled</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section className="py-32 bg-forest-dark relative overflow-hidden">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60%] h-[60%] bg-primary/5 rounded-full blur-[140px] pointer-events-none"></div>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="text-center max-w-3xl mx-auto mb-20 animate-slide-up">
                        <h2 className="text-4xl md:text-5xl font-heading font-extrabold text-white mb-6">How It Works</h2>
                        <p className="text-gray-400 text-lg">Three simple steps to make a positive impact on the environment while earning rewards.</p>
                    </div>

                    <div className="flex flex-col space-y-12 relative max-w-4xl mx-auto">
                        {[
                            {
                                icon: MessageSquare,
                                title: "1. Describe Device",
                                desc: "Tell our AI what device you want to dispose of, or scan it with your camera.",
                                color: "text-primary-light",
                                bg: "bg-primary/20"
                            },
                            {
                                icon: MapPin,
                                title: "2. Get Guidance",
                                desc: "Receive step-by-step safe disposal instructions and locate the nearest authorized center.",
                                color: "text-emerald-400",
                                bg: "bg-emerald-400/20"
                            },
                            {
                                icon: Award,
                                title: "3. Earn Rewards",
                                desc: "Drop off your e-waste, verify your transaction, and collect EcoPoints to redeem for vouchers.",
                                color: "text-primary",
                                bg: "bg-primary/20"
                            }
                        ].map((step, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.6, delay: index * 0.15 }}
                                className="glass-card p-10 flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-10 hover:-translate-y-2"
                            >
                                <div className={`w-28 h-28 shrink-0 rounded-3xl ${step.bg} flex items-center justify-center shadow-inner border border-white/10 group-hover:scale-110 transition-transform`}>
                                    <step.icon size={48} className={step.color} />
                                </div>
                                <div className="text-center md:text-left">
                                    <h3 className="text-3xl font-bold text-white mb-4 font-heading">{step.title}</h3>
                                    <p className="text-gray-400 text-lg leading-relaxed">{step.desc}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Testimonials Section */}
            {testimonials.length > 0 && (
                <section className="py-24 bg-forest/30 border-t border-white/5">
                    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center mb-16">
                            <h2 className="text-sm font-bold text-primary tracking-widest uppercase mb-3">Community Voices</h2>
                            <h3 className="text-4xl md:text-5xl font-bold text-white font-heading">What Our Warriors Say</h3>
                        </div>

                        <div className="flex flex-col space-y-8">
                            {testimonials.map((t, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, x: -20 }}
                                    whileInView={{ opacity: 1, x: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.5, delay: i * 0.2 }}
                                    className="glass-card p-8 flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8 hover:bg-white/5 transition-all group"
                                >
                                    <div className="w-16 h-16 shrink-0 rounded-full bg-primary/20 flex items-center justify-center text-primary text-2xl font-bold border border-primary/30 group-hover:scale-110 transition-transform">
                                        {t.userName?.[0]?.toUpperCase() || 'E'}
                                    </div>
                                    <div className="flex-1 text-center md:text-left">
                                        <div className="flex items-center justify-center md:justify-start space-x-1 mb-3">
                                            {[...Array(t.rating)].map((_, star) => (
                                                <Star key={star} size={14} className="text-yellow-400 fill-yellow-400 shadow-xl" />
                                            ))}
                                        </div>
                                        <p className="text-xl text-gray-300 italic mb-4 leading-relaxed line-clamp-3">"{t.message}"</p>
                                        <p className="text-white font-bold">{t.userName}</p>
                                        <p className="text-xs text-primary/60 font-medium uppercase tracking-tighter">Verified Eco Warrior</p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                        
                        <div className="mt-12 text-center">
                            <Link to="/feedback" className="inline-flex items-center space-x-2 text-primary hover:text-white transition-colors group">
                                <span className="font-bold">Share your own experience</span>
                                <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                            </Link>
                        </div>
                    </div>
                </section>
            )}

            {/* Features Section */}
            <section className="py-24 px-4 relative overflow-hidden">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-3xl mx-auto mb-20 animate-slide-up">
                        <h2 className="text-4xl md:text-5xl font-heading font-extrabold text-white mb-6">Powerful Features</h2>
                        <p className="text-gray-400 text-lg">Everything you need to manage your personal electronic waste footprint.</p>
                    </div>

                    <div className="flex flex-col space-y-6 max-w-4xl mx-auto">
                        {[
                            { icon: MessageSquare, title: "AI Chatbot", desc: "24/7 intelligent guidance on device materials, risks, and disposal methods." },
                            { icon: MapPin, title: "Location Finder", desc: "Interactive map of certified e-waste recycling and refurbishing centers." },
                            { icon: Award, title: "Reward System", desc: "Earn and redeem EcoPoints for exclusive discounts and vouchers." },
                            { icon: Zap, title: "Material Value Estimator", desc: "Discover the hidden value of precious metals in your old electronics." },
                            { icon: BarChart, title: "Impact Dashboard", desc: "Track your personal carbon footprint reduction and materials recovered." },
                            { icon: Camera, title: "Image Recognition", desc: "Automatically identify devices and components just by taking a photo." }
                        ].map((feature, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, scale: 0.95 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.4, delay: i * 0.1 }}
                                className="glass-card p-8 group cursor-pointer flex items-center space-x-8"
                            >
                                <div className="w-16 h-16 shrink-0 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-all duration-300 border border-primary/20 group-hover:scale-110 group-hover:rotate-3">
                                    <feature.icon className="text-primary-light" size={32} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-white mb-2 font-heading">{feature.title}</h3>
                                    <p className="text-gray-400 text-sm leading-relaxed">{feature.desc}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Testimonials */}
            <section className="py-24 bg-background border-t border-white/10 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl mix-blend-screen pointer-events-none"></div>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="text-center max-w-3xl mx-auto mb-16">
                        <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-6">What Users Say</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {[
                            { name: "Priya Sharma", role: "Eco-Enthusiast", quote: "I had 3 old laptops gathering dust. EcoRecycle AI showed me exactly where to drop them off and I earned enough points for a ₹500 Amazon voucher!", location: "Mumbai" },
                            { name: "Rahul Verma", role: "Tech Professional", quote: "The AI guide is brilliant. It told me my old swollen battery was a fire hazard and guided me on safe handling before taking it to the center.", location: "Bangalore" },
                            { name: "Ananya Desai", role: "Student", quote: "Love the dashboard! Seeing exactly how much CO2 I've saved makes the effort of proper recycling totally worth it. The interface is gorgeous too.", location: "Pune" }
                        ].map((testimonial, i) => (
                            <div key={i} className="glass-panel p-8 relative">
                                <div className="text-primary text-6xl absolute top-4 left-4 opacity-20 font-serif">"</div>
                                <p className="text-gray-300 relative z-10 mb-6 italic">"{testimonial.quote}"</p>
                                <div className="flex items-center space-x-4 border-t border-white/10 pt-6">
                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-blue-500 flex items-center justify-center text-background font-bold text-lg">
                                        {testimonial.name.charAt(0)}
                                    </div>
                                    <div>
                                        <h4 className="text-white font-bold text-sm">{testimonial.name}</h4>
                                        <span className="text-gray-500 text-xs">{testimonial.role} &bull; {testimonial.location}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Home;
