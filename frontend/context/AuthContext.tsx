'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { isAdminEmail } from '@/lib/auth-roles';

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
                if (userDoc.exists() && userDoc.data().role) {
                    setRole(userDoc.data().role as 'admin' | 'student');
                } else if (isAdminEmail(auth.currentUser.email)) {
                    setRole('admin');
                } else {
                    setRole('student');
                }
            } catch (error) {
                console.error("Error refreshing user role:", error);
                if (isAdminEmail(auth.currentUser.email)) {
                    setRole('admin');
                }
            }
        }
    };

    useEffect(() => {
        if (!auth) {
            setLoading(false);
            return;
        }

        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                // User logged out or no user
                setUser(null);
                setRole(null);
                setLoading(false);
                return;
            }

            // New user detected — set loading to true while we resolve their role
            setLoading(true);
            setUser(currentUser);

            // Resolve role
            let resolvedRole: 'admin' | 'student' = isAdminEmail(currentUser.email) ? 'admin' : 'student';

            if (db) {
                try {
                    const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
                    if (userDoc.exists() && userDoc.data().role) {
                        resolvedRole = userDoc.data().role as 'admin' | 'student';
                    }
                } catch (error) {
                    console.error("Error fetching user role:", error);
                    // Keep the email-based role as fallback
                }
            }

            setRole(resolvedRole);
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

