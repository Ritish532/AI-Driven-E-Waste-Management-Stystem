import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, Loader2, Trash2 } from 'lucide-react';
import { Anthropic } from '@anthropic-ai/sdk';
import toast from 'react-hot-toast';

const AIGuide = () => {
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            content: "Hi there! I'm EcoRecycle AI. Tell me what electronic device you want to dispose of, and I'll tell you how to do it safely, where to take it, and how many EcoPoints you can earn."
        }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const quickReplies = [
        "Old iPhone", "Swollen Laptop Battery", "Broken Printer", "Macbook Charger", "CRT Television", "Microwave"
    ];

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async (text) => {
        if (!text.trim()) return;

        const userMessage = { role: 'user', content: text };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const apiKey = import.meta.env.VITE_AI_API_KEY;

            // If no API key is set, use mock response after a delay
            if (!apiKey || apiKey === 'your_openai_or_anthropic_key') {
                setTimeout(() => {
                    const mockResponse = {
                        role: 'assistant',
                        content: `**Harmful Materials in a ${text}:**\nMost electronics contain heavy metals like lead, mercury, and cadmium which can leach into soil if landfilled.\n\n**Safe Disposal Steps:**\n1. Back up any personal data.\n2. Do not attempt to dismantle it yourself.\n3. Take it to a certified e-waste bin.\n\n**Reuse/Repair:**\nIf it still turns on, consider donating it to a local school!\n\n**Accepted At:**\nAny of the "All E-ware" or dedicated drop-off centers found on our maps.\n\n**EcoPoints Earned:**\nYou can earn approximately 50-120 EcoPoints for this device.\n\n*(Note: This is a mock offline response. Add VITE_AI_API_KEY to your .env to enable the real AI!)*`
                    };
                    setMessages(prev => [...prev, mockResponse]);
                    setIsLoading(false);
                }, 1500);
                return;
            }

            // If API key is present, use Anthropic
            const anthropic = new Anthropic({
                apiKey: apiKey,
                dangerouslyAllowBrowser: true // Required for client-side calls
            });

            const response = await anthropic.messages.create({
                model: "claude-3-haiku-20240307",
                max_tokens: 1024,
                system: "You are EcoRecycle AI, an expert assistant for electronic waste disposal. When a user mentions an electronic device, respond with: (1) Harmful materials it contains, (2) Safe disposal steps, (3) Whether it can be donated/repaired, (4) What type of center accepts it, (5) Estimated EcoPoints for recycling (calculate based on device size: phone=50pts, laptop=120pts, battery=30pts, TV=200pts, other=40pts). Always be encouraging and eco-friendly in tone. Use markdown formatting.",
                messages: messages.map(m => ({ role: m.role, content: m.content })).concat([{ role: 'user', content: text }])
            });

            setMessages(prev => [...prev, { role: 'assistant', content: response.content[0].text }]);

        } catch (error) {
            console.error('AI Error:', error);
            toast.error('Failed to get a response from AI.');
            // Add fallback message on error
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: `Sorry, I encountered an error connecting to my brain. Please try again later or verify your API key.`
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    // Simple Markdown parser for bold and newlines to avoid adding marked/dompurify dependencies for a simple chat
    const formatText = (text) => {
        return text.split('\\n').map((line, i) => (
            <span key={i}>
                {line.split(/(.*?)/g).map((chunk, j) => {
                    if (chunk.match(/^\*.*\*$/)) {
                        // Handle italics mapping *text*
                        return <i key={j}>{chunk.slice(1, -1)}</i>;
                    }
                    if (chunk.match(/^\*\*.*?\*\*$/)) {
                        // Handle bold **text**
                        return <strong key={j} className="text-white font-bold">{chunk.slice(2, -2)}</strong>;
                    }
                    return chunk;
                })}
                <br />
            </span>
        ));
    };

    // A better regex-based replacement for bold to keep it simple but working well
    const renderMessageContent = (content) => {
        const htmlString = content
            .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>')
            .replace(/\*(.*?)\*/g, '<em class="text-emerald-300 italic">$1</em>')
            .replace(/\n/g, '<br />');

        return <div dangerouslySetInnerHTML={{ __html: htmlString }} />;
    };

    return (
        <div className="min-h-[90vh] pt-24 pb-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto flex flex-col h-screen">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-3xl font-heading font-bold text-white flex items-center">
                        <Sparkles className="mr-3 text-primary" />
                        AI Disposal Guide
                    </h1>
                    <p className="text-gray-400 mt-1">Ask questions about how to safely break down and recycle your tech.</p>
                </div>
                <button
                    onClick={() => setMessages([messages[0]])}
                    className="text-gray-500 hover:text-red-400 transition-colors p-2 rounded-full hover:bg-white/5"
                    title="Clear Chat"
                >
                    <Trash2 size={20} />
                </button>
            </div>

            <div className="flex-1 glass-panel flex flex-col overflow-hidden mb-4 border border-white/10 shadow-2xl relative">
                {/* Background logo watermark */}
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-[0.03] pointer-events-none">
                    <span className="text-[20rem]">♻</span>
                </div>

                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar relative z-10">
                    {messages.map((msg, index) => (
                        <div
                            key={index}
                            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                            <div className={`flex max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                <div className={`flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full mb-auto ${msg.role === 'user'
                                        ? 'bg-blue-500/20 text-blue-400 ml-4 border border-blue-500/30'
                                        : 'bg-primary/20 text-primary mr-4 border border-primary/30'
                                    }`}>
                                    {msg.role === 'user' ? <User size={20} /> : <Bot size={20} />}
                                </div>

                                <div className={`px-5 py-4 rounded-2xl ${msg.role === 'user'
                                        ? 'bg-blue-500 text-white rounded-tr-none shadow-md shadow-blue-500/20'
                                        : 'bg-surfaceHighlight border border-white/10 text-gray-300 rounded-tl-none leading-relaxed'
                                    }`}>
                                    {msg.role === 'user' ? (
                                        <div className="whitespace-pre-wrap">{msg.content}</div>
                                    ) : (
                                        <div className="prose prose-invert prose-sm max-w-none text-gray-300">
                                            {renderMessageContent(msg.content)}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}

                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="flex max-w-[85%] flex-row">
                                <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full mb-auto bg-primary/20 text-primary mr-4 border border-primary/30">
                                    <Bot size={20} />
                                </div>
                                <div className="px-5 py-4 rounded-2xl bg-surfaceHighlight border border-white/10 rounded-tl-none flex justify-center items-center gap-2">
                                    <div className="w-2 h-2 bg-primary rounded-full animate-bounce"></div>
                                    <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                    <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Quick Replies */}
                {messages.length === 1 && (
                    <div className="px-6 pb-2 pt-4 border-t border-white/5 bg-background/50 flex flex-nowrap overflow-x-auto gap-2 scrollbar-hide relative z-10">
                        {quickReplies.map((reply, i) => (
                            <button
                                key={i}
                                onClick={() => handleSend(reply)}
                                className="whitespace-nowrap px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-sm text-gray-300 transition-colors hover:text-white"
                            >
                                {reply}
                            </button>
                        ))}
                    </div>
                )}

                {/* Input Area */}
                <div className="p-4 bg-background border-t border-white/10 relative z-10">
                    <form
                        onSubmit={(e) => { e.preventDefault(); handleSend(input); }}
                        className="relative flex items-center"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="E.g., I have an old broken microwave..."
                            className="w-full bg-surface border border-white/10 rounded-full pl-6 pr-14 py-4 text-white placeholder-gray-500 focus:outline-none focus:border-primary/50 transition-colors shadow-inner"
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || isLoading}
                            className="absolute right-2 top-2 bottom-2 aspect-square bg-primary text-background rounded-full flex items-center justify-center hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:hover:bg-primary z-20"
                        >
                            <Send size={18} className="translate-x-[-1px] translate-y-[1px]" />
                        </button>
                    </form>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />
        </div>
    );
};

export default AIGuide;
