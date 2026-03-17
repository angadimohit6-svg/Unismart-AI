import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { UserProfile } from '../types';
import { LogIn, LogOut, User as UserIcon, Shield, Stethoscope, GraduationCap, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Auth({ onUserChange }: { onUserChange: (user: UserProfile | null) => void }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showRoleSelection, setShowRoleSelection] = useState(false);
  const [tempUser, setTempUser] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data() as UserProfile;
          setUser(userData);
          onUserChange(userData);
        } else {
          setTempUser(firebaseUser);
          setShowRoleSelection(true);
        }
      } else {
        setUser(null);
        onUserChange(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleRoleSelect = async (role: 'student' | 'admin' | 'medical') => {
    if (!tempUser) return;
    
    const newUser: UserProfile = {
      uid: tempUser.uid,
      email: tempUser.email || '',
      displayName: tempUser.displayName || 'User',
      role: role,
      createdAt: serverTimestamp(),
    };
    
    await setDoc(doc(db, 'users', tempUser.uid), newUser);
    setUser(newUser);
    onUserChange(newUser);
    setShowRoleSelection(false);
    setTempUser(null);
  };

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  if (loading) return <div className="animate-pulse h-10 w-24 bg-[#141414]/5 rounded-xl" />;

  return (
    <>
      {!user ? (
        <button
          onClick={handleLogin}
          className="flex items-center gap-2 bg-[#141414] text-white px-4 py-2 rounded-xl font-bold hover:bg-[#141414]/90 transition-all"
        >
          <LogIn size={18} />
          Login
        </button>
      ) : (
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-sm font-bold">{user.displayName}</span>
            <span className="text-[10px] uppercase tracking-wider text-[#141414]/50 font-bold">{user.role}</span>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 bg-[#141414]/5 text-[#141414]/60 rounded-xl hover:bg-red-50 hover:text-red-600 transition-all"
            title="Logout"
          >
            <LogOut size={18} />
          </button>
        </div>
      )}

      <AnimatePresence>
        {showRoleSelection && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#141414]/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl space-y-6"
            >
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-black">Welcome to UniSmart</h2>
                <p className="text-[#141414]/50 font-medium">Please select your role to continue</p>
              </div>

              <div className="grid gap-4">
                <button
                  onClick={() => handleRoleSelect('student')}
                  className="flex items-center gap-4 p-4 bg-[#F5F5F0] rounded-2xl border-2 border-transparent hover:border-emerald-500 hover:bg-emerald-50 transition-all group"
                >
                  <div className="w-12 h-12 bg-emerald-500 text-white rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <GraduationCap size={24} />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-lg">Student</p>
                    <p className="text-xs text-[#141414]/40 font-medium">Access attendance, complaints, and events</p>
                  </div>
                </button>

                <button
                  onClick={() => handleRoleSelect('admin')}
                  className="flex items-center gap-4 p-4 bg-[#F5F5F0] rounded-2xl border-2 border-transparent hover:border-blue-500 hover:bg-blue-50 transition-all group"
                >
                  <div className="w-12 h-12 bg-blue-500 text-white rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Shield size={24} />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-lg">Administration</p>
                    <p className="text-xs text-[#141414]/40 font-medium">Manage portal, transport, and maintenance</p>
                  </div>
                </button>

                <button
                  onClick={() => handleRoleSelect('medical')}
                  className="flex items-center gap-4 p-4 bg-[#F5F5F0] rounded-2xl border-2 border-transparent hover:border-red-500 hover:bg-red-50 transition-all group"
                >
                  <div className="w-12 h-12 bg-red-500 text-white rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Stethoscope size={24} />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-lg">Medical Team</p>
                    <p className="text-xs text-[#141414]/40 font-medium">Monitor SOS alerts and emergency requests</p>
                  </div>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
