'use client';

import React from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { Sun, Moon, UserCircle, LogIn, LayoutDashboard, LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';

export default function Navbar() {
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const { user, role, loading } = useAuth();

    useEffect(() => {
        setMounted(true);
        const onScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', onScroll);
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    return (
        <nav className={`fixed top-0 w-full z-50 border-b border-white/20 dark:border-white/5 transition-all duration-300 px-6 py-3 ${scrolled
            ? 'bg-white/80 dark:bg-[#0A0F1E]/90 backdrop-blur-lg shadow-sm'
            : 'bg-white/60 dark:bg-[#0A0F1E]/70 backdrop-blur-md'
            }`}>
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
                {/* Logo */}
                <Link href="/" className="flex items-center gap-3 group outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1] rounded-lg shrink-0">
                    <div className="relative flex items-center justify-center w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#0369A1] to-[#0ea5e9] shadow-[0_4px_12px_rgba(3,105,161,0.3)] group-hover:shadow-[0_4px_20px_rgba(3,105,161,0.5)] transition-shadow duration-300">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 3L2 8L12 13L22 8L12 3Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M2 13L12 18L22 13" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M2 18L12 23L22 18" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>
                    <span className="font-bold text-xl tracking-tight text-[#0F172A] dark:text-white group-hover:text-[#0369A1] dark:group-hover:text-[#38bdf8] transition-colors duration-200">
                        InfraMind
                    </span>
                </Link>

                {/* Desktop Nav Links */}
                <div className="hidden md:flex items-center gap-6 text-sm font-medium text-[#334155] dark:text-[#94A3B8]">
                    <Link href="#how-it-works" className="hover:text-[#0369A1] dark:hover:text-[#38bdf8] transition-colors duration-200">How it works</Link>
                    <Link href="#features" className="hover:text-[#0369A1] dark:hover:text-[#38bdf8] transition-colors duration-200">Features</Link>
                </div>

                {/* Right-side actions */}
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    {/* Auth Actions */}
                    {!loading && (
                        user ? (
                            <>
                                {role === 'admin' && (
                                    <Link
                                        href="/admin/dashboard"
                                        className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium text-[#334155] dark:text-[#94A3B8] hover:text-[#0369A1] dark:hover:text-[#38bdf8] border border-transparent hover:border-gray-200 dark:hover:border-white/10 hover:bg-white/50 dark:hover:bg-white/5 transition-all duration-200"
                                    >
                                        <LayoutDashboard className="w-4 h-4" />
                                        Dashboard
                                    </Link>
                                )}
                                <button
                                    onClick={() => signOut(auth)}
                                    className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-red-500 to-rose-500 text-white text-sm font-semibold shadow-[0_2px_8px_rgba(239,68,68,0.3)] hover:shadow-[0_4px_14px_rgba(239,68,68,0.4)] transition-all duration-200 cursor-pointer"
                                    title="Sign Out"
                                >
                                    <LogOut className="w-4 h-4" />
                                    <span className="hidden sm:inline">Logout</span>
                                </button>
                            </>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium text-[#334155] dark:text-[#94A3B8] hover:text-[#0369A1] dark:hover:text-[#38bdf8] border border-transparent hover:border-gray-200 dark:hover:border-white/10 hover:bg-white/50 dark:hover:bg-white/5 transition-all duration-200"
                                >
                                    <LogIn className="w-4 h-4" />
                                    Login
                                </Link>
                                <Link
                                    href="/signup"
                                    className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white text-sm font-semibold shadow-[0_2px_8px_rgba(3,105,161,0.3)] hover:shadow-[0_4px_14px_rgba(3,105,161,0.4)] transition-all duration-200"
                                >
                                    <UserCircle className="w-4 h-4" />
                                    <span className="hidden sm:inline">Sign Up</span>
                                </Link>
                            </>
                        )
                    )}

                    {/* Dark Mode Toggle */}
                    {mounted && (
                        <button
                            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                            className="flex items-center justify-center w-9 h-9 rounded-full border border-gray-200 dark:border-white/10 bg-white/50 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 text-[#334155] dark:text-[#94A3B8] hover:text-[#0369A1] dark:hover:text-[#38bdf8] transition-all duration-200 cursor-pointer"
                            aria-label="Toggle dark mode"
                        >
                            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                        </button>
                    )}
                </div>
            </div>
        </nav>
    );
}
