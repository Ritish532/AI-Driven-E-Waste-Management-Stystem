import { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, Send, MessageSquare, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { restPostDoc } from '../firebase/firestoreRest';
import toast from 'react-hot-toast';

const Feedback = () => {
    const { currentUser } = useAuth();
    const [rating, setRating] = useState(0);
    const [hover, setHover] = useState(0);
    const [type, setType] = useState('suggestion');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (rating === 0 || !message.trim()) {
            toast.error('Please provide a rating and a message.');
            return;
        }

        setLoading(true);
        try {
            const idToken = await currentUser.getIdToken();
            const feedbackData = {
                uid: currentUser.uid,
                userName: currentUser.displayName || 'Anonymous User',
                userEmail: currentUser.email,
                rating,
                type,
                message: message.trim(),
                timestamp: new Date().toISOString(),
                status: 'new'
            };

            await restPostDoc('feedback', feedbackData, idToken);
            setSubmitted(true);
            toast.success('Thank you for your feedback!');
        } catch (error) {
            console.error('Feedback submission error:', error);
            toast.error('Failed to submit feedback. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (submitted) {
        return (
            <div className="min-h-screen pt-24 pb-12 px-4 flex items-center justify-center">
                <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="glass-panel p-12 text-center max-w-lg border-primary/20"
                >
                    <div className="w-20 h-20 bg-primary/20 text-primary rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle2 size={40} />
                    </div>
                    <h2 className="text-3xl font-heading font-bold text-white mb-4">Feedback Received!</h2>
                    <p className="text-gray-400 mb-8">Your contribution helps us build a greener, smarter future. Our team will review your suggestions shortly.</p>
                    <button 
                        onClick={() => setSubmitted(false)}
                        className="btn-primary-premium font-bold px-8"
                    >
                        Submit Another
                    </button>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
            <div className="mb-10 text-center">
                <h1 className="text-4xl font-heading font-bold text-white mb-4">Share Your Experience</h1>
                <p className="text-gray-400 max-w-2xl mx-auto">
                    Help us improve EcoRecycle AI. Whether it's a bug report, a feature suggestion, or just some love, we want to hear from you.
                </p>
            </div>

            <div className="glass-panel p-8 md:p-12 border-white/5 shadow-2xl relative overflow-hidden">
                {/* Background glow */}
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/10 rounded-full blur-3xl"></div>
                
                <form onSubmit={handleSubmit} className="relative z-10 space-y-8">
                    {/* Rating Selection */}
                    <div className="text-center">
                        <p className="text-gray-300 font-medium mb-4">How would you rate our platform?</p>
                        <div className="flex justify-center space-x-3">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    onClick={() => setRating(star)}
                                    onMouseEnter={() => setHover(star)}
                                    onMouseLeave={() => setHover(0)}
                                    className="focus:outline-none transition-transform hover:scale-125 duration-200"
                                >
                                    <Star
                                        size={48}
                                        className={`${
                                            star <= (hover || rating) 
                                            ? 'text-yellow-400 fill-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.4)]' 
                                            : 'text-gray-600'
                                        } transition-colors`}
                                    />
                                </button>
                            ))}
                        </div>
                        {rating > 0 && (
                            <p className="text-yellow-400/80 text-sm mt-4 font-bold tracking-widest uppercase">
                                {['Disappointing', 'Mediocre', 'Good', 'Excellent', 'Mind-blowing!'][rating - 1]}
                            </p>
                        )}
                    </div>

                    {/* Feedback Type */}
                    <div>
                         <p className="text-gray-300 font-medium mb-4">Feedback Type</p>
                         <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {[
                                { id: 'bug', label: 'Bug Report', icon: AlertCircle, color: 'text-red-400', bg: 'bg-red-400/10' },
                                { id: 'suggestion', label: 'Suggestion', icon: MessageSquare, color: 'text-primary', bg: 'bg-primary/10' },
                                { id: 'praise', label: 'General Praise', icon: Star, color: 'text-blue-400', bg: 'bg-blue-400/10' },
                            ].map((item) => {
                                const Icon = item.icon;
                                const active = type === item.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setType(item.id)}
                                        className={`flex items-center space-x-3 p-4 rounded-xl border transition-all ${
                                            active 
                                            ? `${item.bg} border-primary shadow-[0_0_15px_rgba(61,220,132,0.1)]` 
                                            : 'border-white/5 bg-white/5 hover:bg-white/10'
                                        }`}
                                    >
                                        <Icon size={20} className={active ? item.color : 'text-gray-500'} />
                                        <span className={`text-sm font-bold ${active ? 'text-white' : 'text-gray-400'}`}>{item.label}</span>
                                    </button>
                                );
                            })}
                         </div>
                    </div>

                    {/* Message Area */}
                    <div>
                        <p className="text-gray-300 font-medium mb-4">Tell us more</p>
                        <textarea
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Your thoughts, suggestions, or issues..."
                            className="w-full bg-background border border-white/10 rounded-2xl p-6 text-white text-lg min-h-[200px] focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all placeholder:text-gray-600"
                        />
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full btn-primary-premium py-4 rounded-2xl font-bold text-lg flex items-center justify-center space-x-3 group"
                    >
                        {loading ? (
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-background"></div>
                        ) : (
                            <>
                                <span>Submit Feedback</span>
                                <Send size={20} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                            </>
                        )}
                    </button>
                </form>
            </div>

            {/* Privacy Note */}
            <p className="text-center text-gray-500 text-sm mt-8">
                Your feedback is valuable to us. We use it to prioritize new features and fix performance issues.
            </p>
        </div>
    );
};

export default Feedback;
