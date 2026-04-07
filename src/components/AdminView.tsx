import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, ShieldCheck, UserPlus, Trash2, Search, Filter, 
  Settings, DollarSign, BookOpen, Layers, AlertCircle, CheckCircle, Loader2, X,
  Briefcase, GraduationCap
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface UserProfile {
  id: string;
  display_name: string;
  email: string;
  role: string;
  serial_number: number;
  subject?: string;
  assigned_classes?: string[];
  class_id?: string;
}

const SUPER_ADMIN_EMAIL = 'lucfer9834@gmail.com';

export default function AdminView() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  // Edit form state
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newAssignedClasses, setNewAssignedClasses] = useState<string[]>([]);
  const [newClassId, setNewClassId] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    fetchUsers();
    
    // Real-time subscription
    const channel = supabase
      .channel('public:users')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, () => {
        fetchUsers();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchUsers = async () => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('serial_number', { ascending: true });
    
    if (error) {
      console.error('Error fetching users:', error);
    } else {
      setUsers(data || []);
    }
    setLoading(false);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    // Protection: Only Super Admin can edit Super Admin
    // (In a real app, this would be enforced by RLS too)
    if (editingUser.email === SUPER_ADMIN_EMAIL && newRole !== 'super_admin') {
      alert('لا يمكن تغيير رتبة الآدمن الأساسي!');
      return;
    }

    setIsUpdating(true);
    try {
      const updates: any = {
        display_name: newName,
        role: newRole,
        subject: newRole === 'teacher' ? newSubject : null,
        assigned_classes: newRole === 'teacher' ? newAssignedClasses : [],
        class_id: newRole === 'student' ? newClassId : null
      };

      const { error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', editingUser.id);

      if (error) throw error;
      setEditingUser(null);
    } catch (err: any) {
      alert('حدث خطأ أثناء التحديث: ' + err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const deleteUser = async (id: string, email: string) => {
    if (email === SUPER_ADMIN_EMAIL) {
      alert('لا يمكن حذف الآدمن الأساسي!');
      return;
    }
    if (!confirm('هل أنت متأكد من حذف هذا المستخدم نهائياً؟')) return;
    
    try {
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    } catch (err: any) {
      alert('حدث خطأ أثناء الحذف: ' + err.message);
    }
  };

  const filteredUsers = users.filter(u => 
    u.display_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.serial_number?.toString().includes(searchTerm)
  );

  const roleLabels: { [key: string]: { label: string, color: string } } = {
    visitor: { label: 'زائر', color: 'bg-slate-500' },
    student: { label: 'طالب', color: 'bg-blue-500' },
    teacher: { label: 'معلم', color: 'bg-purple-500' },
    admin: { label: 'آدمن فرعي', color: 'bg-red-500' },
    super_admin: { label: 'آدمن أساسي', color: 'bg-amber-500' }
  };

  return (
    <div className="min-h-screen bg-[#020617] p-8 space-y-10 font-sans" dir="rtl">
      <header className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/30 shadow-lg shadow-amber-500/10">
            <ShieldCheck size={32} className="text-amber-500" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white">إدارة النظام (Supabase)</h1>
            <p className="text-slate-400">التحكم الكامل في المستخدمين والصلاحيات</p>
          </div>
        </div>
        <div className="relative w-full md:w-96">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
          <input 
            type="text" 
            placeholder="بحث بالاسم، الإيميل، أو الرقم..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#0f172a] border border-slate-800 rounded-2xl py-4 pr-12 pl-6 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all text-white"
          />
        </div>
      </header>

      <main className="max-w-7xl mx-auto">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-12 h-12 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="bg-[#0f172a] border border-slate-800 rounded-[2.5rem] overflow-x-auto shadow-2xl">
            <table className="w-full text-right border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-slate-900/50 border-b border-slate-800">
                  <th className="p-6 text-xs font-bold text-slate-500 uppercase tracking-widest">الرقم</th>
                  <th className="p-6 text-xs font-bold text-slate-500 uppercase tracking-widest">المستخدم</th>
                  <th className="p-6 text-xs font-bold text-slate-500 uppercase tracking-widest">الرتبة</th>
                  <th className="p-6 text-xs font-bold text-slate-500 uppercase tracking-widest">التفاصيل</th>
                  <th className="p-6 text-xs font-bold text-slate-500 uppercase tracking-widest">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-800/30 transition-colors group">
                    <td className="p-6">
                      <span className="text-lg font-black text-slate-500">#{user.serial_number}</span>
                    </td>
                    <td className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-slate-400 group-hover:text-amber-500 transition-colors">
                          <Users size={20} />
                        </div>
                        <div>
                          <p className="font-bold text-white">{user.display_name}</p>
                          <p className="text-xs text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-6">
                      <span className={`px-4 py-1.5 rounded-full text-[10px] font-black text-white ${roleLabels[user.role]?.color}`}>
                        {roleLabels[user.role]?.label}
                      </span>
                    </td>
                    <td className="p-6">
                      <div className="space-y-1">
                        {user.role === 'teacher' && (
                          <>
                            <p className="text-xs text-amber-500 font-bold flex items-center gap-1">
                              <Briefcase size={12} /> {user.subject || 'لم تحدد المادة'}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              الفصول: {user.assigned_classes?.join(', ') || 'لا يوجد'}
                            </p>
                          </>
                        )}
                        {user.role === 'student' && (
                          <p className="text-xs text-slate-400 flex items-center gap-1">
                            <GraduationCap size={12} /> الفصل: {user.class_id || 'لم يحدد'}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="p-6">
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => {
                            setEditingUser(user);
                            setNewName(user.display_name || '');
                            setNewRole(user.role);
                            setNewSubject(user.subject || '');
                            setNewAssignedClasses(user.assigned_classes || []);
                            setNewClassId(user.class_id || '');
                          }}
                          className="p-3 bg-amber-500/10 text-amber-500 rounded-xl hover:bg-amber-500 hover:text-white transition-all"
                        >
                          <Settings size={18} />
                        </button>
                        <button 
                          onClick={() => deleteUser(user.id, user.email)}
                          className="p-3 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"
                          disabled={user.email === SUPER_ADMIN_EMAIL}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Edit User Modal */}
      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setEditingUser(null)} 
              className="absolute inset-0 bg-black/80 backdrop-blur-md" 
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.9, opacity: 0 }} 
              className="relative w-full max-w-xl bg-[#0f172a] border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl overflow-y-auto max-h-[90vh]"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-black text-white">تعديل بيانات المستخدم</h2>
                <button onClick={() => setEditingUser(null)} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
                  <X size={24} />
                </button>
              </div>
              
              <form onSubmit={handleUpdateUser} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">الاسم الكامل</label>
                  <input 
                    type="text" 
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-4 px-6 focus:outline-none focus:ring-2 focus:ring-amber-500 text-white"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">الرتبة الوظيفية</label>
                  <select 
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    disabled={editingUser.email === SUPER_ADMIN_EMAIL}
                    className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-4 px-6 focus:outline-none focus:ring-2 focus:ring-amber-500 text-white disabled:opacity-50"
                  >
                    <option value="visitor">زائر</option>
                    <option value="student">طالب</option>
                    <option value="teacher">معلم</option>
                    <option value="admin">آدمن فرعي</option>
                    <option value="super_admin">آدمن أساسي</option>
                  </select>
                </div>

                {newRole === 'teacher' && (
                  <>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">المادة الدراسية</label>
                      <input 
                        type="text" 
                        value={newSubject}
                        onChange={(e) => setNewSubject(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-4 px-6 focus:outline-none focus:ring-2 focus:ring-amber-500 text-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">الفصول المسندة (مفصولة بفاصلة)</label>
                      <input 
                        type="text" 
                        value={newAssignedClasses.join(', ')}
                        onChange={(e) => setNewAssignedClasses(e.target.value.split(',').map(s => s.trim()))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-4 px-6 focus:outline-none focus:ring-2 focus:ring-amber-500 text-white"
                      />
                    </div>
                  </>
                )}

                {newRole === 'student' && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">معرف الفصل</label>
                    <input 
                      type="text" 
                      value={newClassId}
                      onChange={(e) => setNewClassId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-4 px-6 focus:outline-none focus:ring-2 focus:ring-amber-500 text-white"
                    />
                  </div>
                )}

                <button 
                  type="submit"
                  disabled={isUpdating}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-5 rounded-3xl shadow-xl shadow-amber-500/20 flex items-center justify-center gap-3 transition-all active:scale-95"
                >
                  {isUpdating ? <Loader2 className="animate-spin" /> : <ShieldCheck size={20} />}
                  تحديث البيانات والصلاحيات
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
