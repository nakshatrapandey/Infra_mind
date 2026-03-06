'use client';

import React, { useState, useEffect } from 'react';
import { Mail, Lock, Loader2, ArrowRight, UserCircle, ShieldCheck, Building2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { auth, db, googleProvider } from '@/lib/firebase';
import { createUserWithEmailAndPassword, updateProfile, signInWithPopup } from 'firebase/auth';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { useAuth } from '@/context/AuthContext';


const glassCard = "bg-white/70 dark:bg-white/5 backdrop-blur-xl border border-white/60 dark:border-white/10 rounded-2xl shadow-[0_4px_20px_rgb(0,0,0,0.05)] dark:shadow-[0_4px_20px_rgb(0,0,0,0.25)]";

export default function SignupPage() {
    const { user: currentUser, role: currentRole, loading: authLoading, refreshRole } = useAuth();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();

    // Auto-redirection if already logged in
    useEffect(() => {
        if (!authLoading && currentUser) {
            if (currentRole === 'admin') {
                router.push('/admin/dashboard');
            } else {
                router.push('/');
            }
        }
    }, [currentUser, currentRole, authLoading, router]);

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg('');
        setIsSubmitting(true);
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            if (userCredential.user) {
                await updateProfile(userCredential.user, { displayName: name });

                // Save as student by default
                await setDoc(doc(db, 'users', userCredential.user.uid), {
                    uid: userCredential.user.uid,
                    email: userCredential.user.email,
                    displayName: name,
                    role: 'student',
                    createdAt: serverTimestamp()
                });

                await refreshRole();
            }
        } catch (error: any) {
            console.error("Signup Error:", error);
            let msg = error.message || 'An error occurred during signup.';
            if (msg.includes('email-already-in-use')) msg = 'This email is already registered.';
            if (msg.includes('weak-password')) msg = 'Password should be at least 6 characters.';
            setErrorMsg(msg);
            setIsSubmitting(false);
        }
    };

    const handleGoogleSignup = async () => {
        if (isSubmitting) return;
        setErrorMsg('');
        setIsSubmitting(true);
        try {
            const result = await signInWithPopup(auth, googleProvider);
            const user = result.user;

            if (user) {
                const userDocRef = doc(db, 'users', user.uid);
                const userDoc = await getDoc(userDocRef);

                if (!userDoc.exists()) {
                    await setDoc(userDocRef, {
                        uid: user.uid,
                        email: user.email,
                        displayName: user.displayName,
                        photoURL: user.photoURL,
                        role: 'student',
                        createdAt: serverTimestamp()
                    });
                }

                await refreshRole();
            }
        } catch (error: any) {
            console.error("Google Signup Error:", error);
            if (error.code === 'auth/popup-closed-by-user') {
                setErrorMsg('Sign-in cancelled.');
            } else {
                setErrorMsg('Google Sign-In failed.');
            }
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
                    <div className="text-center mb-8">
                        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white mb-2">Create Account</h1>
                        <p className="text-sm text-[#334155] dark:text-[#94A3B8]">
                            Join InfraMind to report and track issues
                        </p>
                    </div>

                    {errorMsg && (
                        <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-sm text-red-600 dark:text-red-400 text-center font-medium">
                            {errorMsg}
                        </div>
                    )}

                    <form onSubmit={handleSignup} className="space-y-4 sm:space-y-5">
                        {/* Name Input */}
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-[#334155] dark:text-[#94A3B8] mb-1.5 ml-1">Full Name</label>
                            <div className="relative bg-white/80 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden focus-within:ring-2 focus-within:ring-[#0369A1]/20 transition-all">
                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                    <UserCircle className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                                </div>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full pl-10 py-3.5 focus:outline-none border-0 text-sm text-[#0F172A] dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600 bg-transparent"
                                    placeholder="John Doe"
                                    required
                                />
                            </div>
                        </div>

                        {/* Email Input */}
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-[#334155] dark:text-[#94A3B8] mb-1.5 ml-1">Email Address</label>
                            <div className="relative bg-white/80 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden focus-within:ring-2 focus-within:ring-[#0369A1]/20 transition-all">
                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                    <Mail className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                                </div>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full pl-10 py-3.5 focus:outline-none border-0 text-sm text-[#0F172A] dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600 bg-transparent"
                                    placeholder="you@university.edu"
                                    required
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-[#334155] dark:text-[#94A3B8] mb-1.5 ml-1 mr-1">Create Password</label>
                            <div className="relative bg-white/80 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden focus-within:ring-2 focus-within:ring-[#0369A1]/20 transition-all">
                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                    <Lock className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                                </div>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-10 py-3.5 focus:outline-none border-0 text-sm text-[#0F172A] dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600 bg-transparent"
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
                            className="w-full mt-2 relative group/btn overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3.5 px-6 rounded-xl transition-all flex items-center justify-center gap-2 text-sm cursor-pointer bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] shadow-[0_4px_12px_rgba(3,105,161,0.25)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)]"
                        >
                            <div className="absolute inset-0 -translate-x-full group-hover/btn:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
                            {isSubmitting ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> Creating account...</>
                            ) : (
                                <>Sign Up as Student <ArrowRight className="w-4 h-4 ml-1" /></>
                            )}
                        </button>

                        {/* Divider */}
                        <div className="relative my-6">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-200 dark:border-white/10"></div>
                            </div>
                            <div className="relative flex justify-center text-xs uppercase">
                                <span className="bg-[#F8FAFC] dark:bg-[#0A0F1E] px-2 text-[#94A3B8]">Or continue with</span>
                            </div>
                        </div>

                        {/* Google Login Button */}
                        <button
                            type="button"
                            onClick={handleGoogleSignup}
                            disabled={isSubmitting}
                            className="w-full flex items-center justify-center gap-3 px-6 py-3 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm font-semibold text-[#0F172A] dark:text-white hover:bg-gray-50 dark:hover:bg-white/10 transition-all cursor-pointer disabled:opacity-50"
                        >
                            <svg className="w-5 h-5" viewBox="0 0 24 24">
                                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                            </svg>
                            Sign up with Google
                        </button>


                        <div className="mt-6 text-center text-xs sm:text-sm text-[#334155] dark:text-[#94A3B8]">
                            Already have an account?{' '}
                            <Link href="/login" className="text-[#0369A1] dark:text-[#38bdf8] hover:underline font-semibold ml-1 transition-colors">
                                Log in here
                            </Link>
                        </div>
                    </form>
                </div>

                <div className="mt-8 text-center flex flex-col items-center gap-2">
                    <p className="text-xs text-[#64748B] dark:text-[#475569]">Are you an administrator?</p>
                    <Link href="/admin/login" className="text-sm font-semibold text-[#334155] dark:text-[#94A3B8] hover:text-gray-900 dark:hover:text-white transition-colors flex items-center gap-1.5 transition-all">
                        <ShieldCheck className="w-4 h-4" /> Go to Admin Portal
                    </Link>
                </div>
            </div>
        </main>
    );
}

