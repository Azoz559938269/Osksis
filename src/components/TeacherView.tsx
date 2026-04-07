import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, BookOpen, Plus, Save, Trash2, Search, Filter, 
  ChevronRight, ChevronLeft, GraduationCap, Award, AlertCircle, CheckCircle, Loader2, User,
  Clock, Calendar, CheckSquare, XSquare
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Student {
  id: string;
  display_name: string;
  email: string;
  class_id: string;
}

interface Grade {
  id: string;
  student_id: string;
  student_name?: string;
  category: string;
  period: number;
  score: number;
  max_score: number;
  created_at: string;
}

interface Attendance {
  id: string;
  student_id: string;
  status: 'present' | 'absent' | 'late';
  date: string;
}

interface TeacherViewProps {
  teacherId: string;
  teacherName: string;
  initialView?: 'grading' | 'attendance';
}

export default function TeacherView({ teacherId, teacherName, initialView = 'grading' }: TeacherViewProps) {
  const [view, setView] = useState<'grading' | 'attendance'>(initialView);
  const [students, setStudents] = useState<Student[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddingGrade, setIsAddingGrade] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Form state
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [category, setCategory] = useState('homework');
  const [period, setPeriod] = useState(1);
  const [score, setScore] = useState(0);
  const [maxScore, setMaxScore] = useState(10);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
    
    const channel = supabase
      .channel('teacher_updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'grades' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, () => fetchData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [teacherId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Get teacher profile to see assigned classes
      const { data: teacherProfile } = await supabase
        .from('users')
        .select('assigned_classes')
        .eq('id', teacherId)
        .single();

      const assignedClasses = teacherProfile?.assigned_classes || [];

      // 2. Get students in those classes
      let studentQuery = supabase.from('users').select('*').eq('role', 'student');
      if (assignedClasses.length > 0) {
        studentQuery = studentQuery.in('class_id', assignedClasses);
      }
      const { data: studentList } = await studentQuery;
      setStudents(studentList || []);

      // 3. Get grades
      const { data: gradeList } = await supabase
        .from('grades')
        .select('*, users!grades_student_id_fkey(display_name)')
        .eq('teacher_id', teacherId)
        .order('created_at', { ascending: false });
      
      setGrades(gradeList?.map(g => ({
        ...g,
        student_name: (g.users as any)?.display_name
      })) || []);

      // 4. Get attendance for today
      const today = new Date().toISOString().split('T')[0];
      const { data: attendanceList } = await supabase
        .from('attendance')
        .select('*')
        .eq('date', today);
      
      setAttendance(attendanceList || []);

    } catch (err) {
      console.error('Error fetching teacher data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('grades')
        .insert({
          student_id: selectedStudent.id,
          teacher_id: teacherId,
          category,
          period,
          score: Number(score),
          max_score: Number(maxScore)
        });
      
      if (error) throw error;
      setIsAddingGrade(false);
      setSelectedStudent(null);
      setScore(0);
    } catch (err: any) {
      alert('خطأ في الحفظ: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAttendance = async (studentId: string, status: 'present' | 'absent' | 'late') => {
    const today = new Date().toISOString().split('T')[0];
    try {
      const { error } = await supabase
        .from('attendance')
        .upsert({
          student_id: studentId,
          date: today,
          status
        }, { onConflict: 'student_id,date' });
      
      if (error) throw error;
    } catch (err: any) {
      alert('خطأ في رصد الغياب: ' + err.message);
    }
  };

  const deleteGrade = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه الدرجة؟')) return;
    try {
      const { error } = await supabase.from('grades').delete().eq('id', id);
      if (error) throw error;
    } catch (err: any) {
      alert('خطأ في الحذف: ' + err.message);
    }
  };

  const filteredStudents = students.filter(s => 
    s.display_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#020617] p-8 space-y-10 font-sans" dir="rtl">
      <header className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/30 shadow-lg shadow-amber-500/10">
            <BookOpen size={32} className="text-amber-500" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white">بوابة المعلم: {teacherName}</h1>
            <p className="text-slate-400">إدارة شؤون الطلاب (درجات وغياب)</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 bg-[#0f172a] p-2 rounded-2xl border border-slate-800">
          <button 
            onClick={() => setView('grading')}
            className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${view === 'grading' ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20' : 'text-slate-400 hover:text-white'}`}
          >
            <Award size={18} />
            رصد الدرجات
          </button>
          <button 
            onClick={() => setView('attendance')}
            className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${view === 'attendance' ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20' : 'text-slate-400 hover:text-white'}`}
          >
            <Clock size={18} />
            رصد الغياب
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-6">
          {view === 'grading' ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white flex items-center gap-3">
                  <Award size={24} className="text-amber-500" />
                  آخر الدرجات المرصودة
                </h2>
                <button 
                  onClick={() => setIsAddingGrade(true)}
                  className="bg-amber-500/10 text-amber-500 hover:bg-amber-500 hover:text-white font-bold py-2 px-4 rounded-xl flex items-center gap-2 transition-all"
                >
                  <Plus size={18} />
                  رصد جديد
                </button>
              </div>

              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <Loader2 className="text-amber-500 animate-spin" size={40} />
                </div>
              ) : grades.length === 0 ? (
                <div className="bg-[#0f172a] border border-slate-800 rounded-[2.5rem] p-16 text-center space-y-4">
                  <AlertCircle size={40} className="text-slate-500 mx-auto" />
                  <p className="text-slate-400">لم تقم برصد أي درجات بعد.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {grades.map((grade) => (
                    <motion.div 
                      key={grade.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="bg-[#0f172a] border border-slate-800 rounded-3xl p-6 flex items-center justify-between group hover:border-amber-500/30 transition-all"
                    >
                      <div className="flex items-center gap-6">
                        <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center border border-slate-800">
                          <GraduationCap size={24} className="text-slate-500" />
                        </div>
                        <div>
                          <p className="font-bold text-white">{grade.student_name || 'طالب محذوف'}</p>
                          <p className="text-xs text-slate-500">
                            {grade.category === 'homework' ? 'واجب' : grade.category === 'research' ? 'بحث' : grade.category === 'test' ? 'اختبار' : 'مشاركة'} • الفترة {grade.period}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-8">
                        <div className="text-right">
                          <p className="text-2xl font-black text-amber-500">{grade.score} <span className="text-sm text-slate-500 font-normal">/ {grade.max_score}</span></p>
                        </div>
                        <button 
                          onClick={() => deleteGrade(grade.id)}
                          className="p-3 bg-red-500/10 text-red-500 rounded-xl opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500 hover:text-white"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white flex items-center gap-3">
                  <Calendar size={24} className="text-amber-500" />
                  رصد غياب اليوم ({new Date().toLocaleDateString('ar-SA')})
                </h2>
              </div>

              <div className="bg-[#0f172a] border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="bg-slate-900/50 border-b border-slate-800">
                      <th className="p-6 text-xs font-bold text-slate-500 uppercase tracking-widest">الطالب</th>
                      <th className="p-6 text-xs font-bold text-slate-500 uppercase tracking-widest text-center">الحالة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {filteredStudents.map((student) => {
                      const record = attendance.find(a => a.student_id === student.id);
                      return (
                        <tr key={student.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="p-6 font-bold text-white">{student.display_name}</td>
                          <td className="p-6">
                            <div className="flex items-center justify-center gap-2">
                              <button 
                                onClick={() => handleAttendance(student.id, 'present')}
                                className={`p-2 rounded-xl transition-all flex items-center gap-2 text-xs font-bold ${record?.status === 'present' ? 'bg-green-500 text-white shadow-lg shadow-green-500/20' : 'bg-slate-800 text-slate-500 hover:text-white'}`}
                              >
                                <CheckSquare size={16} /> حاضر
                              </button>
                              <button 
                                onClick={() => handleAttendance(student.id, 'absent')}
                                className={`p-2 rounded-xl transition-all flex items-center gap-2 text-xs font-bold ${record?.status === 'absent' ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' : 'bg-slate-800 text-slate-500 hover:text-white'}`}
                              >
                                <XSquare size={16} /> غائب
                              </button>
                              <button 
                                onClick={() => handleAttendance(student.id, 'late')}
                                className={`p-2 rounded-xl transition-all flex items-center gap-2 text-xs font-bold ${record?.status === 'late' ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20' : 'bg-slate-800 text-slate-500 hover:text-white'}`}
                              >
                                <Clock size={16} /> متأخر
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-[#0f172a] border border-slate-800 rounded-[2.5rem] p-8 space-y-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <Users size={24} className="text-amber-500" />
              قائمة الطلاب
            </h2>
            <div className="relative">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input 
                type="text" 
                placeholder="بحث عن طالب..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl py-3 pr-12 pl-4 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all text-white text-sm"
              />
            </div>
            <div className="space-y-3 max-h-[400px] overflow-y-auto scrollbar-hide">
              {filteredStudents.map((s) => (
                <div 
                  key={s.id}
                  onClick={() => {
                    setSelectedStudent(s);
                    setIsAddingGrade(true);
                  }}
                  className={`p-4 border rounded-2xl cursor-pointer transition-all flex items-center gap-4 ${
                    selectedStudent?.id === s.id ? 'bg-amber-500/10 border-amber-500' : 'bg-slate-900/30 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-500">
                    <User size={20} />
                  </div>
                  <div className="truncate">
                    <p className="font-bold text-sm truncate">{s.display_name}</p>
                    <p className="text-[10px] text-slate-500 truncate">فصل: {s.class_id || 'غير محدد'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Add Grade Modal */}
      <AnimatePresence>
        {isAddingGrade && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setIsAddingGrade(false)} 
              className="absolute inset-0 bg-black/80 backdrop-blur-md" 
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.9, opacity: 0 }} 
              className="relative w-full max-w-xl bg-[#0f172a] border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl"
            >
              <h2 className="text-2xl font-black text-white mb-8">رصد درجة جديدة</h2>
              
              <form onSubmit={handleAddGrade} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">الطالب المستهدف</label>
                  <div className="p-4 bg-slate-900 rounded-2xl border border-slate-700 flex items-center justify-between">
                    {selectedStudent ? (
                      <div className="flex items-center gap-3">
                        <CheckCircle size={20} className="text-green-500" />
                        <span className="font-bold text-white">{selectedStudent.display_name}</span>
                      </div>
                    ) : (
                      <span className="text-slate-500">اختر طالباً من القائمة الجانبية</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">نوع التقييم</label>
                    <select 
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-4 px-6 focus:outline-none focus:ring-2 focus:ring-amber-500 text-white"
                    >
                      <option value="homework">واجب</option>
                      <option value="research">بحث</option>
                      <option value="test">اختبار قصير</option>
                      <option value="participation">مشاركة</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">الفترة</label>
                    <select 
                      value={period}
                      onChange={(e) => setPeriod(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-4 px-6 focus:outline-none focus:ring-2 focus:ring-amber-500 text-white"
                    >
                      <option value={1}>الفترة الأولى</option>
                      <option value={2}>الفترة الثانية</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">الدرجة المستحقة</label>
                    <input 
                      type="number" 
                      value={score}
                      onChange={(e) => setScore(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-4 px-6 focus:outline-none focus:ring-2 focus:ring-amber-500 text-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">الدرجة القصوى</label>
                    <input 
                      type="number" 
                      value={maxScore}
                      onChange={(e) => setMaxScore(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-4 px-6 focus:outline-none focus:ring-2 focus:ring-amber-500 text-white"
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={isSubmitting || !selectedStudent}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-5 rounded-3xl shadow-xl shadow-amber-500/20 flex items-center justify-center gap-3 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="animate-spin" /> : <Save size={20} />}
                  حفظ الدرجة في النظام
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
