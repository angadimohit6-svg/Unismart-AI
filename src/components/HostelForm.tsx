import { useState } from 'react';
import { Home, Send } from 'lucide-react';

interface HostelFormProps {
  onSubmit: (room: string, block: string, issue: string) => void;
}

export default function HostelForm({ onSubmit }: HostelFormProps) {
  const [room, setRoom] = useState('');
  const [block, setBlock] = useState('');
  const [issue, setIssue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (room && block && issue) {
      onSubmit(room, block, issue);
      setRoom('');
      setBlock('');
      setIssue('');
    }
  };

  return (
    <div className="bg-white border border-[#141414]/10 p-6 rounded-2xl shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-purple-500/10 text-purple-600 rounded-xl flex items-center justify-center">
          <Home size={20} />
        </div>
        <div>
          <h3 className="font-bold">Maintenance Request</h3>
          <p className="text-xs text-[#141414]/50">Report hostel issues quickly</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#141414]/60 uppercase tracking-wider">Room Number</label>
            <input 
              type="text" 
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g. 302"
              className="w-full bg-[#F5F5F0] border border-[#141414]/10 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#141414]/60 uppercase tracking-wider">Block</label>
            <input 
              type="text" 
              value={block}
              onChange={(e) => setBlock(e.target.value)}
              placeholder="e.g. Block A"
              className="w-full bg-[#F5F5F0] border border-[#141414]/10 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#141414]/60 uppercase tracking-wider">Issue Description</label>
          <textarea 
            value={issue}
            onChange={(e) => setIssue(e.target.value)}
            placeholder="Describe the problem (electricity, water, etc.)"
            rows={3}
            className="w-full bg-[#F5F5F0] border border-[#141414]/10 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500/20 resize-none"
          />
        </div>

        <button 
          type="submit"
          disabled={!room || !block || !issue}
          className="w-full bg-[#141414] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#141414]/90 disabled:opacity-50 transition-all"
        >
          <Send size={18} />
          Submit Complaint
        </button>
      </form>
    </div>
  );
}
