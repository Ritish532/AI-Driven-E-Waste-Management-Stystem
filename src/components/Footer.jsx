import { Link } from 'react-router-dom';

const Footer = () => {
    return (
        <footer className="bg-surface border-t border-white/10 pt-12 pb-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
                    <div className="col-span-1 md:col-span-2">
                        <Link to="/" className="flex items-center space-x-2 mb-4">
                            <span className="text-2xl">♻</span>
                            <span className="font-heading font-bold text-xl tracking-tight text-white">
                                EcoRecycle AI
                            </span>
                        </Link>
                        <p className="text-gray-400 text-sm max-w-xs">
                            Disposing electronic waste the right way. AI-powered guidance for a greener, more sustainable planet.
                        </p>
                    </div>
                    <div>
                        <h3 className="font-heading font-semibold text-white mb-4">Quick Links</h3>
                        <ul className="space-y-2">
                            <li><Link to="/centers" className="text-gray-400 hover:text-primary text-sm transition-colors">Find Centers</Link></li>
                            <li><Link to="/ai-guide" className="text-gray-400 hover:text-primary text-sm transition-colors">Ask AI Guide</Link></li>
                            <li><Link to="/rewards" className="text-gray-400 hover:text-primary text-sm transition-colors">Rewards Program</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="font-heading font-semibold text-white mb-4">Company</h3>
                        <ul className="space-y-2">
                            <li><Link to="/about" className="text-gray-400 hover:text-primary text-sm transition-colors">About Us</Link></li>
                            <li><Link to="/login" className="text-gray-400 hover:text-primary text-sm transition-colors">Login / Sign Up</Link></li>
                            <li><a href="#" className="text-gray-400 hover:text-primary text-sm transition-colors">Contact</a></li>
                        </ul>
                    </div>
                </div>
                <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center text-xs text-gray-500">
                    <p>&copy; {new Date().getFullYear()} EcoRecycle AI. All rights reserved.</p>
                    <div className="flex space-x-4 mt-4 md:mt-0">
                        <a href="#" className="hover:text-primary transition-colors">Privacy Policy</a>
                        <a href="#" className="hover:text-primary transition-colors">Terms of Service</a>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
