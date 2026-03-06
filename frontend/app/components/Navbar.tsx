import React from 'react';
import Link from 'next/link';

export default function Navbar() {
    return (
        <nav className="fixed top-0 w-full z-50 border-b border-white/20 bg-white/60 backdrop-blur-md px-6 py-4 transition-all duration-300">
            <div className="max-w-6xl mx-auto flex items-center justify-between">
                <Link href="/" className="flex items-center gap-3 group outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1] rounded-lg">
                    <div className="relative flex items-center justify-center w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#0369A1] to-[#0ea5e9] shadow-[0_4px_12px_rgba(3,105,161,0.3)] group-hover:shadow-[0_4px_20px_rgba(3,105,161,0.5)] transition-shadow duration-300">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 3L2 8L12 13L22 8L12 3Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M2 13L12 18L22 13" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M2 18L12 23L22 18" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <div className="absolute inset-0 rounded-[10px] bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </div>
                    <span className="font-bold text-xl tracking-tight text-[#0F172A] group-hover:text-[#0369A1] transition-colors duration-200">
                        InfraMind
                    </span>
                </Link>

                <div className="hidden md:flex items-center gap-8 text-sm font-medium text-[#334155]">
                    <Link href="#how-it-works" className="hover:text-[#0369A1] transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1] rounded px-2 py-1">How it works</Link>
                    <Link href="#features" className="hover:text-[#0369A1] transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1] rounded px-2 py-1">Features</Link>
                    <Link href="/admin/login" className="px-4 py-2 rounded-full border border-gray-200 bg-white/50 hover:bg-white hover:border-gray-300 text-[#0F172A] transition-all duration-200 shadow-sm hover:shadow outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1]">
                        Admin Portal
                    </Link>
                </div>
            </div>
        </nav>
    );
}
