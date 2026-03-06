'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

interface AuthContextType {
    user: User | null;
    role: 'admin' | 'student' | null;
    loading: boolean;
    refreshRole: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    role: null,
    loading: true,
    refreshRole: async () => { }
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [role, setRole] = useState<'admin' | 'student' | null>(null);
    const [loading, setLoading] = useState(true);

    const refreshRole = async () => {
        if (auth?.currentUser && db) {
            try {
                const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
                if (userDoc.exists()) {
                    setRole(userDoc.data().role as 'admin' | 'student');
                } else {
                    setRole('student');
                }
            } catch (error) {
                console.error("Error refreshing user role:", error);
            }
        }
    };

    useEffect(() => {
        if (!auth) {
            setLoading(false);
            return;
        }

        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            // Only show loading if we are transitioning to a user or if it's the initial load
            if (!currentUser && user) {
                // User logged out
                setUser(null);
                setRole(null);
                setLoading(false);
                return;
            }

            if (currentUser) {
                setUser(currentUser);
                if (db) {
                    try {
                        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
                        if (userDoc.exists()) {
                            setRole(userDoc.data().role as 'admin' | 'student');
                        } else {
                            // Default to student if no doc yet (login/signup will fix)
                            setRole('student');
                        }
                    } catch (error) {
                        console.error("Error fetching user role:", error);
                        setRole('student');
                    }
                } else {
                    setRole('student');
                }
            } else {
                setUser(null);
                setRole(null);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);


    return (
        <AuthContext.Provider value={{ user, role, loading, refreshRole }}>
            {children}
        </AuthContext.Provider>
    );
};

