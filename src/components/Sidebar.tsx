import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, GraduationCap, BookOpen, Clock, MessageSquare, 
  Users, LayoutDashboard, ShieldCheck, Settings, LogOut 
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  onNavigate: (view: string) => void;
  currentView: string;
  onLogout: () => void;
}

interface MenuItem {
  id: string;
  label: string;
  icon: any;
  parent?: string;
}

export default function Sidebar({ isOpen, onClose, user, onNavigate, currentView, onLogout }: SidebarProps) {
  const menuItems: { [key: string]: MenuItem[] } = {
    super_admin: [
      { id: 'admin_dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
      { id: 'users_management', label: 'إدارة المستخدمين', icon: Users },
      { id: 'classes_management', label: 'إدارة الفصول', icon: BookOpen },
      { id: 'buttons_config', label: 'إعدادات الأزرار', icon: Settings },
    ],
    admin: [
      { id: 'admin_dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
      { id: 'users_management', label: 'إدارة المستخدمين', icon: Users },
    ],
    teacher: [
      { id: 'teacher_dashboard', label: 'الرئيسية', icon: LayoutDashboard },
      { id: 'grading', label: 'رصد الدرجات', icon: GraduationCap, parent: 'شؤون الطلاب' },
      { id: 'attendance', label: 'رصد الغياب', icon: Clock, parent: 'شؤون الطلاب' },
      { id: 'teacher_chat', label: 'دردشة المعلمين', icon: MessageSquare },
    ],
    student: [
      { id: 'student_dashboard', label: 'الرئيسية', icon: LayoutDashboard },
      { id: 'my_grades', label: 'درجاتي', icon: GraduationCap },
      { id: 'my_attendance', label: 'الغياب والتأخر', icon: Clock },
      { id: 'student_chat', label: 'دردشة الطلاب', icon: MessageSquare },
    ],
    visitor: [
      { id: 'visitor_dashboard', label: 'الرئيسية', icon: LayoutDashboard },
    ]
  };

  const currentMenu = menuItems[user.role as keyof typeof menuItems] || menuItems.visitor;

  // Group items by parent for Teacher/Student
  const groupedMenu: { [key: string]: any[] } = {};
  currentMenu.forEach(item => {
    const parent = item.parent || 'عام';
    if (!groupedMenu[parent]) groupedMenu[parent] = [];
    groupedMenu[parent].push(item);
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 right-0 h-full w-80 bg-[#0f172a] border-l border-slate-800 z-[101] shadow-2xl flex flex-col font-sans"
            dir="rtl"
          >
            <div className="p-8 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center border border-amber-500/30">
                  <ShieldCheck size={24} className="text-amber-500" />
                </div>
                <div>
                  <h2 className="font-black text-white text-lg">نظام حديبية</h2>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest">Menu Navigation</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {Object.entries(groupedMenu).map(([parent, items]) => (
                <div key={parent} className="space-y-3">
                  {parent !== 'عام' && (
                    <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] px-4">{parent}</h3>
                  )}
                  <div className="space-y-1">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          onNavigate(item.id);
                          onClose();
                        }}
                        className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all group ${
                          currentView === item.id 
                            ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20' 
                            : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        <item.icon size={20} className={currentView === item.id ? 'text-white' : 'text-slate-500 group-hover:text-amber-500'} />
                        <span className="font-bold text-sm">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-6 border-t border-slate-800">
              <button 
                onClick={onLogout}
                className="w-full flex items-center gap-4 px-4 py-4 rounded-2xl text-red-500 hover:bg-red-500/10 transition-all font-bold text-sm"
              >
                <LogOut size={20} />
                تسجيل الخروج
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
