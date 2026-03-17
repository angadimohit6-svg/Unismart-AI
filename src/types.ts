export type Module = 
  | 'dashboard'
  | 'attendance' 
  | 'complaint_defense' 
  | 'transport' 
  | 'hostel' 
  | 'mess' 
  | 'events' 
  | 'placements' 
  | 'hackathon'
  | 'subjects'
  | 'medical'
  | 'chat';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'student' | 'admin' | 'medical';
  createdAt: any;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  department: string;
  authorUid: string;
  createdAt: any;
}

export interface MedicalAlert {
  id: string;
  studentUid: string;
  studentName: string;
  location?: { lat: number; lng: number };
  status: 'active' | 'resolved';
  createdAt: any;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  module?: Module;
}

export interface AttendanceData {
  totalClasses: number;
  attendedClasses: number;
  isDCPD?: boolean;
}

export interface HostelComplaint {
  roomNumber: string;
  block: string;
  issue: string;
}

export interface MessComplaint {
  type: 'hygiene' | 'taste' | 'quantity' | 'quality';
  description: string;
}
