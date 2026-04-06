import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { GraduationCap, BookOpen, Award, CheckCircle, AlertCircle, User } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';

interface Grade {
  id: string;
  category: string;
  score: number;
  maxScore: number;
  teacherName: string;
  period: number;
}

interface StudentViewProps {
  studentId: string;
  displayName: string;
}

export default function StudentView({ studentId, displayName }: StudentViewProps) {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const gradesRef = collection(db, 'grades');
    const q = query(gradesRef, where('studentId', '==', studentId), orderBy('createdAt', 'desc'));

    return onSnapshot(q, (snapshot) => {
      const gradeList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Grade[];
      setGrades(gradeList);
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'grades'));
  }, [studentId]);

  const categoryMap: { [key: string]: { label: string, color: string } } = {
    homework: { label: 'واجبات', color: 'bg-blue-500' },
    research: { label: 'بحوث', color: 'bg-purple-500' },
    test: { label: 'اختبارات قصيرة', color: 'bg-red-500' },
    participation: { label: 'مشاركة', color: 'bg-green-500' }
  };

  return (
    <div className="min-h-screen bg-[#020617] p-8 space-y-10 font-sans" dir="rtl">
      <header className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/30 shadow-lg shadow-amber-500/10">
            <GraduationCap size={32} className="text-amber-500" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white">مرحباً، {displayName}</h1>
            <p className="text-slate-400">سجل درجاتك الأكاديمية</p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-12 h-12 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin"></div>
          </div>
        ) : grades.length === 0 ? (
          <div className="bg-[#0f172a] border border-slate-800 rounded-[2.5rem] p-16 text-center space-y-6">
            <div className="w-20 h-20 bg-slate-800 rounded-3xl flex items-center justify-center mx-auto">
              <AlertCircle size={40} className="text-slate-500" />
            </div>
            <h2 className="text-2xl font-bold text-white">لا توجد درجات مرصودة بعد</h2>
            <p className="text-slate-400 max-w-md mx-auto">سيظهر سجلك الأكاديمي هنا بمجرد قيام المعلمين برصد درجاتك.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                        {grade.score} <span className="text-lg text-slate-500 font-normal">/ {grade.maxScore}</span>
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
                      <p className="text-xs font-bold text-slate-300">{grade.teacherName}</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
