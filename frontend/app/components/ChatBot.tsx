'use client';

import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2, Ticket, Search, Bot, User } from 'lucide-react';

// ─── TYPES ───────────────────────────────────────────
interface Message {
    id: string;
    role: 'bot' | 'user';
    content: string;
    tickets?: TicketInfo[];
    timestamp: Date;
}

interface TicketInfo {
    _id: string;
    category: string;
    department: string;
    priority: string;
    status: string;
    description: string;
    created_at: string;
    location: string;
}

// ─── HELPERS ─────────────────────────────────────────
const statusColors: Record<string, { bg: string; text: string }> = {
    'Open': { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-300' },
    'In Progress': { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-300' },
    'Resolved': { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-300' },
    'Escalated': { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-300' },
    'Closed': { bg: 'bg-gray-100 dark:bg-gray-800/30', text: 'text-gray-600 dark:text-gray-400' },
};

const priorityDots: Record<string, string> = {
    'High': 'bg-red-500',
    'Medium': 'bg-amber-500',
    'Low': 'bg-green-500',
};

const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

const genId = () => Math.random().toString(36).slice(2, 10);

// ─── TICKET CARD ─────────────────────────────────────
function TicketCard({ ticket }: { ticket: TicketInfo }) {
    const sc = statusColors[ticket.status] || statusColors['Open'];
    const pd = priorityDots[ticket.priority] || 'bg-gray-400';

    return (
        <div className="bg-white/80 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl p-3 mt-2 space-y-2 shadow-sm">
            <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#0369A1] dark:text-[#38bdf8]">
                    #{ticket._id.slice(-6)}
                </span>
                <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${sc.bg} ${sc.text}`}>
                    {ticket.status}
                </span>
            </div>
            <p className="text-xs text-[#334155] dark:text-[#CBD5E1] line-clamp-2 leading-relaxed">
                {ticket.description || 'No description provided'}
            </p>
            <div className="flex items-center gap-3 text-[10px] text-[#94A3B8]">
                <span className="flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full ${pd}`} />
                    {ticket.priority}
                </span>
                <span>📁 {ticket.category}</span>
                <span>🏢 {ticket.department}</span>
            </div>
            <div className="text-[10px] text-[#94A3B8]">
                📅 {formatTime(ticket.created_at)}
                {ticket.location && <span> · 📍 {ticket.location}</span>}
            </div>
        </div>
    );
}

// ─── MAIN CHATBOT COMPONENT ──────────────────────────
export default function ChatBot() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [hasInitialized, setHasInitialized] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

    // Scroll to bottom on new messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    // Focus input when opened
    useEffect(() => {
        if (isOpen && inputRef.current) {
            setTimeout(() => inputRef.current?.focus(), 300);
        }
    }, [isOpen]);

    // Send welcome message on first open
    useEffect(() => {
        if (isOpen && !hasInitialized) {
            setHasInitialized(true);
            addBotMessage(
                "👋 Hey there! I'm the InfraMind Assistant.\n\nI can help you check the status of your maintenance tickets. What would you like to do?",
            );
        }
    }, [isOpen, hasInitialized]);

    const addBotMessage = (content: string, tickets?: TicketInfo[]) => {
        setMessages(prev => [...prev, {
            id: genId(),
            role: 'bot',
            content,
            tickets,
            timestamp: new Date(),
        }]);
    };

    const addUserMessage = (content: string) => {
        setMessages(prev => [...prev, {
            id: genId(),
            role: 'user',
            content,
            timestamp: new Date(),
        }]);
    };

    // ─── Fetch user's tickets ────────────────────────
    const fetchMyTickets = async () => {
        addUserMessage('📋 Show my tickets');
        setIsTyping(true);

        const sessionId = localStorage.getItem('infraMindSessionId');
        if (!sessionId) {
            setIsTyping(false);
            addBotMessage("I couldn't find your session ID. It seems you haven't submitted any tickets from this device yet. Try submitting one first! 🎫");
            return;
        }

        try {
            const res = await fetch(`${API_URL}/api/complaints/user/${sessionId}`);
            const data = await res.json();
            setIsTyping(false);

            if (data.count === 0) {
                addBotMessage("No tickets found for your session. If you've submitted a complaint, it should appear here. Try submitting one from the form above! ☝️");
            } else {
                addBotMessage(`Found **${data.count}** ticket${data.count > 1 ? 's' : ''} linked to your session:`, data.data);
            }
        } catch {
            setIsTyping(false);
            addBotMessage("⚠️ Couldn't connect to the server. Please make sure the backend is running and try again.");
        }
    };

    // ─── Track by ticket ID ──────────────────────────
    const trackTicket = async (ticketId: string) => {
        setIsTyping(true);
        try {
            const res = await fetch(`${API_URL}/api/complaints/track/${ticketId}`);
            const data = await res.json();
            setIsTyping(false);

            if (res.ok && data.data) {
                addBotMessage(`Here's the status of ticket **#${ticketId.slice(-6)}**:`, [data.data]);
            } else {
                addBotMessage(data.error || "I couldn't find that ticket. Please double-check the ID and try again. 🔍");
            }
        } catch {
            setIsTyping(false);
            addBotMessage("⚠️ Couldn't connect to the server. Please try again in a moment.");
        }
    };

    // ─── Handle user input ───────────────────────────
    const handleSend = async () => {
        const text = input.trim();
        if (!text) return;
        setInput('');
        addUserMessage(text);

        const lower = text.toLowerCase();

        // Check if it looks like a MongoDB ObjectId (24 hex chars)
        if (/^[a-f0-9]{24}$/i.test(text)) {
            await trackTicket(text);
            return;
        }

        // Check for keywords
        if (lower.includes('my ticket') || lower.includes('my complaint') || lower.includes('my issue') || lower === 'check' || lower === 'status') {
            await fetchMyTickets();
            return;
        }

        if (lower.includes('track') || lower.includes('find') || lower.includes('search')) {
            setIsTyping(true);
            setTimeout(() => {
                setIsTyping(false);
                addBotMessage("Sure! Please paste your **ticket ID** (the long code you received after submitting) and I'll look it up for you. 🔍");
            }, 500);
            return;
        }

        if (lower.includes('help') || lower === 'hi' || lower === 'hello' || lower === 'hey') {
            setIsTyping(true);
            setTimeout(() => {
                setIsTyping(false);
                addBotMessage("Here's what I can help with:\n\n• **\"My tickets\"** — See all tickets from this device\n• **Paste a ticket ID** — Track a specific ticket\n• **\"Help\"** — Show this menu\n\nJust type or tap one of the quick actions below! 👇");
            }, 400);
            return;
        }

        // Default response
        setIsTyping(true);
        setTimeout(() => {
            setIsTyping(false);
            addBotMessage("I'm not sure what you mean. Try:\n\n• Typing **\"my tickets\"** to see your complaints\n• Pasting a **ticket ID** to track it\n• Typing **\"help\"** for more options");
        }, 500);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // ─── Render ──────────────────────────────────────
    return (
        <>
            {/* FLOATING BUBBLE */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 cursor-pointer
                    ${isOpen
                        ? 'bg-gray-900 dark:bg-white/10 rotate-0 scale-90'
                        : 'bg-gradient-to-br from-[#0369A1] to-[#0ea5e9] hover:scale-110 shadow-[0_4px_20px_rgba(3,105,161,0.4)]'
                    }`}
                aria-label={isOpen ? 'Close chat' : 'Open chat'}
            >
                {isOpen ? (
                    <X className="w-5 h-5 text-white" />
                ) : (
                    <>
                        <MessageCircle className="w-6 h-6 text-white" />
                        {/* Pulse ring */}
                        <span className="absolute inset-0 rounded-full bg-[#0369A1]/30 animate-ping" />
                    </>
                )}
            </button>

            {/* CHAT PANEL */}
            <div className={`fixed bottom-24 right-6 z-50 w-[360px] sm:w-[380px] transition-all duration-300 origin-bottom-right
                ${isOpen ? 'scale-100 opacity-100 translate-y-0' : 'scale-95 opacity-0 translate-y-4 pointer-events-none'}`}
            >
                <div className="flex flex-col h-[520px] bg-white/95 dark:bg-[#0F1629]/95 backdrop-blur-2xl border border-gray-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden">

                    {/* HEADER */}
                    <div className="flex items-center gap-3 px-5 py-4 bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white shrink-0">
                        <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                            <Bot className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                            <p className="text-sm font-bold">InfraMind Assistant</p>
                            <p className="text-[10px] text-white/70 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
                                Online · Ready to help
                            </p>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {/* MESSAGES */}
                    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scroll-smooth">
                        {messages.map(msg => (
                            <div key={msg.id} className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                                {/* Avatar */}
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'bot'
                                        ? 'bg-gradient-to-br from-[#0369A1] to-[#0ea5e9] text-white'
                                        : 'bg-gray-200 dark:bg-white/10 text-gray-600 dark:text-gray-300'
                                    }`}>
                                    {msg.role === 'bot' ? <Bot className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                                </div>

                                {/* Bubble */}
                                <div className={`max-w-[80%] ${msg.role === 'user' ? 'text-right' : ''}`}>
                                    <div className={`inline-block px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed whitespace-pre-line
                                        ${msg.role === 'bot'
                                            ? 'bg-gray-100 dark:bg-white/5 text-[#334155] dark:text-[#CBD5E1] rounded-tl-md'
                                            : 'bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white rounded-tr-md'
                                        }`}
                                    >
                                        {msg.content.split(/\*\*(.*?)\*\*/g).map((part, i) =>
                                            i % 2 === 1 ? <strong key={i}>{part}</strong> : part
                                        )}
                                    </div>

                                    {/* Ticket cards */}
                                    {msg.tickets?.map(t => (
                                        <TicketCard key={t._id} ticket={t} />
                                    ))}

                                    <p className="text-[10px] text-[#94A3B8] mt-1 px-1">
                                        {msg.timestamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                            </div>
                        ))}

                        {/* Typing indicator */}
                        {isTyping && (
                            <div className="flex gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0369A1] to-[#0ea5e9] flex items-center justify-center text-white shrink-0">
                                    <Bot className="w-3.5 h-3.5" />
                                </div>
                                <div className="bg-gray-100 dark:bg-white/5 px-4 py-3 rounded-2xl rounded-tl-md">
                                    <div className="flex items-center gap-1">
                                        <span className="w-2 h-2 rounded-full bg-[#94A3B8] animate-bounce [animation-delay:0ms]" />
                                        <span className="w-2 h-2 rounded-full bg-[#94A3B8] animate-bounce [animation-delay:150ms]" />
                                        <span className="w-2 h-2 rounded-full bg-[#94A3B8] animate-bounce [animation-delay:300ms]" />
                                    </div>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* QUICK ACTIONS */}
                    <div className="px-4 pb-2 flex gap-2 shrink-0">
                        <button
                            onClick={fetchMyTickets}
                            disabled={isTyping}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-500/20 text-[11px] font-semibold text-[#0369A1] dark:text-[#38bdf8] hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors cursor-pointer disabled:opacity-50"
                        >
                            <Ticket className="w-3 h-3" /> My Tickets
                        </button>
                        <button
                            onClick={() => {
                                if (!isTyping) {
                                    addBotMessage("Sure! Paste the **ticket ID** below and I'll track it for you. 🔍");
                                    setTimeout(() => inputRef.current?.focus(), 100);
                                }
                            }}
                            disabled={isTyping}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-500/20 text-[11px] font-semibold text-[#0369A1] dark:text-[#38bdf8] hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors cursor-pointer disabled:opacity-50"
                        >
                            <Search className="w-3 h-3" /> Track by ID
                        </button>
                    </div>

                    {/* INPUT BAR */}
                    <div className="px-4 pb-4 pt-1 shrink-0">
                        <div className="flex items-center gap-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-[#0369A1]/20 transition-all">
                            <input
                                ref={inputRef}
                                type="text"
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder="Type a message..."
                                disabled={isTyping}
                                className="flex-1 bg-transparent text-sm text-[#0F172A] dark:text-white placeholder:text-gray-400 focus:outline-none disabled:opacity-50"
                            />
                            <button
                                onClick={handleSend}
                                disabled={!input.trim() || isTyping}
                                className="p-1.5 rounded-lg bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white disabled:opacity-30 hover:shadow-md transition-all cursor-pointer disabled:cursor-not-allowed"
                            >
                                {isTyping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
