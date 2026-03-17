import { useState } from 'react';
import { Code, Send, Github } from 'lucide-react';

interface HackathonReviewerFormProps {
  onSubmit: (repoUrl: string) => void;
}

export default function HackathonReviewerForm({ onSubmit }: HackathonReviewerFormProps) {
  const [url, setUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url) {
      onSubmit(url);
      setUrl('');
    }
  };

  return (
    <div className="bg-white border border-[#141414]/10 p-6 rounded-2xl shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-cyan-500/10 text-cyan-600 rounded-xl flex items-center justify-center">
          <Code size={20} />
        </div>
        <div>
          <h3 className="font-bold">Project Reviewer</h3>
          <p className="text-xs text-[#141414]/50">Get feedback on your GitHub repo</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#141414]/60 uppercase tracking-wider">GitHub Repository URL</label>
          <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#141414]/40">
              <Github size={18} />
            </div>
            <input 
              type="url" 
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com/username/repo"
              className="w-full bg-[#F5F5F0] border border-[#141414]/10 rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            />
          </div>
        </div>

        <button 
          type="submit"
          disabled={!url}
          className="w-full bg-[#141414] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#141414]/90 disabled:opacity-50 transition-all"
        >
          <Send size={18} />
          Review Project
        </button>
      </form>
    </div>
  );
}
