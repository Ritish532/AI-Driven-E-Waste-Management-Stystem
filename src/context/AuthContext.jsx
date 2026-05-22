import { createContext, useContext, useState, useEffect } from 'react';
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    GoogleAuthProvider,
    signInWithPopup
} from 'firebase/auth';
import { auth } from '../firebase/config';
import { restGetDoc, restPatchDoc } from '../firebase/firestoreRest';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                // Set user immediately so UI doesn't block
                setCurrentUser(user);
                setLoading(false);

                // Fetch profile data from Firestore via REST (bypasses SDK offline state)
                try {
                    const idToken = await user.getIdToken();
                    const profile = await restGetDoc('users', user.uid, idToken);
                    if (profile) {
                        // Merge profile fields while keeping user methods available via a proxy or manual wrap
                        setCurrentUser({
                            ...user,
                            ...profile,
                            uid: user.uid,
                            email: user.email,
                            displayName: profile.name || user.displayName,
                            getIdToken: (force) => user.getIdToken(force)
                        });
                    }
                } catch (error) {
                    console.warn('Could not fetch user profile:', error.message);
                }
            } else {
                setCurrentUser(null);
                setLoading(false);
            }
        });

        return unsubscribe;
    }, []);

    const signup = async (email, password, additionalData) => {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Create user document via REST
        try {
            const idToken = await user.getIdToken();
            await restPatchDoc('users', user.uid, {
                email: user.email,
                role: additionalData.role || 'user',
                ecoPoints: 0,
                devicesRecycled: 0,
                co2Saved: 0,
                materialsRecovered: 0,
                joinedDate: new Date().toISOString(),
                ...additionalData

            }, idToken);
        } catch (err) {
            console.warn('Could not create user profile in Firestore:', err.message);
        }

        return user;
    };

    const login = (email, password) => {
        return signInWithEmailAndPassword(auth, email, password);
    };

    const loginWithGoogle = async () => {
        try {
            const provider = new GoogleAuthProvider();
            provider.setCustomParameters({ prompt: 'select_account' });
            const result = await signInWithPopup(auth, provider);
            const user = result.user;

            // Check/create user doc via REST
            try {
                const idToken = await user.getIdToken();
                const existing = await restGetDoc('users', user.uid, idToken);
                if (!existing) {
                    await restPatchDoc('users', user.uid, {
                        name: user.displayName || '',
                        email: user.email,
                        role: 'user', // Default Google logins to user role
                        ecoPoints: 0,
                        devicesRecycled: 0,
                        co2Saved: 0,
                        materialsRecovered: 0,
                        joinedDate: new Date().toISOString(),
                        city: 'Unknown',
                    }, idToken);
                }
            } catch (err) {
                console.warn('Could not create Google user profile:', err.message);
            }

            return user;
        } catch (authError) {
            console.error('Google Auth popup failed:', authError);
            throw authError;
        }
    };

    const logout = () => {
        return signOut(auth);
    };

    const updateUserPoints = async (pointsChange) => {
        if (!currentUser) return;
        
        try {
            const idToken = await currentUser.getIdToken();
            const newPoints = (currentUser.ecoPoints || 0) + pointsChange;
            
            await restPatchDoc('users', currentUser.uid, {
                ecoPoints: newPoints
            }, idToken);
            
            // Local update for immediate UI response
            setCurrentUser(prev => ({
                ...prev,
                ecoPoints: newPoints
            }));
            
            return newPoints;
        } catch (err) {
            console.error('Failed to update user points:', err);
            throw err;
        }
    };

    const value = {
        currentUser,
        signup,
        login,
        loginWithGoogle,
        logout,
        updateUserPoints
    };

    return (
        <AuthContext.Provider value={value}>
            {loading ? (
                <div className="h-screen w-screen bg-background flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
            ) : children}
        </AuthContext.Provider>
    );
};
