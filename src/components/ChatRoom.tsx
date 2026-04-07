import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, Image as ImageIcon, Mic, Video, Paperclip, 
  MoreVertical, User, Loader2, Play, Pause, X 
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Message {
  id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  type: 'text' | 'image' | 'audio' | 'video';
  created_at: string;
}

interface ChatRoomProps {
  chatType: 'teacher' | 'student';
  userId: string;
  userName: string;
}

export default function ChatRoom({ chatType, userId, userName }: ChatRoomProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchMessages();
    
    const channel = supabase
      .channel(`public:messages:${chatType}`)
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'messages',
        filter: `chat_type=eq.${chatType}`
      }, (payload) => {
        setMessages(prev => [...prev, payload.new as Message]);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [chatType]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchMessages = async () => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('chat_type', chatType)
      .order('created_at', { ascending: true })
      .limit(100);
    
    if (error) console.error('Error fetching messages:', error);
    else setMessages(data || []);
    setLoading(false);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;

    setSending(true);
    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          sender_id: userId,
          sender_name: userName,
          content: input.trim(),
          type: 'text',
          chat_type: chatType
        });
      
      if (error) throw error;
      setInput('');
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video' | 'audio') => {
    const file = e.target.files?.[0];
    if (!file) return;

    // In a real app, we would upload to Supabase Storage first.
    // For this demo, we'll use base64 (not recommended for large files but works for small ones)
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        await supabase.from('messages').insert({
          sender_id: userId,
          sender_name: userName,
          content: base64,
          type: type,
          chat_type: chatType
        });
      } catch (err) {
        console.error('Upload error:', err);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] bg-[#020617] font-sans" dir="rtl">
      {/* Header */}
      <div className="p-6 bg-[#0f172a] border-b border-slate-800 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
            chatType === 'teacher' ? 'bg-purple-500/10 border-purple-500/30' : 'bg-blue-500/10 border-blue-500/30'
          }`}>
            <MessageSquare size={24} className={chatType === 'teacher' ? 'text-purple-500' : 'text-blue-500'} />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">
              {chatType === 'teacher' ? 'دردشة المعلمين الخاصة' : 'ملتقى الطلاب'}
            </h2>
            <p className="text-xs text-slate-500">
              {chatType === 'teacher' ? 'مساحة خاصة للنقاش المهني' : 'تواصل مع زملائك في المدرسة'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">متصل الآن</span>
        </div>
      </div>

      {/* Messages Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-fixed"
      >
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="text-amber-500 animate-spin" size={40} />
          </div>
        ) : (
          messages.map((msg) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={msg.id}
              className={`flex ${msg.sender_id === userId ? 'justify-start' : 'justify-end'}`}
            >
              <div className={`max-w-[80%] space-y-1 ${msg.sender_id === userId ? 'order-1' : 'order-2'}`}>
                <div className={`flex items-center gap-2 mb-1 ${msg.sender_id === userId ? 'flex-row' : 'flex-row-reverse'}`}>
                  <span className="text-[10px] font-black text-slate-500 uppercase">{msg.sender_name}</span>
                  <span className="text-[8px] text-slate-600">{new Date(msg.created_at).toLocaleTimeString('ar-SA')}</span>
                </div>
                <div className={`p-4 rounded-2xl shadow-xl ${
                  msg.sender_id === userId 
                    ? 'bg-amber-500 text-white rounded-tr-none' 
                    : 'bg-[#1e293b] text-slate-200 border border-slate-700 rounded-tl-none'
                }`}>
                  {msg.type === 'text' && <p className="text-sm leading-relaxed">{msg.content}</p>}
                  {msg.type === 'image' && (
                    <img src={msg.content} alt="Shared" className="rounded-xl max-w-full h-auto shadow-lg" referrerPolicy="no-referrer" />
                  )}
                  {msg.type === 'video' && (
                    <video src={msg.content} controls className="rounded-xl max-w-full shadow-lg" />
                  )}
                  {msg.type === 'audio' && (
                    <audio src={msg.content} controls className="w-full h-10" />
                  )}
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Input Area */}
      <div className="p-6 bg-[#0f172a] border-t border-slate-800">
        <form onSubmit={handleSendMessage} className="max-w-5xl mx-auto flex items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="p-3 bg-slate-800 hover:bg-slate-700 rounded-xl cursor-pointer transition-all text-slate-400 hover:text-white">
              <ImageIcon size={20} />
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'image')} />
            </label>
            <label className="p-3 bg-slate-800 hover:bg-slate-700 rounded-xl cursor-pointer transition-all text-slate-400 hover:text-white">
              <Mic size={20} />
              <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleFileUpload(e, 'audio')} />
            </label>
          </div>
          
          <div className="flex-1 relative">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب رسالتك هنا..."
              className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-4 pr-6 pl-14 focus:outline-none focus:ring-2 focus:ring-amber-500 text-white transition-all"
            />
            <button 
              type="submit"
              disabled={sending || !input.trim()}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-3 bg-amber-500 text-white rounded-xl hover:bg-amber-600 transition-all disabled:opacity-50 disabled:grayscale shadow-lg shadow-amber-500/20"
            >
              {sending ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { MessageSquare } from 'lucide-react';
