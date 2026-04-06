import React from 'react';
import VisitorView from './VisitorView';
import StudentView from './StudentView';
import TeacherView from './TeacherView';
import AdminView from './AdminView';
import ChatWidget from './ChatWidget';
import { LogOut, User } from 'lucide-react';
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

export default function Dashboard({ user }: DashboardProps) {
  const renderView = () => {
    switch (user.role) {
      case 'super_admin':
      case 'admin':
        return <AdminView />;
      case 'teacher':
        return <TeacherView teacherId={user.uid} teacherName={user.displayName} />;
      case 'student':
        return <StudentView studentId={user.uid} displayName={user.displayName} />;
      case 'visitor':
      default:
        return <VisitorView serialNumber={user.serialNumber} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] relative">
      {/* Top Navigation Bar */}
      <nav className="bg-[#0f172a] border-b border-slate-800 p-4 sticky top-0 z-50 shadow-xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center border border-amber-500/30">
              <User size={20} className="text-amber-500" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">المستخدم الحالي</p>
              <p className="text-sm font-black text-white">{user.displayName}</p>
            </div>
          </div>
          
          <button 
            onClick={() => signOut(auth)}
            className="flex items-center gap-2 px-6 py-2.5 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all font-bold text-sm"
          >
            <LogOut size={18} />
            تسجيل الخروج
          </button>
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
