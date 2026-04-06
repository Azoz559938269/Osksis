import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, Image as ImageIcon, X, Loader2, User, Mic, Music, Trash2, 
  ShieldCheck, Menu, Plus, MessageSquare, Settings, Moon, Sun, LogOut, Save
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { sendMessage, Message } from '../lib/gemini';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  collection, addDoc, query, where, orderBy, onSnapshot, 
  serverTimestamp, doc, updateDoc, getDoc, setDoc, deleteDoc 
} from 'firebase/firestore';
import { signOut } from 'firebase/auth';

const AVATAR_URL = "https://api.dicebear.com/7.x/bottts/svg?seed=Hudaibiyah&backgroundColor=b6e3f4,c0aede,d1d4f9";

interface Session {
  id: string;
  title: string;
  lastUpdatedAt: any;
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [customInstruction, setCustomInstruction] = useState('');
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [selectedAudio, setSelectedAudio] = useState<string[]>([]);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const user = auth.currentUser;

  // Load user settings
  useEffect(() => {
    if (!user) return;
    const userDocRef = doc(db, 'users', user.uid);
    getDoc(userDocRef).then((docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setTheme(data.theme || 'dark');
        setCustomInstruction(data.customInstruction || '');
      } else {
        setDoc(userDocRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          theme: 'dark',
          customInstruction: '',
          createdAt: serverTimestamp()
        });
      }
    });
  }, [user]);

  // Load sessions
  useEffect(() => {
    if (!user) return;
    const sessionsRef = collection(db, 'users', user.uid, 'sessions');
    const q = query(sessionsRef, orderBy('lastUpdatedAt', 'desc'));
    
    return onSnapshot(q, (snapshot) => {
      const sessionList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Session[];
      setSessions(sessionList);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'sessions'));
  }, [user]);

  // Load messages for current session
  useEffect(() => {
    if (!user || !currentSessionId) {
      setMessages([]);
      return;
    }
    const messagesRef = collection(db, 'users', user.uid, 'sessions', currentSessionId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));
    
    return onSnapshot(q, (snapshot) => {
      const msgList = snapshot.docs.map(doc => doc.data()) as Message[];
      setMessages(msgList);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'messages'));
  }, [user, currentSessionId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const createNewSession = async () => {
    if (!user) return;
    const sessionsRef = collection(db, 'users', user.uid, 'sessions');
    const newSession = await addDoc(sessionsRef, {
      userId: user.uid,
      title: 'محادثة جديدة',
      createdAt: serverTimestamp(),
      lastUpdatedAt: serverTimestamp()
    });
    setCurrentSessionId(newSession.id);
    setIsSidebarOpen(false);
  };

  const deleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid, 'sessions', id));
    if (currentSessionId === id) setCurrentSessionId(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'audio') => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === 'image') {
          setSelectedImages(prev => [...prev, reader.result as string]);
        } else {
          setSelectedAudio(prev => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removeMedia = (index: number, type: 'image' | 'audio') => {
    if (type === 'image') {
      setSelectedImages(prev => prev.filter((_, i) => i !== index));
    } else {
      setSelectedAudio(prev => prev.filter((_, i) => i !== index));
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && selectedImages.length === 0 && selectedAudio.length === 0) || isLoading || !user) return;

    let sessionId = currentSessionId;
    if (!sessionId) {
      const sessionsRef = collection(db, 'users', user.uid, 'sessions');
      const newSession = await addDoc(sessionsRef, {
        userId: user.uid,
        title: input.slice(0, 30) || 'محادثة جديدة',
        createdAt: serverTimestamp(),
        lastUpdatedAt: serverTimestamp()
      });
      sessionId = newSession.id;
      setCurrentSessionId(sessionId);
    }

    const userMessage: Message = {
      role: 'user',
      text: input,
      images: [...selectedImages],
      audio: [...selectedAudio]
    };

    const messagesRef = collection(db, 'users', user.uid, 'sessions', sessionId, 'messages');
    await addDoc(messagesRef, {
      ...userMessage,
      sessionId,
      createdAt: serverTimestamp()
    });

    const sessionDocRef = doc(db, 'users', user.uid, 'sessions', sessionId);
    await updateDoc(sessionDocRef, { lastUpdatedAt: serverTimestamp() });

    setInput('');
    setSelectedImages([]);
    setSelectedAudio([]);
    setIsLoading(true);

    const response = await sendMessage(input, messages, userMessage.images, userMessage.audio, customInstruction);
    
    await addDoc(messagesRef, {
      role: 'model',
      text: response,
      sessionId,
      createdAt: serverTimestamp()
    });
    
    setIsLoading(false);
  };

  const saveSettings = async () => {
    if (!user) return;
    const userDocRef = doc(db, 'users', user.uid);
    await updateDoc(userDocRef, {
      theme,
      customInstruction
    });
    setIsSettingsOpen(false);
  };

  return (
    <div className={`flex h-screen font-sans ${theme === 'dark' ? 'bg-[#020617] text-slate-100' : 'bg-slate-50 text-slate-900'}`} dir="rtl">
      {/* Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ x: isSidebarOpen ? 0 : '100%' }}
        className={`fixed lg:static inset-y-0 right-0 w-80 z-50 transition-all duration-300 border-l ${
          theme === 'dark' ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-200'
        } flex flex-col lg:translate-x-0`}
      >
        <div className="p-6 flex flex-col h-full">
          <button 
            onClick={createNewSession}
            className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 mb-8 transition-all active:scale-95"
          >
            <Plus size={20} />
            محادثة جديدة
          </button>

          <div className="flex-1 overflow-y-auto space-y-2 scrollbar-hide">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 px-2">المحادثات السابقة</h3>
            {sessions.map((s) => (
              <div 
                key={s.id}
                onClick={() => {
                  setCurrentSessionId(s.id);
                  setIsSidebarOpen(false);
                }}
                className={`group flex items-center justify-between p-4 rounded-2xl cursor-pointer transition-all ${
                  currentSessionId === s.id 
                    ? (theme === 'dark' ? 'bg-slate-800 border border-slate-700' : 'bg-slate-100 border border-slate-200')
                    : 'hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center gap-3 truncate">
                  <MessageSquare size={18} className={currentSessionId === s.id ? 'text-amber-500' : 'text-slate-500'} />
                  <span className="truncate text-sm font-medium">{s.title}</span>
                </div>
                <button 
                  onClick={(e) => deleteSession(s.id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition-all"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-auto pt-6 border-t border-slate-800 space-y-2">
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="w-full flex items-center gap-3 p-4 rounded-2xl hover:bg-slate-800 transition-all"
            >
              <Settings size={20} className="text-slate-500" />
              <span className="font-medium">الإعدادات</span>
            </button>
            <button 
              onClick={() => signOut(auth)}
              className="w-full flex items-center gap-3 p-4 rounded-2xl hover:bg-red-500/10 text-red-500 transition-all"
            >
              <LogOut size={20} />
              <span className="font-medium">تسجيل الخروج</span>
            </button>
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative min-w-0">
        {/* Header */}
        <header className={`p-5 flex items-center justify-between sticky top-0 z-10 shadow-xl border-b ${
          theme === 'dark' ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <Menu size={24} />
            </button>
            <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-amber-500 shadow-lg shadow-amber-500/20">
              <img src={AVATAR_URL} alt="Hudaibiyah AI" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <div>
              <h1 className="font-black text-2xl tracking-tight bg-gradient-to-l from-amber-400 to-amber-200 bg-clip-text text-transparent">
                Hudaibiyah AI
              </h1>
              <div className="flex items-center gap-1 text-[10px] text-amber-500/60 font-mono">
                <ShieldCheck size={10} />
                <span>PRIVATE ENGINE • SECURE</span>
              </div>
            </div>
          </div>
        </header>

        {/* Chat Area */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth"
        >
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-6">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-24 h-24 bg-amber-500/10 rounded-3xl flex items-center justify-center border border-amber-500/30"
              >
                <ShieldCheck size={48} className="text-amber-500" />
              </motion.div>
              <div className="space-y-2">
                <h2 className="text-3xl font-bold">نظام Hudaibiyah AI الخاص</h2>
                <p className="max-w-md text-slate-400 leading-relaxed">
                  ابدأ محادثة جديدة الآن. جميع بياناتك محفوظة بشكل آمن في حسابك الخاص.
                </p>
              </div>
            </div>
          )}

          <AnimatePresence initial={false}>
            {messages.map((msg, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`flex gap-4 max-w-[85%] ${msg.role === 'user' ? 'flex-row' : 'flex-row-reverse'}`}>
                  <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-700 shrink-0 shadow-lg">
                    <img src={AVATAR_URL} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className={`p-5 rounded-3xl shadow-lg leading-relaxed text-lg prose prose-invert max-w-none ${
                      msg.role === 'user' 
                        ? 'bg-amber-600 text-white rounded-tr-none' 
                        : (theme === 'dark' ? 'bg-[#1e293b] border border-slate-700 text-slate-100 rounded-tl-none' : 'bg-white border border-slate-200 text-slate-900 rounded-tl-none')
                    }`}>
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    </div>
                    
                    <div className="flex flex-wrap gap-3">
                      {msg.images && msg.images.map((img, i) => (
                        <img key={i} src={img} alt="Uploaded" className="w-48 h-48 object-cover rounded-2xl border border-slate-700 shadow-xl" referrerPolicy="no-referrer" />
                      ))}
                      {msg.audio && msg.audio.map((aud, i) => (
                        <div key={i} className="bg-slate-800/50 p-3 rounded-2xl border border-slate-700 flex items-center gap-3 shadow-lg">
                          <Music size={20} className="text-amber-500" />
                          <audio src={aud} controls className="h-8 w-48" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {isLoading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-end">
              <div className="flex gap-4 flex-row-reverse">
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-700 shrink-0 shadow-lg">
                  <img src={AVATAR_URL} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
                <div className="bg-[#1e293b] border border-slate-700 p-5 rounded-3xl rounded-tl-none shadow-lg flex items-center gap-3">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-amber-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-2 h-2 bg-amber-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-2 h-2 bg-amber-500 rounded-full animate-bounce"></span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Input Area */}
        <div className={`p-6 border-t shadow-2xl ${theme === 'dark' ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="max-w-5xl mx-auto space-y-4">
            <AnimatePresence>
              {(selectedImages.length > 0 || selectedAudio.length > 0) && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="flex flex-wrap gap-3 pb-4">
                  {selectedImages.map((img, i) => (
                    <div key={i} className="relative group">
                      <img src={img} alt="Preview" className="w-20 h-20 object-cover rounded-xl border-2 border-amber-500/50 shadow-lg" referrerPolicy="no-referrer" />
                      <button onClick={() => removeMedia(i, 'image')} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1.5 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-20"><X size={14} /></button>
                    </div>
                  ))}
                  {selectedAudio.map((aud, i) => (
                    <div key={i} className="relative group bg-slate-800 p-3 rounded-xl border-2 border-amber-500/50 flex items-center gap-2 shadow-lg">
                      <Music size={18} className="text-amber-500" />
                      <button onClick={() => removeMedia(i, 'audio')} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1.5 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-20"><X size={14} /></button>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="relative flex items-end gap-3">
              <div className="flex-1 relative group">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                  placeholder="أدخل تعليماتك هنا..."
                  className={`w-full border rounded-[2rem] py-4 pr-6 pl-24 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all text-lg ${
                    theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white placeholder:text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                  }`}
                  rows={1}
                />
                <div className="absolute left-4 bottom-4 flex items-center gap-3">
                  <button onClick={() => fileInputRef.current?.click()} className="text-slate-400 hover:text-amber-500 transition-colors p-1"><ImageIcon size={24} /></button>
                  <button onClick={() => audioInputRef.current?.click()} className="text-slate-400 hover:text-amber-500 transition-colors p-1"><Music size={24} /></button>
                </div>
                <input type="file" ref={fileInputRef} onChange={(e) => handleFileUpload(e, 'image')} className="hidden" accept="image/*" multiple />
                <input type="file" ref={audioInputRef} onChange={(e) => handleFileUpload(e, 'audio')} className="hidden" accept="audio/*" multiple />
              </div>
              <button
                onClick={handleSend}
                disabled={(!input.trim() && selectedImages.length === 0 && selectedAudio.length === 0) || isLoading}
                className={`p-4 rounded-full shadow-2xl transition-all flex items-center justify-center ${
                  (!input.trim() && selectedImages.length === 0 && selectedAudio.length === 0) || isLoading
                    ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                    : 'bg-amber-500 text-white hover:bg-amber-600 active:scale-90 shadow-amber-500/40'
                }`}
              >
                <Send size={26} className="rotate-180" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsSettingsOpen(false)} className="absolute inset-0 bg-black/80 backdrop-blur-md" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className={`relative w-full max-w-2xl rounded-[2.5rem] p-8 shadow-2xl border ${
              theme === 'dark' ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-200'
            }`}>
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-black">إعدادات النظام</h2>
                <button onClick={() => setIsSettingsOpen(false)} className="p-2 hover:bg-slate-800 rounded-full transition-colors"><X size={24} /></button>
              </div>

              <div className="space-y-8">
                <div className="space-y-4">
                  <label className="text-sm font-bold text-slate-500 uppercase tracking-widest">تخصيص أسلوب الذكاء الاصطناعي</label>
                  <textarea 
                    value={customInstruction}
                    onChange={(e) => setCustomInstruction(e.target.value)}
                    placeholder="اكتب هنا كيف تريد أن يتعامل معك الذكاء الاصطناعي (مثلاً: كن رسمياً، استخدم لهجة معينة، ركز على الاختصار...)"
                    className={`w-full h-40 p-5 rounded-3xl border focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all resize-none ${
                      theme === 'dark' ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                  <p className="text-xs text-slate-500 leading-relaxed">هذه التعليمات سيتذكرها Hudaibiyah AI في كل محادثة ليتناسب مع أسلوبك الخاص.</p>
                </div>

                <div className="flex items-center justify-between p-6 rounded-3xl bg-slate-900/30 border border-slate-800">
                  <div className="flex items-center gap-4">
                    {theme === 'dark' ? <Moon className="text-amber-500" /> : <Sun className="text-amber-500" />}
                    <div>
                      <p className="font-bold">الوضع الليلي</p>
                      <p className="text-xs text-slate-500">تغيير مظهر التطبيق بالكامل</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    className={`w-14 h-8 rounded-full relative transition-all ${theme === 'dark' ? 'bg-amber-500' : 'bg-slate-300'}`}
                  >
                    <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${theme === 'dark' ? 'left-1' : 'left-7'}`} />
                  </button>
                </div>

                <button 
                  onClick={saveSettings}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-5 rounded-3xl shadow-xl shadow-amber-500/20 flex items-center justify-center gap-3 transition-all active:scale-95"
                >
                  <Save size={20} />
                  حفظ الإعدادات
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

