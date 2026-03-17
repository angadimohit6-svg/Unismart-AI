import { useState, useEffect, useRef, Component, ErrorInfo, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { 
  MessageSquare, 
  GraduationCap, 
  ShieldAlert, 
  Bus, 
  Home, 
  Utensils, 
  Calendar, 
  Briefcase, 
  Code,
  Megaphone,
  AlertCircle,
  Send,
  User,
  Bot,
  ChevronRight,
  Menu,
  X,
  AlertTriangle,
  CheckCircle2,
  Info,
  LayoutDashboard,
  ArrowRight,
  Activity,
  ShieldCheck,
  Clock as ClockIcon,
  BellRing,
  BookOpen
} from 'lucide-react';
import { Module, Message, UserProfile, Announcement } from './types';
import { chatSession } from './services/gemini';
import AttendanceForm from './components/AttendanceForm';
import HostelForm from './components/HostelForm';
import MessForm from './components/MessForm';
import HackathonReviewerForm from './components/HackathonReviewerForm';
import Auth from './components/Auth';
import MedicalSOS from './components/MedicalSOS';
import { db } from './firebase';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-screen bg-[#F5F5F0] p-6 text-center">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
            <AlertTriangle size={32} />
          </div>
          <h1 className="text-2xl font-bold mb-2">Something went wrong</h1>
          <p className="text-[#141414]/60 max-w-md mb-6">
            We encountered an unexpected error. Please try refreshing the page.
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-[#141414] text-white px-6 py-3 rounded-xl font-bold hover:bg-[#141414]/90 transition-all"
          >
            Refresh Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

function AppContent() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeModule, setActiveModule] = useState<Module>('dashboard');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [notifications, setNotifications] = useState<Announcement[]>([]);
  const [activeAlertsCount, setActiveAlertsCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sosAudioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize SOS audio
  useEffect(() => {
    sosAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3'); // Siren sound
    sosAudioRef.current.loop = true;
  }, []);

  // Real-time notifications for medical alerts (for staff)
  useEffect(() => {
    if (!user || (user.role !== 'medical' && user.role !== 'admin')) {
      if (sosAudioRef.current) sosAudioRef.current.pause();
      return;
    }

    const q = query(collection(db, 'medicalAlerts'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const activeAlerts = snapshot.docs.filter(doc => doc.data().status === 'active');
      setActiveAlertsCount(activeAlerts.length);

      if (activeAlerts.length > 0) {
        if (sosAudioRef.current && sosAudioRef.current.paused) {
          sosAudioRef.current.play().catch(e => console.warn('Audio playback failed:', e));
        }
      } else {
        if (sosAudioRef.current) sosAudioRef.current.pause();
      }
    });

    return () => {
      unsubscribe();
      if (sosAudioRef.current) sosAudioRef.current.pause();
    };
  }, [user]);

  // Real-time notifications for announcements
  useEffect(() => {
    const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(1));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const latest = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Announcement;
        // Only notify if it's newer than 1 minute (to avoid old alerts on load)
        const now = new Date().getTime();
        const created = latest.createdAt?.toMillis ? latest.createdAt.toMillis() : now;
        if (now - created < 60000) {
          setNotifications(prev => [latest, ...prev]);
          // Auto clear notification after 5 seconds
          setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== latest.id));
          }, 5000);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const moduleName = modules.find(m => m.id === activeModule)?.name;
    setMessages([
      {
        id: Date.now().toString(),
        role: 'assistant',
        content: `Welcome to the **${moduleName}**. ${moduleInfo[activeModule as keyof typeof moduleInfo]} How can I assist you?`,
        timestamp: new Date(),
      }
    ]);
  }, [activeModule]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e?: React.FormEvent, contentOverride?: string) => {
    if (e) e.preventDefault();
    const messageContent = contentOverride || input;
    if (!messageContent.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageContent,
      timestamp: new Date(),
      module: activeModule === 'chat' ? undefined : activeModule,
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await chatSession.sendMessage({ message: messageContent });
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.text || 'I encountered an error. Please try again.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const modules = [
    { id: 'chat', name: 'General Chat', icon: MessageSquare, color: 'text-blue-500' },
    { id: 'attendance', name: 'Attendance Assistant', icon: GraduationCap, color: 'text-emerald-500' },
    { id: 'complaint_defense', name: 'False Complaint Defense', icon: ShieldAlert, color: 'text-red-500' },
    { id: 'transport', name: 'Transport Support', icon: Bus, color: 'text-orange-500' },
    { id: 'hostel', name: 'Hostel Maintenance', icon: Home, color: 'text-purple-500' },
    { id: 'mess', name: 'Mess Food Complaint', icon: Utensils, color: 'text-yellow-500' },
    { id: 'events', name: 'Event Notifications', icon: Calendar, color: 'text-pink-500' },
    { id: 'placements', name: 'Placement Updates', icon: Briefcase, color: 'text-indigo-500' },
    { id: 'hackathon', name: 'Hackathon Reviewer', icon: Code, color: 'text-cyan-500' },
    { id: 'subjects', name: 'Subjects & Curriculum', icon: BookOpen, color: 'text-emerald-500' },
    { id: 'medical', name: 'Medical Emergency', icon: AlertCircle, color: 'text-red-500' },
  ];

  const visibleModules = modules.filter(mod => {
    if (mod.id === 'medical') {
      return !!user;
    }
    return true;
  });

  const clearChat = () => {
    setMessages([
      {
        id: Date.now().toString(),
        role: 'assistant',
        content: `I've cleared the chat for the ${modules.find(m => m.id === activeModule)?.name}. How can I help you now?`,
        timestamp: new Date(),
      }
    ]);
  };

  const moduleInfo = {
    attendance: "Calculate your attendance percentage, get warnings, and see how many classes you need to attend to reach your goal.",
    complaint_defense: "Generate professional letters to defend yourself against false complaints or disciplinary actions.",
    transport: "Report bus delays, route issues, or other transport-related problems to the department.",
    hostel: "Submit maintenance requests for electricity, water, furniture, or WiFi issues in your hostel room.",
    mess: "Voice your concerns about mess food hygiene, taste, quantity, or quality.",
    events: "Stay updated on cultural festivals, sports meets, hackathons, and workshops on campus.",
    placements: "Get the latest updates on recruitment drives, eligibility criteria, and preparation tips.",
    hackathon: "Get expert feedback on your project idea, code structure, and tips to impress the judges.",
    subjects: "View your academic curriculum. Separated into Normal and DCPD subjects.",
    medical: "One-click SOS for medical emergencies. Notifies the medical department immediately.",
    chat: "General campus assistance and information.",
    dashboard: "Welcome to your UniSmart Dashboard. Quick access to all campus services."
  };

  return (
    <div className="flex h-screen bg-[#F5F5F0] text-[#141414] font-sans overflow-hidden">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 0, opacity: isSidebarOpen ? 1 : 0 }}
        className="bg-white border-r border-[#141414]/10 flex flex-col relative z-20"
      >
        <div className="p-6 border-bottom border-[#141414]/10">
          <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <div className="w-8 h-8 bg-[#141414] rounded-lg flex items-center justify-center text-white">
              <GraduationCap size={20} />
            </div>
            UniSmart
          </h1>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          <button
            onClick={() => setActiveModule('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
              activeModule === 'dashboard' 
                ? 'bg-[#141414] text-white shadow-lg' 
                : 'hover:bg-[#141414]/5 text-[#141414]/70'
            }`}
          >
            <LayoutDashboard size={20} className={activeModule === 'dashboard' ? 'text-white' : 'text-slate-500'} />
            <span className="font-medium text-sm">Dashboard</span>
          </button>

          {visibleModules.map((mod) => (
            <button
              key={mod.id}
              onClick={() => setActiveModule(mod.id as Module)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                activeModule === mod.id 
                  ? 'bg-[#141414] text-white shadow-lg' 
                  : 'hover:bg-[#141414]/5 text-[#141414]/70'
              }`}
            >
              <div className="relative">
                <mod.icon size={20} className={activeModule === mod.id ? 'text-white' : mod.color} />
                {mod.id === 'medical' && activeAlertsCount > 0 && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-600 rounded-full border-2 border-white animate-ping" />
                )}
              </div>
              <span className="font-medium text-sm">{mod.name}</span>
              {activeModule === mod.id && <ChevronRight size={16} className="ml-auto opacity-50" />}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-[#141414]/10">
          <div className="bg-[#141414]/5 rounded-xl p-4">
            <p className="text-xs font-medium text-[#141414]/50 uppercase tracking-wider mb-1">Status</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-sm font-semibold">AI Assistant Online</span>
            </div>
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative">
        {/* Header */}
        <header className="h-16 border-b border-[#141414]/10 bg-white/80 backdrop-blur-md flex items-center px-6 justify-between sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-[#141414]/5 rounded-lg transition-colors"
            >
              {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <h2 className="font-bold text-lg">
              {modules.find(m => m.id === activeModule)?.name}
            </h2>
          </div>
          <div className="flex items-center gap-4">
            {activeAlertsCount > 0 && (user?.role === 'medical' || user?.role === 'admin') && (
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ repeat: Infinity, duration: 1 }}
                className="flex items-center gap-2 px-3 py-1.5 bg-red-600 text-white rounded-full text-[10px] font-bold uppercase tracking-wider shadow-lg shadow-red-500/20"
              >
                <AlertCircle size={12} />
                {activeAlertsCount} Active SOS
              </motion.div>
            )}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-[#141414]/5 rounded-full">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#141414]/40">System Online</span>
            </div>
            <Auth onUserChange={setUser} />
          </div>
        </header>

        {/* Real-time Notifications */}
        <div className="fixed top-20 right-4 z-50 pointer-events-none">
          <AnimatePresence>
            {notifications.map(n => (
              <motion.div
                key={n.id}
                initial={{ x: 300, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 300, opacity: 0 }}
                className="bg-[#141414] text-white p-4 rounded-2xl shadow-2xl mb-2 pointer-events-auto flex items-start gap-3 max-w-sm border border-white/10"
              >
                <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center shrink-0">
                  <Megaphone size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-sm">{n.title}</h4>
                  <p className="text-xs text-white/60 line-clamp-2">{n.content}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Chat/Module Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {activeModule === 'dashboard' ? (
              <div className="space-y-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-3xl font-black tracking-tight">
                      Hello, {user?.displayName || 'Guest'}
                    </h1>
                    <p className="text-[#141414]/50 font-medium">
                      {user ? `Logged in as ${user.role.toUpperCase()}` : 'Please login to access all features'}
                    </p>
                  </div>
                  {user?.role === 'medical' && activeAlertsCount > 0 && (
                    <div className="bg-red-50 border border-red-100 p-4 rounded-2xl flex items-center gap-4 animate-pulse">
                      <div className="w-10 h-10 bg-red-600 text-white rounded-xl flex items-center justify-center">
                        <BellRing size={20} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-red-600 uppercase tracking-wider">Emergency Alert</p>
                        <p className="text-sm font-black text-red-900">{activeAlertsCount} Active SOS Requests</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {modules.map((mod) => (
                    <motion.button
                      key={mod.id}
                      whileHover={{ y: -4, scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveModule(mod.id as Module)}
                      className="bg-white border border-[#141414]/10 p-6 rounded-3xl shadow-sm hover:shadow-xl transition-all text-left group relative overflow-hidden"
                    >
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 bg-[#141414]/5 ${mod.color} group-hover:scale-110 transition-transform`}>
                        <mod.icon size={24} />
                      </div>
                      <h3 className="font-black text-lg mb-1">{mod.name}</h3>
                      <p className="text-xs text-[#141414]/50 font-medium line-clamp-2 mb-4">
                        {moduleInfo[mod.id as keyof typeof moduleInfo]}
                      </p>
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                        Open Module <ArrowRight size={14} />
                      </div>
                      
                      {/* Decorative background element */}
                      <div className={`absolute -right-4 -bottom-4 w-24 h-24 rounded-full opacity-[0.03] ${mod.color.replace('text-', 'bg-')}`} />
                    </motion.button>
                  ))}
                </div>

                {user?.role === 'admin' && (
                  <div className="bg-[#141414] text-white p-8 rounded-[2rem] relative overflow-hidden">
                    <div className="relative z-10 space-y-4">
                      <div className="flex items-center gap-2 text-white/60 text-xs font-bold uppercase tracking-widest">
                        <ShieldCheck size={16} /> Admin Controls
                      </div>
                      <h2 className="text-2xl font-black">Administration Overview</h2>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
                        <div className="bg-white/10 p-4 rounded-2xl">
                          <p className="text-white/60 text-[10px] font-bold uppercase mb-1">Active Users</p>
                          <p className="text-xl font-black">1,284</p>
                        </div>
                        <div className="bg-white/10 p-4 rounded-2xl">
                          <p className="text-white/60 text-[10px] font-bold uppercase mb-1">Reports</p>
                          <p className="text-xl font-black">12</p>
                        </div>
                        <div className="bg-white/10 p-4 rounded-2xl">
                          <p className="text-white/60 text-[10px] font-bold uppercase mb-1">Uptime</p>
                          <p className="text-xl font-black">99.9%</p>
                        </div>
                        <div className="bg-white/10 p-4 rounded-2xl">
                          <p className="text-white/60 text-[10px] font-bold uppercase mb-1">Alerts</p>
                          <p className="text-xl font-black">0</p>
                        </div>
                      </div>
                    </div>
                    <div className="absolute right-0 top-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Module Info Card */}
                <motion.div 
                  key={`info-${activeModule}`}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white border border-[#141414]/10 p-6 rounded-2xl shadow-sm flex items-start gap-4"
                >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-[#141414]/5 ${modules.find(m => m.id === activeModule)?.color}`}>
                {(() => {
                  const Icon = modules.find(m => m.id === activeModule)?.icon || MessageSquare;
                  return <Icon size={24} />;
                })()}
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-lg mb-1">{modules.find(m => m.id === activeModule)?.name}</h3>
                <p className="text-sm text-[#141414]/60 leading-relaxed">
                  {moduleInfo[activeModule as keyof typeof moduleInfo]}
                </p>
              </div>
              <button 
                onClick={clearChat}
                className="text-xs font-bold text-red-500 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors"
              >
                Clear History
              </button>
            </motion.div>

            {activeModule === 'attendance' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-md mx-auto w-full"
              >
                <AttendanceForm 
                  onSubmit={(data) => {
                    const normalText = data.normal.map(s => `${s.name}: ${s.attended}/${s.total}`).join(', ');
                    const dcpdText = data.dcpd.map(s => `${s.name}: ${s.attended}/${s.total}`).join(', ');
                    const prompt = `Please analyze my attendance. 
Normal Subjects: ${normalText || 'None'}
DCPD Subjects: ${dcpdText || 'None'}`;
                    handleSendMessage(undefined, prompt);
                  }} 
                />
              </motion.div>
            )}

            {activeModule === 'hostel' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-md mx-auto w-full"
              >
                <HostelForm 
                  onSubmit={(room, block, issue) => {
                    const prompt = `I want to report a maintenance issue in ${block}, Room ${room}. Issue: ${issue}`;
                    handleSendMessage(undefined, prompt);
                  }} 
                />
              </motion.div>
            )}

            {activeModule === 'mess' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-md mx-auto w-full"
              >
                <MessForm 
                  onSubmit={(type, description) => {
                    const prompt = `I have a ${type} complaint about the mess food. Details: ${description}`;
                    handleSendMessage(undefined, prompt);
                  }} 
                />
              </motion.div>
            )}

            {activeModule === 'hackathon' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-md mx-auto w-full"
              >
                <HackathonReviewerForm 
                  onSubmit={(url) => {
                    const prompt = `Please review my hackathon project at this GitHub repository: ${url}`;
                    handleSendMessage(undefined, prompt);
                  }} 
                />
              </motion.div>
            )}

            {activeModule === 'medical' && (
              <MedicalSOS user={user} />
            )}

            {activeModule === 'subjects' && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Normal Subjects */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                        <BookOpen size={20} />
                      </div>
                      <h2 className="text-xl font-black">Normal Subjects</h2>
                    </div>
                    {[
                      { name: 'Data Structures & Algorithms', code: 'CS201', credits: 4 },
                      { name: 'Operating Systems', code: 'CS202', credits: 3 },
                      { name: 'Computer Networks', code: 'CS203', credits: 3 },
                      { name: 'Database Management', code: 'CS204', credits: 4 },
                    ].map((sub) => (
                      <div key={sub.code} className="bg-white border border-[#141414]/10 p-4 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-[#141414]">{sub.name}</h3>
                            <p className="text-xs text-[#141414]/50 font-mono">{sub.code}</p>
                          </div>
                          <span className="bg-blue-50 text-blue-600 text-[10px] font-bold px-2 py-1 rounded-lg uppercase">
                            {sub.credits} Credits
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* DCPD Subjects */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
                        <GraduationCap size={20} />
                      </div>
                      <h2 className="text-xl font-black">DCPD Subjects</h2>
                    </div>
                    {[
                      { name: 'Professional Communication', code: 'DP101', type: 'Soft Skills' },
                      { name: 'Critical Thinking', code: 'DP102', type: 'Aptitude' },
                      { name: 'Leadership & Ethics', code: 'DP103', type: 'Management' },
                      { name: 'Career Planning', code: 'DP104', type: 'Placement' },
                    ].map((sub) => (
                      <div key={sub.code} className="bg-white border border-[#141414]/10 p-4 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-[#141414]">{sub.name}</h3>
                            <p className="text-xs text-[#141414]/50 font-mono">{sub.code}</p>
                          </div>
                          <span className="bg-emerald-50 text-emerald-600 text-[10px] font-bold px-2 py-1 rounded-lg uppercase">
                            {sub.type}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeModule !== 'subjects' && (
              <>
                <AnimatePresence mode="popLayout">
                  {messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 20, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        msg.role === 'user' ? 'bg-[#141414] text-white' : 'bg-white border border-[#141414]/10'
                      }`}>
                        {msg.role === 'user' ? <User size={20} /> : <Bot size={20} />}
                      </div>
                      <div className={`max-w-[80%] p-5 rounded-2xl shadow-sm ${
                        msg.role === 'user' 
                          ? 'bg-[#141414] text-white rounded-tr-none' 
                          : 'bg-white border border-[#141414]/10 rounded-tl-none'
                      }`}>
                        <div className="prose prose-sm max-w-none whitespace-pre-wrap">
                          {msg.role === 'assistant' ? (
                            <Markdown>{msg.content}</Markdown>
                          ) : (
                            msg.content
                          )}
                        </div>
                        <p className={`text-[10px] mt-2 opacity-50 ${msg.role === 'user' ? 'text-right' : ''}`}>
                          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {isLoading && (
                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#141414]/10 flex items-center justify-center shrink-0">
                      <Bot size={20} className="animate-pulse" />
                    </div>
                    <div className="bg-white border border-[#141414]/10 p-5 rounded-2xl rounded-tl-none shadow-sm">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-[#141414]/20 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 bg-[#141414]/20 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 bg-[#141414]/20 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </>
        )}
      </div>
    </div>

        {/* Input Area */}
        <div className={`p-6 bg-white border-t border-[#141414]/10 ${activeModule === 'dashboard' ? 'hidden' : ''}`}>
          <div className="max-w-4xl mx-auto">
            {activeModule !== 'chat' && activeModule !== 'dashboard' && (
              <div className="mb-4 flex flex-wrap gap-2">
                <span className="text-xs font-bold text-[#141414]/40 uppercase tracking-widest flex items-center gap-1">
                  <Info size={12} /> Suggestions:
                </span>
                {activeModule === 'attendance' && (
                  <>
                    <button onClick={() => setInput('My total classes are 40 and I attended 30.')} className="text-xs bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full border border-emerald-100 hover:bg-emerald-100 transition-colors">Check Attendance</button>
                    <button onClick={() => setInput('DCPD attendance: 50 total, 42 attended.')} className="text-xs bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full border border-emerald-100 hover:bg-emerald-100 transition-colors">Check DCPD</button>
                  </>
                )}
                {activeModule === 'complaint_defense' && (
                  <button onClick={() => setInput('A false disciplinary case was registered against me for missing a lab.')} className="text-xs bg-red-50 text-red-700 px-3 py-1.5 rounded-full border border-red-100 hover:bg-red-100 transition-colors">False Complaint Letter</button>
                )}
                {activeModule === 'transport' && (
                  <button onClick={() => setInput('Bus route 12 is delayed by 30 minutes today.')} className="text-xs bg-orange-50 text-orange-700 px-3 py-1.5 rounded-full border border-orange-100 hover:bg-orange-100 transition-colors">Transport Delay</button>
                )}
                {activeModule === 'hostel' && (
                  <button onClick={() => setInput('Electricity problem in Block A, Room 302.')} className="text-xs bg-purple-50 text-purple-700 px-3 py-1.5 rounded-full border border-purple-100 hover:bg-purple-100 transition-colors">Electricity Issue</button>
                )}
                {activeModule === 'mess' && (
                  <button onClick={() => setInput('The food quality in the North Mess was poor today.')} className="text-xs bg-yellow-50 text-yellow-700 px-3 py-1.5 rounded-full border border-yellow-100 hover:bg-yellow-100 transition-colors">Food Quality</button>
                )}
                {activeModule === 'hackathon' && (
                  <button onClick={() => setInput('Review my project: https://github.com/user/repo')} className="text-xs bg-cyan-50 text-cyan-700 px-3 py-1.5 rounded-full border border-cyan-100 hover:bg-cyan-100 transition-colors">Review GitHub Repo</button>
                )}
              </div>
            )}
            <form onSubmit={handleSendMessage} className="relative">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Message UniSmart (${modules.find(m => m.id === activeModule)?.name})...`}
                className="w-full bg-[#F5F5F0] border border-[#141414]/10 rounded-2xl px-6 py-4 pr-16 focus:outline-none focus:ring-2 focus:ring-[#141414]/20 transition-all font-medium"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="absolute right-2 top-2 bottom-2 px-4 bg-[#141414] text-white rounded-xl hover:bg-[#141414]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center"
              >
                <Send size={18} />
              </button>
            </form>
            <p className="text-[10px] text-center mt-3 text-[#141414]/40 font-medium tracking-wide">
              UniSmart AI Assistant can make mistakes. Verify important information.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
