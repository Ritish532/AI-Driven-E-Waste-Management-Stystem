import { useState } from 'react';
import { Leaf, Globe, Zap, Users, Shield, Send } from 'lucide-react';
import toast from 'react-hot-toast';

const About = () => {
    const [formData, setFormData] = useState({ name: '', email: '', message: '' });

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formData.name || !formData.email || !formData.message) return;

        toast.success('Message sent successfully! We will get back to you soon.');
        setFormData({ name: '', email: '', message: '' });
    };

    return (
        <div className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            {/* Hero / Mission */}
            <div className="text-center max-w-3xl mx-auto mb-20 relative">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-primary/20 rounded-full blur-3xl pointer-events-none"></div>
                <h1 className="text-4xl md:text-5xl font-heading font-extrabold text-white mb-6">
                    Our Mission
                </h1>
                <p className="text-xl text-gray-300 leading-relaxed font-light">
                    We are on a mission to completely eliminate toxic electronic waste from landfills by empowering consumers with AI-driven guidance, accessible drop-off points, and gamified incentives.
                </p>
            </div>

            {/* The Problem Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center mb-24">
                <div>
                    <h2 className="text-3xl font-heading font-bold text-white mb-6">The E-Waste Crisis</h2>
                    <p className="text-gray-400 mb-6 leading-relaxed">
                        Electronic waste is the fastest-growing waste stream in the world. Modern devices contain toxic materials like lead and mercury, which contaminate soil and groundwater when improperly discarded.
                    </p>
                    <ul className="space-y-4">
                        <li className="flex items-start">
                            <Globe className="text-red-400 mr-3 shrink-0 mt-1" size={20} />
                            <span className="text-gray-300">Over <strong className="text-white">62 million metric tons</strong> of e-waste are generated globally each year.</span>
                        </li>
                        <li className="flex items-start">
                            <Shield className="text-red-400 mr-3 shrink-0 mt-1" size={20} />
                            <span className="text-gray-300">Only <strong className="text-white">22%</strong> is formally collected and recycled in an environmentally sound manner.</span>
                        </li>
                        <li className="flex items-start">
                            <Zap className="text-red-400 mr-3 shrink-0 mt-1" size={20} />
                            <span className="text-gray-300">We throw away <strong className="text-white">$91 billion</strong> worth of recoverable precious metals annually.</span>
                        </li>
                    </ul>
                </div>
                <div className="glass-panel p-8 relative overflow-hidden flex flex-col items-center justify-center text-center h-full min-h-[300px]">
                    <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-primary/10"></div>
                    <Leaf className="text-primary w-20 h-20 mb-6 relative z-10" />
                    <h3 className="text-2xl font-bold text-white mb-2 relative z-10">We Can Fix This</h3>
                    <p className="text-gray-400 relative z-10">EcoRecycle AI bridges the gap between consumers and certified recycling infrastructure.</p>
                </div>
            </div>



            {/* Contact Form */}
            <div className="max-w-xl mx-auto">
                <div className="text-center mb-10">
                    <h2 className="text-3xl font-heading font-bold text-white mb-2">Get in Touch</h2>
                    <p className="text-gray-400">Have suggestions, partnership inquiries, or found a bug? Let us know!</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Name</label>
                            <input
                                type="text"
                                required
                                className="w-full bg-surface border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                            <input
                                type="email"
                                required
                                className="w-full bg-surface border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors"
                                value={formData.email}
                                onChange={e => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Message</label>
                        <textarea
                            required
                            rows={5}
                            className="w-full bg-surface border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors resize-none"
                            value={formData.message}
                            onChange={e => setFormData({ ...formData, message: e.target.value })}
                        />
                    </div>
                    <button
                        type="submit"
                        className="w-full bg-primary text-background font-bold rounded-lg px-4 py-4 flex items-center justify-center hover:bg-primary/90 transition-colors"
                    >
                        <Send className="mr-2" size={18} />
                        Send Message
                    </button>
                </form>
            </div>
        </div>
    );
};

export default About;
