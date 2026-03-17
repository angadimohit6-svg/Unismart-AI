import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { MedicalAlert, UserProfile } from '../types';
import { AlertCircle, MapPin, CheckCircle2, Clock, User, Phone } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function MedicalSOS({ user }: { user: UserProfile | null }) {
  const [alerts, setAlerts] = useState<MedicalAlert[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [lastAlert, setLastAlert] = useState<MedicalAlert | null>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'medicalAlerts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MedicalAlert));
      setAlerts(data);
      
      const myActiveAlert = data.find(a => a.studentUid === user.uid && a.status === 'active');
      setLastAlert(myActiveAlert || null);
    });
    return () => unsubscribe();
  }, [user]);

  const handleSOS = async () => {
    if (!user || isSending || lastAlert) return;
    setIsSending(true);

    try {
      let location = undefined;
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      } catch (e) {
        console.warn('Location access denied');
      }

      await addDoc(collection(db, 'medicalAlerts'), {
        studentUid: user.uid,
        studentName: user.displayName,
        location,
        status: 'active',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error sending SOS:', error);
    } finally {
      setIsSending(false);
    }
  };

  const resolveAlert = async (id: string) => {
    try {
      await updateDoc(doc(db, 'medicalAlerts', id), { status: 'resolved' });
    } catch (error) {
      console.error('Error resolving alert:', error);
    }
  };

  const isMedicalStaff = user && (user.role === 'medical' || user.role === 'admin');

  return (
    <div className="space-y-6 max-w-4xl mx-auto w-full p-4">
      <div className="text-center space-y-4 mb-12">
        <h2 className="text-3xl font-bold flex items-center justify-center gap-2">
          <AlertCircle className="text-red-500" size={32} />
          Medical Emergency
        </h2>
        <p className="text-[#141414]/50 max-w-md mx-auto">
          One-click emergency alert. The medical department will be notified immediately with your location.
        </p>
      </div>

      {!isMedicalStaff && (
        <div className="flex justify-center py-8">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleSOS}
            disabled={isSending || !!lastAlert}
            className={`w-64 h-64 rounded-full flex flex-col items-center justify-center gap-4 text-white font-black text-4xl shadow-2xl transition-all relative overflow-hidden ${
              lastAlert ? 'bg-orange-500' : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {lastAlert ? (
              <>
                <Clock size={48} />
                <span>ALERTED</span>
                <span className="text-sm font-bold opacity-80">Help is on the way</span>
              </>
            ) : (
              <>
                <AlertCircle size={64} />
                <span>SOS</span>
                <span className="text-sm font-bold opacity-80">{isSending ? 'SENDING...' : 'TAP FOR HELP'}</span>
              </>
            )}
            {isSending && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 2 }}
                className="absolute inset-0 bg-white/20 rounded-full"
              />
            )}
          </motion.button>
        </div>
      )}

      {isMedicalStaff && (
        <div className="space-y-4">
          <h3 className="font-bold text-xl flex items-center gap-2">
            <Phone className="text-red-500" size={20} />
            Active Emergencies
          </h3>
          <div className="grid gap-4">
            {alerts.filter(a => a.status === 'active').map((alert) => (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-red-50 border border-red-200 p-6 rounded-2xl shadow-sm flex items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-red-600 text-white rounded-full flex items-center justify-center animate-pulse">
                    <AlertCircle size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-lg">{alert.studentName}</h4>
                    <div className="flex items-center gap-3 text-xs text-red-600 font-bold uppercase tracking-wider">
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        {alert.createdAt?.toDate ? alert.createdAt.toDate().toLocaleTimeString() : 'Just now'}
                      </span>
                      {alert.location && (
                        <a 
                          href={`https://www.google.com/maps?q=${alert.location.lat},${alert.location.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 hover:underline"
                        >
                          <MapPin size={12} />
                          View Location
                        </a>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => resolveAlert(alert.id)}
                  className="bg-red-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-red-700 transition-all flex items-center gap-2"
                >
                  <CheckCircle2 size={18} />
                  Mark Resolved
                </button>
              </motion.div>
            ))}
            {alerts.filter(a => a.status === 'active').length === 0 && (
              <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-[#141414]/20">
                <p className="text-[#141414]/40 font-medium">No active emergencies. All clear!</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="pt-12 border-t border-[#141414]/10">
        <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
          <Clock size={18} className="text-[#141414]/40" />
          Recent History
        </h3>
        <div className="grid gap-3">
          {alerts.filter(a => a.status === 'resolved').slice(0, 5).map((alert) => (
            <div key={alert.id} className="bg-white border border-[#141414]/5 p-4 rounded-xl flex items-center justify-between opacity-60">
              <div className="flex items-center gap-3">
                <User size={16} className="text-[#141414]/40" />
                <div>
                  <p className="text-sm font-bold">{alert.studentName}</p>
                  <p className="text-[10px] text-[#141414]/40 font-bold uppercase">Resolved at {alert.createdAt?.toDate ? alert.createdAt.toDate().toLocaleTimeString() : 'N/A'}</p>
                </div>
              </div>
              <CheckCircle2 size={16} className="text-emerald-500" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
