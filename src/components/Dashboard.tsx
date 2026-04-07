import React, { useState } from 'react';
import VisitorView from './VisitorView';
import StudentView from './StudentView';
import TeacherView from './TeacherView';
import AdminView from './AdminView';
import ChatWidget from './ChatWidget';
import Sidebar from './Sidebar';
import { LogOut, User, Menu, ShieldCheck } from 'lucide-react';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';

interface DashboardProps {
  user: {
    uid: string;
    displayName: string;
    role: string;
    email: string;
    serialNumber: number;
    salary?: number;
    class?: string;
    section?: string;
  };
}

import ChatRoom from './ChatRoom';

export default function Dashboard({ user }: DashboardProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentView, setCurrentView] = useState(() => {
    switch (user.role) {
      case 'super_admin':
      case 'admin': return 'admin_dashboard';
      case 'teacher': return 'teacher_dashboard';
      case 'student': return 'student_dashboard';
      default: return 'visitor_dashboard';
    }
  });

  const renderView = () => {
    switch (currentView) {
      case 'admin_dashboard':
      case 'users_management':
        return <AdminView />;
      case 'teacher_dashboard':
      case 'grading':
        return <TeacherView teacherId={user.uid} teacherName={user.displayName} initialView="grading" />;
      case 'attendance':
        return <TeacherView teacherId={user.uid} teacherName={user.displayName} initialView="attendance" />;
      case 'student_dashboard':
      case 'my_grades':
      case 'my_attendance':
        return <StudentView studentId={user.uid} displayName={user.displayName} />;
      case 'visitor_dashboard':
        return <VisitorView serialNumber={user.serialNumber} />;
      case 'teacher_chat':
        return <ChatRoom chatType="teacher" userId={user.uid} userName={user.displayName} />;
      case 'student_chat':
        return <ChatRoom chatType="student" userId={user.uid} userName={user.displayName} />;
      // Placeholders for now
      case 'classes_management':
      case 'buttons_config':
        return (
          <div className="min-h-[60vh] flex items-center justify-center p-10 text-center">
            <div className="bg-[#0f172a] border border-slate-800 p-16 rounded-[3rem] shadow-2xl space-y-6">
              <div className="w-20 h-20 bg-amber-500/10 rounded-3xl flex items-center justify-center border border-amber-500/30 mx-auto">
                <ShieldCheck size={40} className="text-amber-500" />
              </div>
              <h2 className="text-2xl font-black text-white">قيد التطوير</h2>
              <p className="text-slate-400 max-w-md mx-auto">هذه الصفحة ({currentView}) قيد التنفيذ حالياً وسيتم تفعيلها في التحديث القادم.</p>
            </div>
          </div>
        );
      default:
        return <VisitorView serialNumber={user.serialNumber} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] relative font-sans" dir="rtl">
      {/* Sidebar */}
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        user={user} 
        onNavigate={setCurrentView} 
        currentView={currentView}
        onLogout={() => signOut(auth)}
      />

      {/* Top Navigation Bar */}
      <nav className="bg-[#0f172a] border-b border-slate-800 p-4 sticky top-0 z-50 shadow-xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-3 bg-slate-800/50 border border-slate-700 rounded-xl hover:bg-amber-500 hover:text-white transition-all text-slate-400"
            >
              <Menu size={24} />
            </button>
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center border border-amber-500/30">
                <User size={20} className="text-amber-500" />
              </div>
              <div>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">المستخدم الحالي</p>
                <p className="text-sm font-black text-white">{user.displayName}</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-xl text-xs font-bold text-slate-400">
              <ShieldCheck size={14} className="text-amber-500" />
              <span>رتبة: {user.role}</span>
            </div>
            <button 
              onClick={() => signOut(auth)}
              className="flex items-center gap-2 px-6 py-2.5 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all font-bold text-sm"
            >
              <LogOut size={18} />
              تسجيل الخروج
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="pb-24">
        {renderView()}
      </div>

      {/* Persistent Chat Widget */}
      <ChatWidget user={user} />
    </div>
  );
}
