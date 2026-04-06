import React from 'react';
import { motion } from 'motion/react';
import { ShieldAlert, Clock, UserCheck } from 'lucide-react';

interface VisitorViewProps {
  serialNumber: number;
}

export default function VisitorView({ serialNumber }: VisitorViewProps) {
  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6 text-center">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-[#0f172a] border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl space-y-8"
      >
        <div className="w-20 h-20 bg-amber-500/10 rounded-3xl flex items-center justify-center border border-amber-500/30 mx-auto">
          <Clock size={40} className="text-amber-500 animate-pulse" />
        </div>
        
        <div className="space-y-4">
          <h1 className="text-3xl font-black text-white">مرحباً بك في نظام حديبية</h1>
          <div className="bg-slate-900/50 border border-slate-700 rounded-2xl p-6">
            <p className="text-slate-400 text-lg">أنت الزائر رقم</p>
            <p className="text-5xl font-black text-amber-500 mt-2">{serialNumber}</p>
          </div>
          <p className="text-slate-400 leading-relaxed">
            حسابك قيد المراجعة حالياً. يرجى الانتظار حتى يقوم المدير (الآدمن) بالموافقة على طلبك وتحديد رتبتك المناسبة.
          </p>
        </div>

        <div className="flex items-center gap-3 justify-center text-amber-500/60 text-sm font-medium">
          <ShieldAlert size={18} />
          <span>سيتم إشعارك فور تفعيل حسابك</span>
        </div>
      </motion.div>
    </div>
  );
}
