import type { Timestamp } from 'firebase/firestore';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export enum AppointmentStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  RESCHEDULED = 'rescheduled',
  CANCELLATION_REQUESTED = 'cancellation_requested',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed',
}

export enum ContactMessageStatus {
  NEW = 'new',
  REVIEWED = 'reviewed',
  RESOLVED = 'resolved',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface OpeningHourEntry {
  day: string;
  hours: string;
}

export interface ClinicSettings {
  id: string;
  clinicName: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  emergencyPhone: string;
  email: string;
  address: string;
  googleMapsUrl: string;
  openingHours: OpeningHourEntry[];
  aboutHistory: string;
  mission: string;
  vision: string;
  values: string[];
  facilitiesHighlight: string;
  updatedAt?: Timestamp | Date | null;
}

export interface MedicalService {
  id: string;
  slug: string;
  title: string;
  shortSummary: string;
  description: string;
  category: string;
  highlights: string[];
  availability: string;
  consultationFee?: string;
  imageKey: string;
  featured: boolean;
  sortOrder: number;
  active: boolean;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface DoctorProfile {
  id: string;
  slug: string;
  fullName: string;
  specialty: string;
  departmentId: string;
  departmentName: string;
  qualifications: string;
  experienceYears: number;
  visitingHours: string;
  languages: string[];
  bio: string;
  consultationNote?: string;
  avatarKey: string;
  featured: boolean;
  active: boolean;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface Appointment {
  id: string;
  patientUid: string;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  departmentId: string;
  departmentName: string;
  doctorId: string;
  doctorName: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
  status: AppointmentStatus;
  adminNote: string;
  referenceCode: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface Testimonial {
  id: string;
  patientName: string;
  patientRole: string;
  department: string;
  quote: string;
  outcome?: string;
  approved: boolean;
  featured: boolean;
  authorUid: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface ContactMessage {
  id: string;
  senderUid: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface UserAccount {
  uid: string;
  displayName: string;
  role: 'patient' | 'admin';
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface UserPrivateProfile {
  uid: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  emergencyContact?: string;
  bloodGroup?: string;
  allergies?: string;
  updatedAt?: Timestamp | Date | null;
}

export type AppPage =
  | 'home'
  | 'about'
  | 'services'
  | 'service-detail'
  | 'doctors'
  | 'doctor-detail'
  | 'book'
  | 'portal'
  | 'admin'
  | 'contact';

/**
 * Validation constants strictly synchronized with firebase-blueprint.json
 */
export const FIELD_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  SLUG_MAX: 80,
  NAME_MAX: 120,
  PHONE_MAX: 30,
  EMAIL_MAX: 150,
  SHORT_SUMMARY_MAX: 240,
  DESCRIPTION_MAX: 2000,
  BIO_MAX: 1500,
  NOTES_MAX: 1000,
  ADMIN_NOTE_MAX: 500,
  QUOTE_MAX: 600,
  OUTCOME_MAX: 200,
  ADDRESS_MAX: 250,
  ALLERGIES_MAX: 300,
} as const;
