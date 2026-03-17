import { useState } from 'react';
import { Utensils, Send } from 'lucide-react';

interface MessFormProps {
  onSubmit: (type: string, description: string) => void;
}

export default function MessForm({ onSubmit }: MessFormProps) {
  const [type, setType] = useState('quality');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (description) {
      onSubmit(type, description);
      setDescription('');
    }
  };

  const types = [
    { id: 'hygiene', label: 'Hygiene' },
    { id: 'taste', label: 'Taste' },
    { id: 'quantity', label: 'Quantity' },
    { id: 'quality', label: 'Quality' },
  ];

  return (
    <div className="bg-white border border-[#141414]/10 p-6 rounded-2xl shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-yellow-500/10 text-yellow-600 rounded-xl flex items-center justify-center">
          <Utensils size={20} />
        </div>
        <div>
          <h3 className="font-bold">Mess Food Complaint</h3>
          <p className="text-xs text-[#141414]/50">Help us improve the food quality</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#141414]/60 uppercase tracking-wider">Issue Category</label>
          <div className="grid grid-cols-2 gap-2">
            {types.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setType(t.id)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  type === t.id 
                    ? 'bg-[#141414] text-white shadow-md' 
                    : 'bg-[#F5F5F0] text-[#141414]/60 hover:bg-[#141414]/5'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#141414]/60 uppercase tracking-wider">Details</label>
          <textarea 
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue in detail..."
            rows={3}
            className="w-full bg-[#F5F5F0] border border-[#141414]/10 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-yellow-500/20 resize-none"
          />
        </div>

        <button 
          type="submit"
          disabled={!description}
          className="w-full bg-[#141414] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#141414]/90 disabled:opacity-50 transition-all"
        >
          <Send size={18} />
          Submit Feedback
        </button>
      </form>
    </div>
  );
}
