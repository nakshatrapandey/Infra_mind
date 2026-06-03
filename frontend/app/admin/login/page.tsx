'use client';

import React, { useState, useEffect } from 'react';
import { Mail, Lock, Loader2, ArrowRight, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { auth, db, googleProvider } from '@/lib/firebase';
import { signInWithEmailAndPassword, signOut, signInWithPopup } from 'firebase/auth';
import { doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '@/context/AuthContext';
import { isAdminEmail } from '@/lib/auth-roles';

const glassCard = "bg-white/70 dark:bg-white/5 backdrop-blur-xl border border-white/60 dark:border-white/10 rounded-2xl shadow-[0_4px_20px_rgb(0,0,0,0.05)] dark:shadow-[0_4px_20px_rgb(0,0,0,0.25)]";

export default function AdminLoginPage() {
    const { user: currentUser, role: currentRole, loading: authLoading, refreshRole } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();

    // Auto-redirection if already logged in as admin
    useEffect(() => {
        if (!authLoading && currentUser) {
            if (currentRole === 'admin') {
                router.push('/admin/dashboard');
            } else if (currentRole === 'student') {
                // If a student tries to access admin login, redirect them home or show error
                // For now, let's just let them be, but if they log in here, we'll check role.
            }
        }
    }, [currentUser, currentRole, authLoading, router]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg('');
        setIsSubmitting(true);
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            if (userCredential.user) {
                const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));
                const role = userDoc.exists() ? userDoc.data().role : null;

                if (role !== 'admin' && !isAdminEmail(userCredential.user.email)) {
                    await signOut(auth);
                    setErrorMsg('Access Denied. This account does not have Administrator privileges.');
                    setIsSubmitting(false);
                    return;
                }

                await refreshRole();
                router.push('/admin/dashboard');
            }
        } catch (error: any) {
            console.error("Admin Login Error:", error);
            setErrorMsg('Invalid administrator credentials.');
            setIsSubmitting(false);
        }
    };

    const handleGoogleLogin = async () => {
        if (isSubmitting) return;
        setErrorMsg('');
        setIsSubmitting(true);
        try {
            const result = await signInWithPopup(auth, googleProvider);
            const user = result.user;

            if (user) {
                let isAdmin = isAdminEmail(user.email);

                if (!isAdmin && db) {
                    try {
                        const userDocRef = doc(db, 'users', user.uid);
                        const userDoc = await getDoc(userDocRef);
                        if (userDoc.exists() && userDoc.data().role === 'admin') {
                            isAdmin = true;
                        }
                    } catch (firestoreErr) {
                        console.warn("Firestore check failed, falling back to email check:", firestoreErr);
                    }
                }

                if (!isAdmin) {
                    await signOut(auth);
                    setErrorMsg('Access Denied. This Google account is not registered as an Administrator.');
                    setIsSubmitting(false);
                    return;
                }

                await refreshRole();
                router.push('/admin/dashboard');
            }
        } catch (error: any) {
            console.error("Admin Google Login Error:", error);
            if (error.code === 'auth/popup-closed-by-user') {
                setErrorMsg('Sign-in cancelled.');
            } else {
                setErrorMsg('Google Sign-In failed: ' + error.message);
            }
            setIsSubmitting(false);
        }
    };

    return (
        <main className="flex min-h-screen flex-col items-center justify-center p-4 pt-24 sm:p-6 sm:pt-28 w-full overflow-x-hidden relative bg-[#F8FAFC] dark:bg-[#0A0F1E]">
            <div className="absolute inset-0 pointer-events-none -z-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-100/40 dark:from-blue-900/20 via-transparent to-transparent" />

            <div className="w-full max-w-md mx-auto relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-gray-800/20 to-gray-900/20 dark:from-white/10 dark:to-white/20 rounded-3xl blur-xl opacity-60 group-hover:opacity-100 transition duration-700"></div>

                <div className={`relative ${glassCard} p-6 sm:p-8 border-gray-200 dark:border-white/10`}>
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gray-900 dark:bg-white/10 text-white mb-4">
                            <ShieldCheck className="w-6 h-6" />
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white mb-2">Admin Portal</h1>
                        <p className="text-sm text-[#334155] dark:text-[#94A3B8]">
                            Secure access for infrastructure administrators
                        </p>
                    </div>

                    {errorMsg && (
                        <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-sm text-red-600 dark:text-red-400 font-medium">
                            {errorMsg}
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-[#334155] dark:text-[#94A3B8] mb-1.5 ml-1">Email Address</label>
                            <div className="relative bg-white/80 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 focus-within:ring-2 focus-within:ring-gray-900/10 transition-all">
                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                    <Mail className="h-4 w-4 text-gray-400" />
                                </div>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full pl-10 py-3.5 focus:outline-none border-0 text-sm text-[#0F172A] dark:text-white bg-transparent"
                                    placeholder="admin@msrit.edu"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[#334155] dark:text-[#94A3B8] mb-1.5 ml-1">Password</label>
                            <div className="relative bg-white/80 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 focus-within:ring-2 focus-within:ring-gray-900/10 transition-all">
                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                    <Lock className="h-4 w-4 text-gray-400" />
                                </div>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-10 py-3.5 focus:outline-none border-0 text-sm text-[#0F172A] dark:text-white bg-transparent"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full mt-2 bg-gray-900 dark:bg-white/10 hover:bg-black dark:hover:bg-white/20 text-white font-semibold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 cursor-pointer"
                        >
                            {isSubmitting ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> Verifying...</>
                            ) : (
                                <>Sign In to Dashboard <ArrowRight className="w-4 h-4" /></>
                            )}
                        </button>

                        <div className="relative my-6">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-200 dark:border-white/10"></div>
                            </div>
                            <div className="relative flex justify-center text-xs uppercase">
                                <span className="bg-[#F8FAFC] dark:bg-[#0A0F1E] px-2 text-[#94A3B8]">Or secure sign in with</span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleGoogleLogin}
                            disabled={isSubmitting}
                            className="w-full flex items-center justify-center gap-3 px-6 py-3 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm font-semibold text-[#0F172A] dark:text-white hover:bg-gray-50 dark:hover:bg-white/10 transition-all cursor-pointer disabled:opacity-50"
                        >
                            <svg className="w-5 h-5" viewBox="0 0 24 24">
                                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                            </svg>
                            Google Administrator Login
                        </button>
                    </form>
                </div>

                <div className="mt-8 text-center">
                    <Link href="/login" className="text-sm font-medium text-[#334155] dark:text-[#94A3B8] hover:text-[#0369A1] transition-colors">
                        ← Back to Student Login
                    </Link>
                </div>
            </div>
        </main>
    );
}
