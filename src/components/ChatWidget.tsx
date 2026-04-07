import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Send, X, Loader2, ShieldCheck, User, Bot } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { sendMessage, Message } from '../lib/gemini';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { supabase } from '../lib/supabase';

interface ChatWidgetProps {
  user: {
    uid: string;
    displayName: string;
    role: string;
    email: string;
  };
}

export default function ChatWidget({ user }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    // Fetch relevant context based on role
    let context = `Current User Role: ${user.role}\nUser Name: ${user.displayName}\nUser Email: ${user.email}\n\n`;
    
    if (user.role === 'student') {
      const gradesRef = collection(db, 'grades');
      const q = query(gradesRef, where('studentId', '==', user.uid), orderBy('createdAt', 'desc'), limit(10));
      const snapGrades = await getDocs(q);
      const studentGrades = snapGrades.docs.map(d => d.data());
      context += `Student Grades Context: ${JSON.stringify(studentGrades)}\n`;
    } else if (user.role === 'teacher') {
      const gradesRef = collection(db, 'grades');
      const q = query(gradesRef, where('teacherId', '==', user.uid), orderBy('createdAt', 'desc'), limit(20));
      const snapGrades = await getDocs(q);
      const teacherGrades = snapGrades.docs.map(d => d.data());
      context += `Teacher's Recent Grade Entries: ${JSON.stringify(teacherGrades)}\n`;
    } else if (user.role === 'super_admin') {
      const usersRef = collection(db, 'users');
      const qUsers = query(usersRef, limit(20));
      const snapUsers = await getDocs(qUsers);
      const usersSummary = snapUsers.docs.map(d => ({ name: d.data().displayName, role: d.data().role, email: d.data().email }));
      context += `System Users Summary: ${JSON.stringify(usersSummary)}\n`;
    }

    const result = await sendMessage(input, messages, [], [], context, user.role);
    
    if (result.functionCalls) {
      for (const call of result.functionCalls) {
        try {
          if (call.name === 'update_user_role') {
            const { userId, newRole } = call.args;
            await supabase.from('users').update({ role: newRole }).eq('id', userId);
          } else if (call.name === 'add_grade') {
            const { studentId, category, score, maxScore, period } = call.args;
            await supabase.from('grades').insert({
              student_id: studentId,
              teacher_id: user.uid,
              category,
              score,
              max_score: maxScore,
              period
            });
          } else if (call.name === 'add_class') {
            const { className } = call.args;
            await supabase.from('classes').insert({ name: className });
          } else if (call.name === 'add_attendance') {
            const { studentId, status, date } = call.args;
            await supabase.from('attendance').insert({
              student_id: studentId,
              teacher_id: user.uid,
              status,
              date: date || new Date().toISOString().split('T')[0]
            });
          } else if (call.name === 'update_button_config') {
            const { buttonId, role, isVisible, label } = call.args;
            await supabase.from('buttons_config').upsert({
              button_id: buttonId,
              role,
              is_visible: isVisible,
              label
            }, { onConflict: 'button_id,role' });
          }
        } catch (err) {
          console.error('AI Function Execution Error:', err);
        }
      }
    }

    setMessages(prev => [...prev, { role: 'model', text: result.text }]);
    setIsLoading(false);
  };

  return (
    <div className="fixed bottom-8 right-8 z-[1000] font-sans" dir="rtl">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="absolute bottom-20 right-0 w-[400px] h-[600px] bg-[#0f172a] border border-slate-800 rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center border border-amber-500/30">
                  <ShieldCheck size={24} className="text-amber-500" />
                </div>
                <div>
                  <h3 className="font-black text-white text-sm">مساعد حديبية الذكي</h3>
                  <p className="text-[10px] text-amber-500/60 font-mono">SECURE ENGINE • {user.role.toUpperCase()}</p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
                <X size={20} className="text-slate-500" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
              {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
                  <Bot size={48} className="text-slate-600" />
                  <p className="text-sm text-slate-500">كيف يمكنني مساعدتك اليوم؟</p>
                </div>
              )}
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}>
                  <div className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-amber-500 text-white rounded-tr-none' 
                      : 'bg-slate-800 text-slate-100 rounded-tl-none border border-slate-700'
                  }`}>
                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-end">
                  <div className="bg-slate-800 border border-slate-700 p-4 rounded-2xl rounded-tl-none flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin text-amber-500" />
                    <span className="text-xs text-slate-400">جاري التفكير...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-6 bg-slate-900 border-t border-slate-800">
              <div className="relative flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="اسأل عن أي شيء..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-2xl py-3 pr-4 pl-12 focus:outline-none focus:ring-2 focus:ring-amber-500 text-white text-sm"
                />
                <button 
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="absolute left-2 p-2 bg-amber-500 text-white rounded-xl hover:bg-amber-600 transition-all disabled:opacity-50"
                >
                  <Send size={18} className="rotate-180" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-16 h-16 bg-amber-500 rounded-3xl shadow-2xl shadow-amber-500/40 flex items-center justify-center text-white relative group"
      >
        <MessageSquare size={32} />
        <div className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 border-2 border-[#020617] rounded-full animate-bounce"></div>
        <div className="absolute right-20 bg-amber-500 text-white px-4 py-2 rounded-xl text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
          تحدث مع حديبية AI
        </div>
      </motion.button>
    </div>
  );
}
