import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, BookOpen, Plus, Save, Trash2, Search, Filter, 
  ChevronRight, ChevronLeft, GraduationCap, Award, AlertCircle, CheckCircle, Loader2, User
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  collection, query, where, onSnapshot, addDoc, 
  serverTimestamp, getDocs, deleteDoc, doc, updateDoc 
} from 'firebase/firestore';

interface Student {
  uid: string;
  displayName: string;
  email: string;
  class: string;
  section: string;
}

interface Grade {
  id: string;
  studentId: string;
  studentName: string;
  category: string;
  period: number;
  score: number;
  maxScore: number;
  createdAt: any;
}

interface TeacherViewProps {
  teacherId: string;
  teacherName: string;
}

export default function TeacherView({ teacherId, teacherName }: TeacherViewProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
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
    // Fetch students
    const studentsRef = collection(db, 'users');
    const qStudents = query(studentsRef, where('role', '==', 'student'));
    
    const unsubStudents = onSnapshot(qStudents, (snapshot) => {
      const studentList = snapshot.docs.map(doc => ({
        uid: doc.id,
        ...doc.data()
      })) as Student[];
      setStudents(studentList);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'users'));

    // Fetch grades entered by this teacher
    const gradesRef = collection(db, 'grades');
    const qGrades = query(gradesRef, where('teacherId', '==', teacherId));
    
    const unsubGrades = onSnapshot(qGrades, (snapshot) => {
      const gradeList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Grade[];
      setGrades(gradeList);
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'grades'));

    return () => {
      unsubStudents();
      unsubGrades();
    };
  }, [teacherId]);

  const handleAddGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'grades'), {
        studentId: selectedStudent.uid,
        studentName: selectedStudent.displayName,
        teacherId,
        teacherName,
        category,
        period,
        score: Number(score),
        maxScore: Number(maxScore),
        createdAt: serverTimestamp()
      });
      setIsAddingGrade(false);
      setSelectedStudent(null);
      setScore(0);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'grades');
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteGrade = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه الدرجة؟')) return;
    try {
      await deleteDoc(doc(db, 'grades', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'grades');
    }
  };

  const filteredStudents = students.filter(s => 
    s.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#020617] p-8 space-y-10 font-sans" dir="rtl">
      <header className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/30 shadow-lg shadow-amber-500/10">
            <BookOpen size={32} className="text-amber-500" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white">بوابة المعلم: {teacherName}</h1>
            <p className="text-slate-400">إدارة ورصد درجات الطلاب</p>
          </div>
        </div>
        <button 
          onClick={() => setIsAddingGrade(true)}
          className="bg-amber-500 hover:bg-amber-600 text-white font-bold py-4 px-8 rounded-2xl flex items-center gap-3 shadow-lg shadow-amber-500/20 transition-all active:scale-95"
        >
          <Plus size={20} />
          رصد درجة جديدة
        </button>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Grades List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <Award size={24} className="text-amber-500" />
              آخر الدرجات المرصودة
            </h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-12 h-12 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin"></div>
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
                      <p className="font-bold text-white">{grade.studentName}</p>
                      <p className="text-xs text-slate-500">
                        {grade.category === 'homework' ? 'واجب' : grade.category === 'research' ? 'بحث' : grade.category === 'test' ? 'اختبار' : 'مشاركة'} • الفترة {grade.period}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-8">
                    <div className="text-right">
                      <p className="text-2xl font-black text-amber-500">{grade.score} <span className="text-sm text-slate-500 font-normal">/ {grade.maxScore}</span></p>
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
        </div>

        {/* Students Sidebar */}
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
                  key={s.uid}
                  onClick={() => {
                    setSelectedStudent(s);
                    setIsAddingGrade(true);
                  }}
                  className="p-4 bg-slate-900/30 border border-slate-800 rounded-2xl cursor-pointer hover:bg-slate-800 transition-all flex items-center gap-4"
                >
                  <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-500">
                    <User size={20} />
                  </div>
                  <div className="truncate">
                    <p className="font-bold text-sm truncate">{s.displayName}</p>
                    <p className="text-[10px] text-slate-500 truncate">{s.email}</p>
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
                        <span className="font-bold text-white">{selectedStudent.displayName}</span>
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
