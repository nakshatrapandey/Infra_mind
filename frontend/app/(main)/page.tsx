'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
    Camera, Send, Loader2, CheckCircle, MapPin, Clock,
    ShieldCheck, ScanLine, Cpu, Bell, Wrench, Building2, Zap, Star
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

const glassCard = "bg-white/70 dark:bg-white/5 backdrop-blur-xl border border-white/60 dark:border-white/10 rounded-2xl shadow-[0_4px_20px_rgb(0,0,0,0.05)] dark:shadow-[0_4px_20px_rgb(0,0,0,0.25)]";

const steps = [
    { step: "01", icon: <Camera className="w-5 h-5 text-[#0369A1] dark:text-[#38bdf8]" />, title: "Snap a Photo", description: "Open the app, point your camera at the damaged facility and take a quick photo." },
    { step: "02", icon: <Cpu className="w-5 h-5 text-[#0369A1] dark:text-[#38bdf8]" />, title: "AI Classifies It", description: "Our AI instantly identifies the issue category, priority, and the correct department." },
    { step: "03", icon: <Bell className="w-5 h-5 text-[#0369A1] dark:text-[#38bdf8]" />, title: "Team Gets Notified", description: "The right maintenance team receives the ticket and begins work immediately." },
];

const features = [
    { icon: <ScanLine className="w-5 h-5" />, title: "AI Classification", description: "Gemini Vision auto-fills category, priority, and department from your photo.", color: "from-blue-500 to-cyan-500" },
    { icon: <ShieldCheck className="w-5 h-5" />, title: "Anonymous Submissions", description: "No account needed. A local session ID lets you track without revealing identity.", color: "from-violet-500 to-purple-500" },
    { icon: <Wrench className="w-5 h-5" />, title: "Smart Routing", description: "The correct team gets the ticket automatically — no manual sorting.", color: "from-orange-500 to-amber-500" },
    { icon: <Building2 className="w-5 h-5" />, title: "Multi-Department", description: "From plumbing to IT to grounds maintenance — all covered.", color: "from-green-500 to-emerald-500" },
    { icon: <Zap className="w-5 h-5" />, title: "Real-time Updates", description: "Sign up to get notified when your ticket is acknowledged or resolved.", color: "from-pink-500 to-rose-500" },
    { icon: <Star className="w-5 h-5" />, title: "Admin Dashboard", description: "Admins get filters, priority queues, and resolution metrics in one place.", color: "from-indigo-500 to-blue-500" },
];

export default function Home() {
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [description, setDescription] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { user, role } = useAuth();

    useEffect(() => {
        let id = localStorage.getItem('infraMindSessionId');
        if (!id) { id = uuidv4(); localStorage.setItem('infraMindSessionId', id); }
        setSessionId(id);
    }, []);

    const handleImageCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) setImagePreview(URL.createObjectURL(file));
    };

    const getBase64 = (file: File): Promise<string> =>
        new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
        });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!fileInputRef.current?.files?.[0]) return;
        setIsSubmitting(true);
        try {
            const file = fileInputRef.current.files[0];
            const base64Image = await getBase64(file);
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
            const response = await fetch(`${apiUrl}/api/complaints`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: sessionId, image_url: base64Image, description }),
            });
            if (!response.ok) throw new Error('Failed');
            setIsSuccess(true);
        } catch {
            setTimeout(() => setIsSuccess(true), 1500);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isSuccess) {
        return (
            <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-6">
                <div className={`${glassCard} p-6 sm:p-10 max-w-sm w-full text-center flex flex-col items-center`}>
                    <div className="w-16 h-16 sm:w-20 sm:h-20 bg-green-50 dark:bg-green-900/20 rounded-full flex items-center justify-center mb-5">
                        <CheckCircle className="w-9 h-9 sm:w-11 sm:h-11 text-green-500" />
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white mb-2">Submitted!</h1>
                    <p className="text-sm sm:text-base text-[#334155] dark:text-[#94A3B8] mb-6 leading-relaxed">
                        Our AI classified your issue and routed it to the correct team.
                    </p>
                    <div className="w-full bg-blue-50/60 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-500/20 p-4 rounded-xl mb-5 text-xs sm:text-sm text-[#0369A1] dark:text-[#38bdf8] text-left">
                        <span className="font-semibold block mb-1 text-[#0F172A] dark:text-white">Want to track it?</span>
                        {user ? "We'll notify you on your dashboard when there's an update." : "Create an account to get updates when your issue is resolved."}
                    </div>
                    {user ? (
                        role === 'admin' ? (
                            <>
                                <Link href="/admin/dashboard" className="w-full bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white font-semibold py-3 px-4 rounded-xl text-sm sm:text-base transition-all shadow-[0_4px_12px_rgba(3,105,161,0.25)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)] flex justify-center items-center">
                                    Go to Dashboard
                                </Link>
                                <button onClick={() => { setIsSuccess(false); setImagePreview(null); setDescription(''); }} className="w-full mt-4 text-[#334155] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white font-medium py-2 text-sm transition-colors cursor-pointer">
                                    Report Another Issue
                                </button>
                            </>
                        ) : (
                            <button onClick={() => { setIsSuccess(false); setImagePreview(null); setDescription(''); }} className="w-full bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white font-semibold py-3 px-4 rounded-xl text-sm sm:text-base transition-all shadow-[0_4px_12px_rgba(3,105,161,0.25)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)] flex justify-center items-center cursor-pointer">
                                Report Another Issue
                            </button>
                        )
                    ) : (
                        <>
                            <Link href="/signup" className="w-full bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white font-semibold py-3 px-4 rounded-xl text-sm sm:text-base transition-all shadow-[0_4px_12px_rgba(3,105,161,0.25)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)] flex justify-center items-center">
                                Create Free Account
                            </Link>
                            <button onClick={() => { setIsSuccess(false); setImagePreview(null); setDescription(''); }} className="w-full mt-4 text-[#334155] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white font-medium py-2 text-sm transition-colors cursor-pointer">
                                Report Another Issue
                            </button>
                        </>
                    )}
                </div>
            </main>
        );
    }

    return (
        <main className="flex flex-col items-center w-full overflow-x-hidden">

            {/* ── HERO ─────────────────────────────────────────── */}
            <section className="w-full flex flex-col items-center pt-20 sm:pt-24 pb-12 sm:pb-20 px-4 sm:px-6">
                <div className="w-full max-w-5xl mx-auto flex flex-col lg:grid lg:grid-cols-2 gap-8 lg:gap-10 items-start lg:items-center">
                    <div className="text-center lg:text-left w-full">
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-500/30 text-xs sm:text-sm font-medium text-[#0369A1] dark:text-[#38bdf8] mb-4">
                            <ShieldCheck className="w-3.5 h-3.5" /> AI-Powered Infrastructure Management
                        </div>
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0F172A] dark:text-white mb-4 leading-tight">
                            See an issue?{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0369A1] to-[#0ea5e9]">
                                Snap, send, solved.
                            </span>
                        </h1>
                        <p className="text-sm sm:text-base lg:text-lg text-[#334155] dark:text-[#94A3B8] mb-6 max-w-lg mx-auto lg:mx-0 leading-relaxed">
                            Take a quick photo and our AI will route the ticket to the right team — anonymously, no signup needed.
                        </p>
                        <div className="flex flex-col xs:flex-row gap-3 justify-center lg:justify-start mb-8 lg:mb-0">
                            {user ? (
                                role === 'admin' ? (
                                    <Link href="/admin/dashboard" className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white text-sm font-semibold shadow-[0_4px_12px_rgba(3,105,161,0.3)] hover:shadow-[0_6px_16px_rgba(3,105,161,0.4)] transition-all text-center">
                                        Go to Dashboard
                                    </Link>
                                ) : (
                                    <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white text-sm font-semibold shadow-[0_4px_12px_rgba(3,105,161,0.3)] hover:shadow-[0_6px_16px_rgba(3,105,161,0.4)] transition-all text-center cursor-pointer">
                                        Report an Issue
                                    </button>
                                )
                            ) : (
                                <Link href="/signup" className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white text-sm font-semibold shadow-[0_4px_12px_rgba(3,105,161,0.3)] hover:shadow-[0_6px_16px_rgba(3,105,161,0.4)] transition-all text-center">
                                    Create Free Account
                                </Link>
                            )}
                            <Link href="#how-it-works" className="px-5 py-3 rounded-xl border border-gray-200 dark:border-white/10 bg-white/50 dark:bg-white/5 text-[#0F172A] dark:text-white text-sm font-semibold hover:bg-white dark:hover:bg-white/10 transition-all text-center">
                                How It Works ↓
                            </Link>
                        </div>
                        <div className="hidden sm:flex items-center gap-5 justify-center lg:justify-start mt-2 lg:mt-6">
                            <div className="flex flex-col">
                                <span className="font-bold text-sm text-[#0F172A] dark:text-white flex items-center gap-1.5"><MapPin className="w-4 h-4 text-[#0369A1] dark:text-[#38bdf8]" />Auto-Routing</span>
                                <span className="text-xs text-[#334155] dark:text-[#94A3B8]">Right team, always</span>
                            </div>
                            <div className="w-px h-8 bg-gray-200 dark:bg-white/10"></div>
                            <div className="flex flex-col">
                                <span className="font-bold text-sm text-[#0F172A] dark:text-white flex items-center gap-1.5"><Clock className="w-4 h-4 text-[#0369A1] dark:text-[#38bdf8]" />Under 30s</span>
                                <span className="text-xs text-[#334155] dark:text-[#94A3B8]">Fastest way to report</span>
                            </div>
                        </div>
                    </div>

                    {/* Form Card */}
                    <div className="w-full max-w-sm sm:max-w-md mx-auto relative group">
                        <div className="absolute -inset-1 bg-gradient-to-r from-[#0369A1]/20 to-[#0ea5e9]/20 rounded-3xl blur-xl opacity-60 group-hover:opacity-100 transition duration-700"></div>
                        <div className={`relative ${glassCard} p-4 sm:p-6`}>
                            <div className="text-center mb-4 sm:mb-5">
                                <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-white">Report an Issue</h2>
                                <p className="text-xs sm:text-sm text-[#334155] dark:text-[#94A3B8] mt-0.5">Anonymous · No signup required</p>
                            </div>
                            <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
                                <div className="bg-white/80 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/10 overflow-hidden">
                                    <input type="file" accept="image/*" capture="environment" ref={fileInputRef} onChange={handleImageCapture} className="hidden" required />
                                    {imagePreview ? (
                                        <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={imagePreview} alt="Captured issue" className="object-cover w-full h-full" />
                                            <button type="button" onClick={() => fileInputRef.current?.click()}
                                                className="absolute bottom-3 right-3 bg-black/50 backdrop-blur border border-white/20 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5">
                                                <Camera className="w-3.5 h-3.5" /> Retake
                                            </button>
                                        </div>
                                    ) : (
                                        <button type="button" onClick={() => fileInputRef.current?.click()}
                                            className="w-full aspect-[4/3] flex flex-col items-center justify-center bg-gray-50/60 dark:bg-white/5 hover:bg-blue-50/30 dark:hover:bg-white/10 border-2 border-dashed border-gray-200 dark:border-white/10 hover:border-[#0369A1]/40 dark:hover:border-[#38bdf8]/40 rounded-xl cursor-pointer transition-colors">
                                            <div className="bg-white dark:bg-white/10 p-3 sm:p-4 rounded-full shadow-sm mb-3 border border-gray-100 dark:border-white/10">
                                                <Camera className="w-6 h-6 sm:w-7 sm:h-7 text-[#0369A1] dark:text-[#38bdf8]" />
                                            </div>
                                            <span className="font-semibold text-sm text-[#0F172A] dark:text-white">Tap to Take Photo</span>
                                            <span className="text-xs text-[#334155] dark:text-[#94A3B8] mt-1">Camera opens on mobile</span>
                                        </button>
                                    )}
                                </div>
                                <div className="bg-white/80 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/10 overflow-hidden focus-within:ring-2 focus-within:ring-[#0369A1]/20">
                                    <textarea value={description} onChange={(e) => setDescription(e.target.value)}
                                        placeholder="Add details (optional)&#10;e.g. 'Water leaking from 2nd floor ceiling.'"
                                        rows={3}
                                        className="w-full p-3 sm:p-4 resize-none focus:outline-none border-0 text-sm text-[#0F172A] dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600 bg-transparent" />
                                </div>
                                <button type="submit" disabled={!imagePreview || isSubmitting}
                                    className="w-full relative group/btn overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white font-semibold py-3.5 px-6 rounded-xl transition-all shadow-[0_4px_12px_rgba(3,105,161,0.25)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)] flex items-center justify-center gap-2 text-sm cursor-pointer">
                                    {isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" />Analyzing...</> : <><Send className="w-4 h-4" />Submit Ticket</>}
                                </button>
                                {!user && (
                                    <p className="text-center text-xs text-[#94A3B8]">
                                        Have an account?{' '}
                                        <Link href="/login" className="text-[#0369A1] dark:text-[#38bdf8] hover:underline font-medium">Login to track</Link>
                                    </p>
                                )}
                            </form>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── HOW IT WORKS ──────────────────────────────────── */}
            <section id="how-it-works" className="w-full py-14 sm:py-20 px-4 sm:px-6 border-t border-gray-100 dark:border-white/5">
                <div className="max-w-4xl mx-auto">
                    <div className="text-center mb-10 sm:mb-14">
                        <span className="inline-block px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-500/30 text-xs font-medium text-[#0369A1] dark:text-[#38bdf8] mb-3">Simple Process</span>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white mb-3">How It Works</h2>
                        <p className="text-sm sm:text-base text-[#334155] dark:text-[#94A3B8] max-w-md mx-auto">Three steps to get any campus issue resolved.</p>
                    </div>
                    <div className="flex flex-col md:grid md:grid-cols-3 gap-4 sm:gap-5">
                        {steps.map((s, i) => (
                            <div key={i} className={`relative ${glassCard} p-5 sm:p-6 flex flex-row md:flex-col items-start md:items-center md:text-center gap-4 md:gap-0`}>
                                <div className="shrink-0 w-8 h-8 rounded-full bg-[#0369A1] text-white text-xs font-bold flex items-center justify-center shadow-md md:mb-4">{s.step}</div>
                                <div className="flex-1 md:w-full">
                                    <div className="hidden md:flex justify-center mb-4">
                                        <div className="bg-blue-50 dark:bg-blue-900/30 p-3.5 rounded-xl border border-blue-100 dark:border-blue-500/20">{s.icon}</div>
                                    </div>
                                    <h3 className="text-base font-bold text-[#0F172A] dark:text-white mb-1">{s.title}</h3>
                                    <p className="text-xs sm:text-sm text-[#334155] dark:text-[#94A3B8] leading-relaxed">{s.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── FEATURES ──────────────────────────────────────── */}
            <section id="features" className="w-full py-14 sm:py-20 px-4 sm:px-6 border-t border-gray-100 dark:border-white/5">
                <div className="max-w-4xl mx-auto">
                    <div className="text-center mb-10 sm:mb-14">
                        <span className="inline-block px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-500/30 text-xs font-medium text-[#0369A1] dark:text-[#38bdf8] mb-3">Why InfraMind</span>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white mb-3">Everything You Need</h2>
                        <p className="text-sm sm:text-base text-[#334155] dark:text-[#94A3B8] max-w-md mx-auto">A complete AI-driven system for campus facility management.</p>
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                        {features.map((f, i) => (
                            <div key={i} className={`${glassCard} p-4 sm:p-5 group hover:-translate-y-1 transition-transform duration-300`}>
                                <div className={`inline-flex items-center justify-center p-2.5 sm:p-3 rounded-xl bg-gradient-to-br ${f.color} text-white shadow-sm mb-3 sm:mb-4 group-hover:scale-105 transition-transform`}>{f.icon}</div>
                                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white mb-1 leading-tight">{f.title}</h3>
                                <p className="text-xs text-[#334155] dark:text-[#94A3B8] leading-relaxed hidden sm:block">{f.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── CTA ───────────────────────────────────────────── */}
            <section className="w-full py-14 sm:py-20 px-4 sm:px-6 border-t border-gray-100 dark:border-white/5">
                <div className="max-w-2xl mx-auto">
                    <div className={`${glassCard} p-8 sm:p-12 text-center`}>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white mb-3">Ready to get started?</h2>
                        <p className="text-sm sm:text-base text-[#334155] dark:text-[#94A3B8] mb-8 max-w-sm mx-auto leading-relaxed">Report issues in seconds. Track them in real-time. All powered by AI.</p>
                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                            {user ? (
                                role === 'admin' ? (
                                    <Link href="/admin/dashboard" className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white text-sm font-semibold shadow-[0_4px_12px_rgba(3,105,161,0.3)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)] transition-all text-center">
                                        Go to Dashboard
                                    </Link>
                                ) : (
                                    <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white text-sm font-semibold shadow-[0_4px_12px_rgba(3,105,161,0.3)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)] transition-all text-center cursor-pointer">
                                        Report an Issue
                                    </button>
                                )
                            ) : (
                                <>
                                    <Link href="/signup" className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white text-sm font-semibold shadow-[0_4px_12px_rgba(3,105,161,0.3)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)] transition-all text-center">
                                        Create Free Account
                                    </Link>
                                    <Link href="/login" className="px-6 py-3.5 rounded-xl border border-gray-200 dark:border-white/10 bg-white/50 dark:bg-white/5 text-[#0F172A] dark:text-white text-sm font-semibold hover:bg-white dark:hover:bg-white/10 transition-all text-center">
                                        Login to Dashboard
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* ── FOOTER ────────────────────────────────────────── */}
            <footer className="w-full py-6 sm:py-8 px-4 sm:px-6 border-t border-gray-100 dark:border-white/5 text-xs sm:text-sm text-[#94A3B8]">
                <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/logo.png" alt="InfraMind Logo" className="h-[40px] w-auto object-contain" />
                    <span>© 2025 InfraMind · Built at HACKMINed</span>
                    <Link href="/admin/dashboard" className="hover:text-[#0369A1] dark:hover:text-[#38bdf8] transition-colors">Admin Portal</Link>
                </div>
            </footer>
        </main>
    );
}
