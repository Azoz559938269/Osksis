import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mail, Lock, User, LogIn, UserPlus, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType, googleProvider } from '../lib/firebase';
import { supabase } from '../lib/supabase';
import { 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendEmailVerification,
  updateProfile
} from 'firebase/auth';
import { doc, getDoc, setDoc, runTransaction, serverTimestamp } from 'firebase/firestore';

const SUPER_ADMIN_EMAIL = 'lucfer9834@gmail.com';

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await syncUserProfile(result.user, result.user.displayName || '');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const syncUserProfile = async (user: any, displayName: string) => {
    // 1. Sync with Firestore (Legacy/Redundancy)
    const userDocRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userDocRef);
    let serialNumber = 0;

    if (!userDoc.exists()) {
      try {
        await runTransaction(db, async (transaction) => {
          const counterRef = doc(db, 'counters', 'users');
          const counterDoc = await transaction.get(counterRef);
          
          let newCount = 1;
          if (counterDoc.exists()) {
            newCount = counterDoc.data().count + 1;
          }
          
          transaction.set(counterRef, { count: newCount }, { merge: true });
          serialNumber = newCount;
          
          const role = user.email === SUPER_ADMIN_EMAIL ? 'super_admin' : 'visitor';
          
          transaction.set(userDocRef, {
            uid: user.uid,
            email: user.email,
            displayName: displayName || user.displayName,
            role: role,
            serialNumber: newCount,
            createdAt: serverTimestamp()
          });
        });
      } catch (err) {
        console.error('Firestore sync error:', err);
      }
    } else {
      serialNumber = userDoc.data().serialNumber;
    }

    // 2. Sync with Supabase (New Source of Truth)
    try {
      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('id', user.uid)
        .single();

      if (!existingUser) {
        const role = user.email === SUPER_ADMIN_EMAIL ? 'super_admin' : 'visitor';
        const { error: sbError } = await supabase
          .from('users')
          .insert({
            id: user.uid,
            email: user.email,
            display_name: displayName || user.displayName,
            role: role,
            serial_number: serialNumber || undefined
          });
        
        if (sbError) throw sbError;
      }
    } catch (err) {
      console.error('Supabase sync error:', err);
      // We don't block the UI here, but in production we might want to retry
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setMessage('');

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
        await syncUserProfile(userCredential.user, name);
        await sendEmailVerification(userCredential.user);
        setMessage('تم إنشاء الحساب بنجاح. يرجى التحقق من بريدك الإلكتروني.');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-4 font-sans" dir="rtl">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-[#0f172a] border border-slate-800 rounded-[2.5rem] p-8 shadow-2xl"
      >
        <div className="text-center space-y-4 mb-8">
          <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/30 mx-auto">
            <ShieldCheck size={32} className="text-amber-500" />
          </div>
          <h1 className="text-3xl font-black text-white">نظام مدرسة حديبية</h1>
          <p className="text-slate-400">إدارة مدرسية ذكية وآمنة</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl mb-6 flex items-center gap-3 text-sm">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="bg-green-500/10 border border-green-500/30 text-green-400 p-4 rounded-xl mb-6 flex items-center gap-3 text-sm">
            <ShieldCheck size={18} />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleEmailAuth} className="space-y-4">
          {!isLogin && (
            <div className="relative group">
              <User className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-amber-500 transition-colors" size={20} />
              <input
                type="text"
                placeholder="الاسم الكامل"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl py-4 pr-12 pl-4 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all text-white"
              />
            </div>
          )}

          <div className="relative group">
            <Mail className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-amber-500 transition-colors" size={20} />
            <input
              type="email"
              placeholder="البريد الإلكتروني"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl py-4 pr-12 pl-4 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all text-white"
            />
          </div>

          <div className="relative group">
            <Lock className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-amber-500 transition-colors" size={20} />
            <input
              type="password"
              placeholder="كلمة المرور"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl py-4 pr-12 pl-4 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all text-white"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-amber-500/20 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            {isLoading ? <Loader2 className="animate-spin" size={20} /> : (isLogin ? <LogIn size={20} /> : <UserPlus size={20} />)}
            {isLogin ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}
          </button>
        </form>

        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-800"></div>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-[#0f172a] px-4 text-slate-500">أو عبر</span>
          </div>
        </div>

        <button
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          className="w-full bg-white text-slate-900 font-bold py-4 rounded-2xl shadow-lg transition-all active:scale-95 flex items-center justify-center gap-3"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-6 h-6" />
          تسجيل الدخول عبر Google
        </button>

        <p className="mt-8 text-center text-slate-400">
          {isLogin ? 'ليس لديك حساب؟' : 'لديك حساب بالفعل؟'}
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="mr-2 text-amber-500 font-bold hover:underline"
          >
            {isLogin ? 'أنشئ حساباً الآن' : 'سجل دخولك'}
          </button>
        </p>
      </motion.div>
    </div>
  );
}
