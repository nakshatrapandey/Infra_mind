'use client';

import React, { useState } from 'react';
import { Mail, Lock, Loader2, ArrowRight, UserCircle, ShieldCheck, Building2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/lib/firebase';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

const glassCard = "bg-white/70 dark:bg-white/5 backdrop-blur-xl border border-white/60 dark:border-white/10 rounded-2xl shadow-[0_4px_20px_rgb(0,0,0,0.05)] dark:shadow-[0_4px_20px_rgb(0,0,0,0.25)]";

export default function SignupPage() {
    const [signupType, setSignupType] = useState<'student' | 'admin'>('student');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg('');
        setIsSubmitting(true);
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            if (userCredential.user) {
                await updateProfile(userCredential.user, { displayName: name });

                // Save the role to Firestore securely
                await setDoc(doc(db, 'users', userCredential.user.uid), {
                    uid: userCredential.user.uid,
                    email: userCredential.user.email,
                    displayName: name,
                    role: signupType === 'admin' ? 'admin' : 'student',
                    createdAt: serverTimestamp()
                });

                if (signupType === 'admin') {
                    router.push('/admin/dashboard');
                } else {
                    router.push('/');
                }
            }
        } catch (error: any) {
            // Simplify common error messages from Firebase
            let msg = error.message || 'An error occurred during signup.';
            if (msg.includes('email-already-in-use')) msg = 'This email is already registered. Please log in.';
            if (msg.includes('weak-password')) msg = 'Password should be at least 6 characters.';
            setErrorMsg(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="flex min-h-screen flex-col items-center justify-center p-4 pt-24 sm:p-6 sm:pt-28 w-full overflow-x-hidden relative">
            <div className="absolute inset-0 pointer-events-none -z-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-100/40 dark:from-blue-900/20 via-transparent to-transparent" />
            <div className="absolute inset-0 pointer-events-none -z-10 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-indigo-100/40 dark:from-indigo-900/20 via-transparent to-transparent" />

            <div className="w-full max-w-md mx-auto relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-[#0369A1]/20 to-[#0ea5e9]/20 rounded-3xl blur-xl opacity-60 group-hover:opacity-100 transition duration-700"></div>

                <div className={`relative ${glassCard} p-6 sm:p-8`}>
                    <div className="text-center mb-6 sm:mb-8">
                        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white mb-2">Create Account</h1>
                        <p className="text-sm text-[#334155] dark:text-[#94A3B8]">
                            Join InfraMind to report and track issues
                        </p>
                    </div>

                    {/* Role Tabs */}
                    <div className="flex p-1 mb-6 bg-gray-100 dark:bg-black/20 rounded-xl space-x-1">
                        <button
                            type="button"
                            onClick={() => { setSignupType('student'); setErrorMsg(''); }}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-lg transition-all cursor-pointer ${signupType === 'student' ? 'bg-white dark:bg-white/10 text-[#0F172A] dark:text-white shadow-sm' : 'text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#CBD5E1]'}`}
                        >
                            <UserCircle className="w-4 h-4" /> Student
                        </button>
                        <button
                            type="button"
                            onClick={() => { setSignupType('admin'); setErrorMsg(''); }}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-lg transition-all cursor-pointer ${signupType === 'admin' ? 'bg-white dark:bg-white/10 text-[#0F172A] dark:text-white shadow-sm' : 'text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#CBD5E1]'}`}
                        >
                            <Building2 className="w-4 h-4" /> Register Workspace
                        </button>
                    </div>

                    {errorMsg && (
                        <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-sm text-red-600 dark:text-red-400 text-center">
                            {errorMsg}
                        </div>
                    )}

                    <form onSubmit={handleSignup} className="space-y-4 sm:space-y-5">
                        {/* Name Input */}
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-[#334155] dark:text-[#94A3B8] mb-1.5 ml-1">Full Name</label>
                            <div className="relative bg-white/80 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden focus-within:ring-2 focus-within:ring-[#0369A1]/20 focus-within:border-[#0369A1]/40 dark:focus-within:border-[#38bdf8]/40 transition-all">
                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                    <UserCircle className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                                </div>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full pl-10 py-3 pr-3 sm:py-3.5 sm:pr-3.5 focus:outline-none border-0 text-sm text-[#0F172A] dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600 bg-transparent"
                                    placeholder="John Doe"
                                    required
                                />
                            </div>
                        </div>

                        {/* Email Input */}
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-[#334155] dark:text-[#94A3B8] mb-1.5 ml-1">University Email</label>
                            <div className="relative bg-white/80 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden focus-within:ring-2 focus-within:ring-[#0369A1]/20 focus-within:border-[#0369A1]/40 dark:focus-within:border-[#38bdf8]/40 transition-all">
                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                    <Mail className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                                </div>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full pl-10 py-3 pr-3 sm:py-3.5 sm:pr-3.5 focus:outline-none border-0 text-sm text-[#0F172A] dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600 bg-transparent"
                                    placeholder="you@university.edu"
                                    required
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-[#334155] dark:text-[#94A3B8] mb-1.5 ml-1 mr-1">Create Password</label>
                            <div className="relative bg-white/80 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden focus-within:ring-2 focus-within:ring-[#0369A1]/20 focus-within:border-[#0369A1]/40 dark:focus-within:border-[#38bdf8]/40 transition-all">
                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                    <Lock className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                                </div>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-10 py-3 pr-3 sm:py-3.5 sm:pr-3.5 focus:outline-none border-0 text-sm text-[#0F172A] dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600 bg-transparent"
                                    placeholder="••••••••"
                                    required
                                    minLength={6}
                                />
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={!name || !email || !password || isSubmitting}
                            className={`w-full mt-2 relative group/btn overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3.5 px-6 rounded-xl transition-all flex items-center justify-center gap-2 text-sm cursor-pointer ${signupType === 'admin'
                                    ? 'bg-gradient-to-r from-gray-800 to-gray-900 dark:from-white/10 dark:to-white/20 shadow-[0_4px_12px_rgba(0,0,0,0.25)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.4)]'
                                    : 'bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] shadow-[0_4px_12px_rgba(3,105,161,0.25)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)]'
                                }`}
                        >
                            <div className="absolute inset-0 -translate-x-full group-hover/btn:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
                            {isSubmitting ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> {signupType === 'admin' ? 'Creating Workspace...' : 'Creating account...'}</>
                            ) : (
                                <>{signupType === 'admin' ? 'Create Administrator Account' : 'Sign Up as Student'} <ArrowRight className="w-4 h-4 ml-1" /></>
                            )}
                        </button>

                        <div className="mt-6 text-center text-xs sm:text-sm text-[#334155] dark:text-[#94A3B8]">
                            Already have an account?{' '}
                            <Link href="/login" className="text-[#0369A1] dark:text-[#38bdf8] hover:underline font-semibold ml-1 transition-colors">
                                Log in here
                            </Link>
                        </div>
                    </form>
                </div>
            </div>
        </main>
    );
}
