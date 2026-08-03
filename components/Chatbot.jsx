import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, User } from 'lucide-react';
import api from '../api/axios';

const Chatbot = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { text: "Hi! I'm your AI travel assistant. I can help you find the fastest, cheapest, or best balanced train routes. Try asking: 'Cheapest train from Station1 to Station10 tomorrow'.", isBot: true }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async (e) => {
        e?.preventDefault();
        if (!input.trim()) return;

        const userMessage = input.trim();
        setMessages(prev => [...prev, { text: userMessage, isBot: false }]);
        setInput('');
        setIsLoading(true);

        try {
            // Small simulated delay for UX
            await new Promise(r => setTimeout(r, 600));

            const res = await api.post('/chatbot/query', { message: userMessage });
            setMessages(prev => [...prev, { text: res.data.answer, isBot: true }]);
        } catch (err) {
            setMessages(prev => [...prev, { text: 'Sorry, I encountered an error answering that.', isBot: true }]);
        } finally {
            setIsLoading(false);
        }
    };

    // Utility to render markdown-like bot responses (simple bold rendering)
    const formatBotText = (text) => {
        const parts = text.split('**');
        return parts.map((part, i) => i % 2 === 1 ? <strong key={i}>{part}</strong> : <span key={i}>{part}</span>);
    };

    return (
        <div className="chatbot-widget">
            {!isOpen && (
                <button className="chatbot-toggle" onClick={() => setIsOpen(true)}>
                    <MessageSquare size={28} />
                </button>
            )}

            {isOpen && (
                <div className="chatbot-window">
                    <div className="chat-header">
                        <div className="flex items-center gap-2 font-bold">
                            <Bot size={20} /> AI Assistant
                        </div>
                        <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                            <X size={20} />
                        </button>
                    </div>

                    <div className="chat-body">
                        {messages.map((msg, idx) => (
                            <div key={idx} className={`chat-bubble ${msg.isBot ? 'bot' : 'user'}`}>
                                {msg.isBot ? formatBotText(msg.text) : msg.text}
                            </div>
                        ))}
                        {isLoading && (
                            <div className="chat-bubble bot text-muted">
                                Thinking...
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <form className="chat-input" onSubmit={handleSend}>
                        <input
                            type="text"
                            placeholder="Ask me about routes..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                        />
                        <button type="submit" disabled={isLoading}>
                            <Send size={18} />
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
};

export default Chatbot;
