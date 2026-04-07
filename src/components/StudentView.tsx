import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { GraduationCap, BookOpen, Award, CheckCircle, AlertCircle, User, Clock, Calendar } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Grade {
  id: string;
  category: string;
  score: number;
  max_score: number;
  teacher_name?: string;
  period: number;
}

interface Attendance {
  id: string;
  status: 'present' | 'absent' | 'late';
  date: string;
}

interface StudentViewProps {
  studentId: string;
  displayName: string;
}

export default function StudentView({ studentId, displayName }: StudentViewProps) {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    
    const channel = supabase
      .channel('student_updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'grades', filter: `student_id=eq.${studentId}` }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance', filter: `student_id=eq.${studentId}` }, () => fetchData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [studentId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: gradeList } = await supabase
        .from('grades')
        .select('*, users!grades_teacher_id_fkey(display_name)')
        .eq('student_id', studentId)
        .order('created_at', { ascending: false });
      
      setGrades(gradeList?.map(g => ({
        ...g,
        teacher_name: (g.users as any)?.display_name
      })) || []);

      const { data: attendanceList } = await supabase
        .from('attendance')
        .select('*')
        .eq('student_id', studentId)
        .order('date', { ascending: false });
      
      setAttendance(attendanceList || []);
    } catch (err) {
      console.error('Error fetching student data:', err);
    } finally {
      setLoading(false);
    }
  };

  const categoryMap: { [key: string]: { label: string, color: string } } = {
    homework: { label: 'واجبات', color: 'bg-blue-500' },
    research: { label: 'بحوث', color: 'bg-purple-500' },
    test: { label: 'اختبارات قصيرة', color: 'bg-red-500' },
    participation: { label: 'مشاركة', color: 'bg-green-500' }
  };

  const attendanceStats = {
    present: attendance.filter(a => a.status === 'present').length,
    absent: attendance.filter(a => a.status === 'absent').length,
    late: attendance.filter(a => a.status === 'late').length,
  };

  return (
    <div className="min-h-screen bg-[#020617] p-8 space-y-10 font-sans" dir="rtl">
      <header className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/30 shadow-lg shadow-amber-500/10">
            <GraduationCap size={32} className="text-amber-500" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white">مرحباً، {displayName}</h1>
            <p className="text-slate-400">سجل درجاتك وحضورك الأكاديمي</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="bg-[#0f172a] border border-slate-800 p-4 rounded-2xl flex items-center gap-6">
            <div className="text-center">
              <p className="text-[10px] text-slate-500 font-bold uppercase">حضور</p>
              <p className="text-lg font-black text-green-500">{attendanceStats.present}</p>
            </div>
            <div className="w-px h-8 bg-slate-800" />
            <div className="text-center">
              <p className="text-[10px] text-slate-500 font-bold uppercase">غياب</p>
              <p className="text-lg font-black text-red-500">{attendanceStats.absent}</p>
            </div>
            <div className="w-px h-8 bg-slate-800" />
            <div className="text-center">
              <p className="text-[10px] text-slate-500 font-bold uppercase">تأخر</p>
              <p className="text-lg font-black text-amber-500">{attendanceStats.late}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-3">
            <Award size={24} className="text-amber-500" />
            سجل الدرجات
          </h2>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-12 h-12 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin"></div>
            </div>
          ) : grades.length === 0 ? (
            <div className="bg-[#0f172a] border border-slate-800 rounded-[2.5rem] p-16 text-center space-y-6">
              <AlertCircle size={40} className="text-slate-500 mx-auto" />
              <p className="text-slate-400">لا توجد درجات مرصودة بعد.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {grades.map((grade) => (
                <motion.div 
                  key={grade.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#0f172a] border border-slate-800 rounded-[2rem] p-6 shadow-xl hover:border-amber-500/30 transition-all group"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className={`px-4 py-1.5 rounded-full text-xs font-bold text-white ${categoryMap[grade.category]?.color || 'bg-slate-500'}`}>
                      {categoryMap[grade.category]?.label}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">الفترة {grade.period}</div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-xs text-slate-500 mb-1">الدرجة</p>
                        <p className="text-4xl font-black text-white group-hover:text-amber-500 transition-colors">
                          {grade.score} <span className="text-lg text-slate-500 font-normal">/ {grade.max_score}</span>
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center border border-slate-800">
                        <Award size={24} className="text-amber-500" />
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-800 flex items-center gap-3">
                      <div className="w-8 h-8 bg-slate-800 rounded-lg flex items-center justify-center">
                        <User size={16} className="text-slate-400" />
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">المعلم</p>
                        <p className="text-xs font-bold text-slate-300">{grade.teacher_name || 'غير معروف'}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-3">
            <Clock size={24} className="text-amber-500" />
            سجل الحضور
          </h2>
          
          <div className="bg-[#0f172a] border border-slate-800 rounded-[2.5rem] p-8 space-y-6">
            {attendance.length === 0 ? (
              <p className="text-slate-500 text-center py-10">لا توجد سجلات حضور بعد.</p>
            ) : (
              <div className="space-y-4">
                {attendance.map((record) => (
                  <div key={record.id} className="flex items-center justify-between p-4 bg-slate-900/30 border border-slate-800 rounded-2xl">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        record.status === 'present' ? 'bg-green-500/10 text-green-500' :
                        record.status === 'absent' ? 'bg-red-500/10 text-red-500' :
                        'bg-amber-500/10 text-amber-500'
                      }`}>
                        <Calendar size={20} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{new Date(record.date).toLocaleDateString('ar-SA')}</p>
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest">
                          {record.status === 'present' ? 'حاضر' : record.status === 'absent' ? 'غائب' : 'متأخر'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
