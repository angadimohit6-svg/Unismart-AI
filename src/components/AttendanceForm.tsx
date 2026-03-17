import { useState } from 'react';
import { GraduationCap, Calculator, Plus, Trash2, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Subject {
  id: string;
  name: string;
  total: number;
  attended: number;
}

interface AttendanceFormProps {
  onSubmit: (data: { normal: Subject[], dcpd: Subject[] }) => void;
}

export default function AttendanceForm({ onSubmit }: AttendanceFormProps) {
  const [normalSubjects, setNormalSubjects] = useState<Subject[]>([]);
  const [dcpdSubjects, setDcpdSubjects] = useState<Subject[]>([]);
  
  const [newName, setNewName] = useState('');
  const [newTotal, setNewTotal] = useState('');
  const [newAttended, setNewAttended] = useState('');
  const [isDCPD, setIsDCPD] = useState(false);

  const addSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newTotal || !newAttended) return;

    const subject: Subject = {
      id: Date.now().toString(),
      name: newName,
      total: Number(newTotal),
      attended: Number(newAttended),
    };

    if (isDCPD) {
      setDcpdSubjects([...dcpdSubjects, subject]);
    } else {
      setNormalSubjects([...normalSubjects, subject]);
    }

    setNewName('');
    setNewTotal('');
    setNewAttended('');
  };

  const removeSubject = (id: string, dcpd: boolean) => {
    if (dcpd) {
      setDcpdSubjects(dcpdSubjects.filter(s => s.id !== id));
    } else {
      setNormalSubjects(normalSubjects.filter(s => s.id !== id));
    }
  };

  const handleSubmit = () => {
    onSubmit({ normal: normalSubjects, dcpd: dcpdSubjects });
  };

  const SubjectList = ({ subjects, isDcpd }: { subjects: Subject[], isDcpd: boolean }) => (
    <div className="space-y-2">
      <h4 className={`text-xs font-bold uppercase tracking-widest ${isDcpd ? 'text-purple-600' : 'text-emerald-600'}`}>
        {isDcpd ? 'DCPD Subjects (90%)' : 'Normal Subjects (75%)'}
      </h4>
      <AnimatePresence>
        {subjects.map(s => (
          <motion.div 
            key={s.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="flex items-center justify-between bg-[#F5F5F0] p-3 rounded-xl border border-[#141414]/5"
          >
            <div>
              <p className="text-sm font-bold">{s.name}</p>
              <p className="text-[10px] text-[#141414]/50 font-bold uppercase">
                {s.attended} / {s.total} Classes ({((s.attended / s.total) * 100).toFixed(1)}%)
              </p>
            </div>
            <button 
              onClick={() => removeSubject(s.id, isDcpd)}
              className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
      {subjects.length === 0 && (
        <p className="text-[10px] text-[#141414]/30 italic">No subjects added yet.</p>
      )}
    </div>
  );

  return (
    <div className="bg-white border border-[#141414]/10 p-6 rounded-2xl shadow-sm space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-emerald-500/10 text-emerald-600 rounded-xl flex items-center justify-center">
          <GraduationCap size={20} />
        </div>
        <div>
          <h3 className="font-bold">Attendance Tracker</h3>
          <p className="text-xs text-[#141414]/50">Manage Normal and DCPD subjects separately</p>
        </div>
      </div>

      <form onSubmit={addSubject} className="space-y-4 p-4 bg-[#F5F5F0]/50 rounded-2xl border border-[#141414]/5">
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-[#141414]/60 uppercase tracking-wider">Subject Name</label>
          <input 
            type="text" 
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Mathematics"
            className="w-full bg-white border border-[#141414]/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-[#141414]/60 uppercase tracking-wider">Total</label>
            <input 
              type="number" 
              value={newTotal}
              onChange={(e) => setNewTotal(e.target.value)}
              placeholder="40"
              className="w-full bg-white border border-[#141414]/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-[#141414]/60 uppercase tracking-wider">Attended</label>
            <input 
              type="number" 
              value={newAttended}
              onChange={(e) => setNewAttended(e.target.value)}
              placeholder="30"
              className="w-full bg-white border border-[#141414]/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer">
            <input 
              type="checkbox" 
              checked={isDCPD}
              onChange={(e) => setIsDCPD(e.target.checked)}
              className="rounded border-[#141414]/20 text-emerald-600 focus:ring-emerald-500/20"
            />
            <span className="text-xs font-bold text-[#141414]/60 uppercase tracking-wider">DCPD Subject</span>
          </label>
          <button 
            type="submit"
            className="bg-[#141414] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-[#141414]/90 transition-all"
          >
            <Plus size={14} /> Add Subject
          </button>
        </div>
      </form>

      <div className="grid gap-6">
        <SubjectList subjects={normalSubjects} isDcpd={false} />
        <SubjectList subjects={dcpdSubjects} isDcpd={true} />
      </div>

      <button 
        onClick={handleSubmit}
        disabled={normalSubjects.length === 0 && dcpdSubjects.length === 0}
        className="w-full bg-[#141414] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#141414]/90 disabled:opacity-50 transition-all"
      >
        <Calculator size={18} />
        Analyze All Subjects
      </button>
      
      <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-xl border border-blue-100">
        <Info size={14} className="text-blue-500 shrink-0 mt-0.5" />
        <p className="text-[10px] text-blue-700 leading-relaxed">
          Normal subjects require 75% attendance. DCPD subjects require 90%. I'll calculate how many classes you can skip or need to attend for each.
        </p>
      </div>
    </div>
  );
}
