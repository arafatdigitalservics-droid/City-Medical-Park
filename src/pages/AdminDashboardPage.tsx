import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarCheck,
  Check,
  Database,
  Edit3,
  LayoutDashboard,
  Mail,
  MessageSquareQuote,
  Plus,
  RefreshCw,
  Settings,
  ShieldAlert,
  Stethoscope,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { BOOTSTRAPPED_ADMIN_EMAIL, db, handleFirestoreError } from '../firebase';
import { useClinic } from '../contexts/ClinicContext';
import {
  Appointment,
  AppointmentStatus,
  ClinicSettings,
  ContactMessage,
  ContactMessageStatus,
  DoctorProfile,
  FIELD_LIMITS,
  MedicalService,
  OperationType,
  Testimonial,
  UserAccount,
  UserPrivateProfile,
} from '../types';
import { StatusLabel } from '../components/StatusLabel';
import { seedDefaultClinicData } from '../utils/seedClinicData';
import { VERIFIED_CLINIC_SETTINGS } from '../data/defaultClinicData';

type AdminTab =
  | 'overview'
  | 'appointments'
  | 'doctors'
  | 'services'
  | 'patients'
  | 'testimonials'
  | 'messages'
  | 'settings';

const SERVICE_IMAGE_KEYS = [
  { value: 'general-medicine', label: 'Primary Care Graphic' },
  { value: 'cardiology', label: 'Cardiology Suite Photo' },
  { value: 'dental', label: 'Dental Care Suite Photo' },
  { value: 'diagnostics', label: 'Diagnostic & Lab Photo' },
  { value: 'pediatrics', label: 'Pediatrics Graphic' },
  { value: 'gynecology', label: 'Women’s Health Graphic' },
  { value: 'orthopedics', label: 'Orthopedics Graphic' },
  { value: 'emergency', label: 'Urgent Care Graphic' },
  { value: 'consultations', label: 'Consultations Graphic' },
];

const DOCTOR_AVATAR_KEYS = [
  { value: 'doctor-1', label: 'Physician Portrait 1' },
  { value: 'doctor-2', label: 'Physician Portrait 2' },
  { value: 'svg-dental', label: 'Clinical Monogram (Dental)' },
  { value: 'svg-pediatrics', label: 'Clinical Monogram (Pediatrics)' },
  { value: 'svg-gynecology', label: 'Clinical Monogram (Gynecology)' },
  { value: 'svg-orthopedics', label: 'Clinical Monogram (Orthopedics)' },
];

export const AdminDashboardPage: React.FC = () => {
  const {
    authReady,
    user,
    isAdmin,
    signingIn,
    signInWithGoogle,
    signOutUser,
    clinicSettings,
    services,
    doctors,
    isDatabaseSeeded,
    refreshPublicData,
  } = useClinic();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<UserAccount[]>([]);
  const [allTestimonials, setAllTestimonials] = useState<Testimonial[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);

  // Appointment filter & modal
  const [aptFilter, setAptFilter] = useState<string>('all');
  const [aptSearch, setAptSearch] = useState('');
  const [editingApt, setEditingApt] = useState<Appointment | null>(null);
  const [aptEditStatus, setAptEditStatus] = useState<AppointmentStatus>(AppointmentStatus.APPROVED);
  const [aptEditDate, setAptEditDate] = useState('');
  const [aptEditTime, setAptEditTime] = useState('');
  const [aptEditDoctorId, setAptEditDoctorId] = useState('any');
  const [aptEditNote, setAptEditNote] = useState('');

  // Doctor modal
  const [doctorModalOpen, setDoctorModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<DoctorProfile | null>(null);
  const [docForm, setDocForm] = useState({
    fullName: '',
    specialty: '',
    departmentId: services[0]?.id || 'general-medicine',
    qualifications: '',
    experienceYears: 5,
    visitingHours: 'Sat – Wed · 09:00 AM – 05:00 PM',
    languages: 'English, Arabic',
    bio: '',
    consultationNote: '',
    avatarKey: 'svg-dental',
    featured: true,
    active: true,
  });

  // Service modal
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<MedicalService | null>(null);
  const [svcForm, setSvcForm] = useState({
    title: '',
    category: 'Primary Care',
    shortSummary: '',
    description: '',
    highlights: '',
    availability: 'Sat – Thu · 08:00 AM – 09:00 PM',
    consultationFee: 'Specialist Consultation',
    imageKey: 'general-medicine',
    sortOrder: 10,
    featured: false,
    active: true,
  });

  // Patient private profile drawer
  const [selectedPatient, setSelectedPatient] = useState<UserAccount | null>(null);
  const [selectedPatientPrivate, setSelectedPatientPrivate] =
    useState<UserPrivateProfile | null>(null);

  // Settings form
  const [settingsForm, setSettingsForm] = useState<ClinicSettings>(clinicSettings);
  const [valuesText, setValuesText] = useState(clinicSettings.values.join('\n'));
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  useEffect(() => {
    setSettingsForm(clinicSettings);
    setValuesText(clinicSettings.values.join('\n'));
  }, [clinicSettings]);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadAdminCollections = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    setLoadingAdminData(true);
    try {
      const [aptSnap, usersSnap, testSnap, msgSnap] = await Promise.all([
        getDocs(query(collection(db, 'appointments'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'testimonials'), limit(50))),
        getDocs(query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc'), limit(100))),
      ]);

      setAppointments(
        aptSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Appointment, 'id'>) }))
      );
      setPatients(usersSnap.docs.map((d) => d.data() as UserAccount));
      setAllTestimonials(
        testSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Testimonial, 'id'>) }))
      );
      setMessages(
        msgSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admin-collections');
    } finally {
      setLoadingAdminData(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    void loadAdminCollections();
  }, [loadAdminCollections]);

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      await seedDefaultClinicData();
      await Promise.all([refreshPublicData(), loadAdminCollections()]);
      showNotice('Clinic settings, 9 services, 6 doctors, and testimonials synced to Firestore.');
    } finally {
      setSeeding(false);
    }
  };

  // Analytics derived solely from real Firestore data
  const stats = useMemo(() => {
    const pending = appointments.filter((a) => a.status === AppointmentStatus.PENDING).length;
    const approved = appointments.filter(
      (a) => a.status === AppointmentStatus.APPROVED || a.status === AppointmentStatus.RESCHEDULED
    ).length;
    const cancellationReq = appointments.filter(
      (a) => a.status === AppointmentStatus.CANCELLATION_REQUESTED
    ).length;
    const newMsgs = messages.filter((m) => m.status === ContactMessageStatus.NEW).length;

    const deptCounts: Record<string, number> = {};
    appointments.forEach((a) => {
      deptCounts[a.departmentName] = (deptCounts[a.departmentName] || 0) + 1;
    });
    const departmentBreakdown = Object.entries(deptCounts).sort((a, b) => b[1] - a[1]);

    return {
      totalAppointments: appointments.length,
      pending,
      approved,
      cancellationReq,
      activeDoctors: doctors.filter((d) => d.active).length,
      activeServices: services.filter((s) => s.active).length,
      totalPatients: patients.length,
      newMsgs,
      departmentBreakdown,
    };
  }, [appointments, doctors, services, patients, messages]);

  const filteredAppointments = useMemo(() => {
    const q = aptSearch.trim().toLowerCase();
    return appointments.filter((a) => {
      const matchesStatus = aptFilter === 'all' || a.status === aptFilter;
      const matchesQ =
        !q ||
        a.patientName.toLowerCase().includes(q) ||
        a.referenceCode.toLowerCase().includes(q) ||
        a.departmentName.toLowerCase().includes(q) ||
        a.doctorName.toLowerCase().includes(q);
      return matchesStatus && matchesQ;
    });
  }, [appointments, aptFilter, aptSearch]);

  const openEditAppointment = (apt: Appointment) => {
    setEditingApt(apt);
    setAptEditStatus(apt.status);
    setAptEditDate(apt.preferredDate);
    setAptEditTime(apt.preferredTime);
    setAptEditDoctorId(apt.doctorId);
    setAptEditNote(apt.adminNote || '');
  };

  const handleSaveAppointmentUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApt) return;
    const selectedDoc = doctors.find((d) => d.id === aptEditDoctorId);
    const resolvedDocId = selectedDoc ? selectedDoc.id : 'any';
    const resolvedDocName = selectedDoc ? selectedDoc.fullName : 'Any Available Specialist';
    try {
      await updateDoc(doc(db, 'appointments', editingApt.id), {
        status: aptEditStatus,
        preferredDate: aptEditDate,
        preferredTime: aptEditTime,
        doctorId: resolvedDocId,
        doctorName: resolvedDocName,
        adminNote: aptEditNote.trim().slice(0, FIELD_LIMITS.ADMIN_NOTE_MAX),
        updatedAt: serverTimestamp(),
      });
      setEditingApt(null);
      await loadAdminCollections();
      showNotice(`Appointment ${editingApt.referenceCode} updated.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `appointments/${editingApt.id}`);
    }
  };

  const handleQuickAppointmentStatus = async (apt: Appointment, status: AppointmentStatus) => {
    try {
      await updateDoc(doc(db, 'appointments', apt.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      await loadAdminCollections();
      showNotice(`Appointment ${apt.referenceCode} marked ${status}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `appointments/${apt.id}`);
    }
  };

  // Doctor CRUD
  const openDoctorModal = (doctor?: DoctorProfile) => {
    if (doctor) {
      setEditingDoctor(doctor);
      setDocForm({
        fullName: doctor.fullName,
        specialty: doctor.specialty,
        departmentId: doctor.departmentId,
        qualifications: doctor.qualifications,
        experienceYears: doctor.experienceYears,
        visitingHours: doctor.visitingHours,
        languages: doctor.languages.join(', '),
        bio: doctor.bio,
        consultationNote: doctor.consultationNote || '',
        avatarKey: doctor.avatarKey,
        featured: doctor.featured,
        active: doctor.active,
      });
    } else {
      setEditingDoctor(null);
      setDocForm({
        fullName: '',
        specialty: '',
        departmentId: services[0]?.id || 'general-medicine',
        qualifications: '',
        experienceYears: 5,
        visitingHours: 'Sat – Wed · 09:00 AM – 05:00 PM',
        languages: 'English, Arabic',
        bio: '',
        consultationNote: '',
        avatarKey: 'svg-dental',
        featured: true,
        active: true,
      });
    }
    setDoctorModalOpen(true);
  };

  const handleSaveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDatabaseSeeded) {
      await seedDefaultClinicData();
    }
    const dept = services.find((s) => s.id === docForm.departmentId) || services[0];
    const slugBase = docForm.fullName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 60);
    const id = editingDoctor ? editingDoctor.id : `${slugBase || 'doctor'}-${Date.now().toString(36)}`;
    const languages = docForm.languages
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 8);

    const payload = {
      slug: editingDoctor ? editingDoctor.slug : id.slice(0, 80),
      fullName: docForm.fullName.trim().slice(0, FIELD_LIMITS.NAME_MAX),
      specialty: docForm.specialty.trim().slice(0, FIELD_LIMITS.NAME_MAX),
      departmentId: dept.id,
      departmentName: dept.title.slice(0, FIELD_LIMITS.NAME_MAX),
      qualifications: docForm.qualifications.trim().slice(0, 250),
      experienceYears: Math.max(0, Math.min(80, Number(docForm.experienceYears) || 0)),
      visitingHours: docForm.visitingHours.trim().slice(0, 160),
      languages,
      bio: docForm.bio.trim().slice(0, FIELD_LIMITS.BIO_MAX),
      consultationNote: docForm.consultationNote.trim().slice(0, 300),
      avatarKey: docForm.avatarKey.trim().slice(0, 200),
      featured: docForm.featured,
      active: docForm.active,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingDoctor) {
        await updateDoc(doc(db, 'doctors', editingDoctor.id), payload);
      } else {
        await setDoc(doc(db, 'doctors', id), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setDoctorModalOpen(false);
      await refreshPublicData();
      showNotice(`Saved ${payload.fullName}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `doctors/${id}`);
    }
  };

  const handleDeleteDoctor = async (doctor: DoctorProfile) => {
    try {
      await deleteDoc(doc(db, 'doctors', doctor.id));
      await refreshPublicData();
      showNotice(`Removed ${doctor.fullName}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `doctors/${doctor.id}`);
    }
  };

  // Service CRUD
  const openServiceModal = (service?: MedicalService) => {
    if (service) {
      setEditingService(service);
      setSvcForm({
        title: service.title,
        category: service.category,
        shortSummary: service.shortSummary,
        description: service.description,
        highlights: service.highlights.join('\n'),
        availability: service.availability,
        consultationFee: service.consultationFee || '',
        imageKey: service.imageKey,
        sortOrder: service.sortOrder,
        featured: service.featured,
        active: service.active,
      });
    } else {
      setEditingService(null);
      setSvcForm({
        title: '',
        category: 'Specialist Care',
        shortSummary: '',
        description: '',
        highlights: '',
        availability: 'Sat – Thu · 09:00 AM – 08:00 PM',
        consultationFee: 'Specialist Consultation',
        imageKey: 'consultations',
        sortOrder: services.length + 1,
        featured: false,
        active: true,
      });
    }
    setServiceModalOpen(true);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDatabaseSeeded) {
      await seedDefaultClinicData();
    }
    const slugBase = svcForm.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 60);
    const id = editingService ? editingService.id : `${slugBase || 'service'}-${Date.now().toString(36)}`;
    const highlights = svcForm.highlights
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 10);

    const payload = {
      slug: editingService ? editingService.slug : id.slice(0, 80),
      title: svcForm.title.trim().slice(0, FIELD_LIMITS.NAME_MAX),
      category: svcForm.category.trim().slice(0, 80),
      shortSummary: svcForm.shortSummary.trim().slice(0, FIELD_LIMITS.SHORT_SUMMARY_MAX),
      description: svcForm.description.trim().slice(0, FIELD_LIMITS.DESCRIPTION_MAX),
      highlights,
      availability: svcForm.availability.trim().slice(0, 100),
      consultationFee: svcForm.consultationFee.trim().slice(0, 60),
      imageKey: svcForm.imageKey.trim().slice(0, 200),
      sortOrder: Math.max(0, Math.min(1000, Number(svcForm.sortOrder) || 1)),
      featured: svcForm.featured,
      active: svcForm.active,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingService) {
        await updateDoc(doc(db, 'services', editingService.id), payload);
      } else {
        await setDoc(doc(db, 'services', id), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setServiceModalOpen(false);
      await refreshPublicData();
      showNotice(`Saved ${payload.title}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `services/${id}`);
    }
  };

  const handleDeleteService = async (service: MedicalService) => {
    try {
      await deleteDoc(doc(db, 'services', service.id));
      await refreshPublicData();
      showNotice(`Deleted ${service.title}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `services/${service.id}`);
    }
  };

  // Patient Private Profile Viewer
  const handleInspectPatient = async (patient: UserAccount) => {
    setSelectedPatient(patient);
    setSelectedPatientPrivate(null);
    try {
      const snap = await getDoc(doc(db, 'users', patient.uid, 'private', 'profile'));
      if (snap.exists()) {
        setSelectedPatientPrivate(snap.data() as UserPrivateProfile);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${patient.uid}/private/profile`);
    }
  };

  // Testimonials Moderation
  const handleToggleTestimonial = async (
    t: Testimonial,
    field: 'approved' | 'featured'
  ) => {
    try {
      await updateDoc(doc(db, 'testimonials', t.id), {
        [field]: !t[field],
        updatedAt: serverTimestamp(),
      });
      await Promise.all([loadAdminCollections(), refreshPublicData()]);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `testimonials/${t.id}`);
    }
  };

  const handleDeleteTestimonial = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'testimonials', id));
      await Promise.all([loadAdminCollections(), refreshPublicData()]);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `testimonials/${id}`);
    }
  };

  // Contact Message Status
  const handleMessageStatus = async (msg: ContactMessage, status: ContactMessageStatus) => {
    try {
      await updateDoc(doc(db, 'contactMessages', msg.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      await loadAdminCollections();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `contactMessages/${msg.id}`);
    }
  };

  // Save Clinic Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);

    const cleanName = settingsForm.clinicName.trim().slice(0, 120);
    const cleanPhone = settingsForm.phone.trim().slice(0, 40);
    const cleanWhatsapp = settingsForm.whatsapp.trim().slice(0, 40);
    const cleanEmergencyPhone = settingsForm.emergencyPhone.trim().slice(0, 40);
    const cleanEmail = settingsForm.email.trim().slice(0, 150);
    const cleanAddress = settingsForm.address.trim().slice(0, 300);
    const cleanMapsUrl = settingsForm.googleMapsUrl.trim().slice(0, 300);

    if (!cleanName || !cleanPhone || !cleanAddress) {
      setSettingsError('Clinic name, phone number, and address are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setSettingsError('Please enter a valid contact & notification email address.');
      return;
    }
    if (!/^https?:\/\/.+/.test(cleanMapsUrl)) {
      setSettingsError('Google Maps link must start with https:// or http://.');
      return;
    }

    setSavingSettings(true);
    try {
      const values = valuesText
        .split('\n')
        .map((v) => v.trim())
        .filter(Boolean)
        .slice(0, 8);
      await setDoc(doc(db, 'clinicSettings', 'main'), {
        clinicName: cleanName,
        tagline: settingsForm.tagline.trim().slice(0, 200),
        phone: cleanPhone,
        whatsapp: cleanWhatsapp,
        emergencyPhone: cleanEmergencyPhone,
        email: cleanEmail,
        address: cleanAddress,
        googleMapsUrl: cleanMapsUrl,
        openingHours: settingsForm.openingHours.slice(0, 10),
        aboutHistory: settingsForm.aboutHistory.trim().slice(0, 2000),
        mission: settingsForm.mission.trim().slice(0, 800),
        vision: settingsForm.vision.trim().slice(0, 800),
        values,
        facilitiesHighlight: settingsForm.facilitiesHighlight.trim().slice(0, 1200),
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
      showNotice('Website contact info, settings, and opening hours updated across all pages.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'clinicSettings/main');
    } finally {
      setSavingSettings(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-[70vh] bg-slate-50 flex items-center justify-center p-8">
        <p className="text-sm text-slate-600">Verifying administrator credentials...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8">
          <div className="w-11 h-11 rounded-lg bg-slate-900 text-white flex items-center justify-center mb-5">
            <LayoutDashboard className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Clinic Admin Console
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Sign in with an authorized clinic administrator Google account to manage appointments,
            doctors, medical services, patient records, and website settings.
          </p>
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="mt-6 w-full py-3 px-4 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-60"
          >
            {signingIn ? 'Signing in...' : 'Sign in as Administrator'}
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex items-center gap-3 text-amber-700 mb-3">
            <ShieldAlert className="w-6 h-6 shrink-0" />
            <h1 className="font-display text-xl font-bold text-slate-900">
              Administrator Access Required
            </h1>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Signed in as <span className="font-medium text-slate-900">{user.email}</span>. This
            account has patient portal permissions only. Clinic administration is restricted to
            authorized clinic accounts ({BOOTSTRAPPED_ADMIN_EMAIL}).
          </p>
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
            >
              Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sidebarItems: { id: AdminTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'overview', label: 'Analytics Overview', Icon: BarChart3 },
    { id: 'appointments', label: 'Appointments', Icon: CalendarCheck },
    { id: 'doctors', label: 'Doctors Directory', Icon: Stethoscope },
    { id: 'services', label: 'Medical Services', Icon: Building2 },
    { id: 'patients', label: 'Patients', Icon: Users },
    { id: 'testimonials', label: 'Testimonials', Icon: MessageSquareQuote },
    { id: 'messages', label: 'Contact Inbox', Icon: Mail },
    { id: 'settings', label: 'Clinic Settings', Icon: Settings },
  ];

  return (
    <div className="bg-slate-50 min-h-[82vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Top Breadcrumb Bar */}
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              City Medical Park / Admin Console /{' '}
              <span className="text-slate-900 font-medium capitalize">{activeTab}</span>
            </p>
            <h1 className="font-display text-xl font-bold text-slate-900 mt-0.5">
              Clinic Operations &amp; Content Management
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void Promise.all([loadAdminCollections(), refreshPublicData()])}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 bg-white text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`} />
              Refresh Data
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="px-3.5 py-2 border border-slate-300 bg-white text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Sign Out
            </button>
          </div>
        </div>

        {toast && (
          <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-3 text-sm flex items-center justify-between">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {!isDatabaseSeeded && (
          <div className="mb-6 bg-sky-50 border border-sky-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-display text-sm font-semibold text-slate-900">
                  Initialize Clinic Database Catalog
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Push the verified clinic settings, 9 medical departments, 6 specialist profiles,
                  and initial testimonials into Firestore so every edit persists dynamically.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedDatabase()}
              className="px-4 py-2.5 bg-sky-700 text-white text-xs font-semibold rounded-lg hover:bg-sky-800 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {seeding ? 'Syncing...' : 'Sync Default Catalog'}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar Navigation (240px–280px equivalent) */}
          <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-3 space-y-1">
            {sidebarItems.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === id
                    ? 'bg-sky-50 text-sky-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </span>
                {id === 'appointments' && stats.pending > 0 && (
                  <span className="font-mono tabular-nums text-xs font-semibold text-amber-700">
                    {stats.pending}
                  </span>
                )}
                {id === 'messages' && stats.newMsgs > 0 && (
                  <span className="font-mono tabular-nums text-xs font-semibold text-sky-700">
                    {stats.newMsgs}
                  </span>
                )}
              </button>
            ))}
          </aside>

          {/* Main Admin Viewport */}
          <main className="lg:col-span-9 space-y-6">
            {/* TAB: OVERVIEW */}
            {activeTab === 'overview' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs text-slate-500">Total Appointments</p>
                    <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
                      {stats.totalAppointments}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs text-slate-500">Pending Review</p>
                    <p className="font-mono tabular-nums text-2xl font-bold text-amber-700 mt-1">
                      {stats.pending}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs text-slate-500">Active Doctors</p>
                    <p className="font-mono tabular-nums text-2xl font-bold text-sky-700 mt-1">
                      {stats.activeDoctors}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs text-slate-500">Registered Patients</p>
                    <p className="font-mono tabular-nums text-2xl font-bold text-teal-700 mt-1">
                      {stats.totalPatients}
                    </p>
                  </div>
                </div>

                {/* Department Demand Breakdown */}
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h2 className="font-display text-base font-semibold text-slate-900 mb-4">
                    Appointments by Medical Department
                  </h2>
                  {stats.departmentBreakdown.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Department distribution will appear here once patients submit appointments.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {stats.departmentBreakdown.map(([dept, count]) => {
                        const pct = Math.round((count / Math.max(1, stats.totalAppointments)) * 100);
                        return (
                          <div key={dept}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-medium text-slate-800">{dept}</span>
                              <span className="font-mono tabular-nums text-slate-600">
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-sky-700 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Pending Queue Preview */}
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      Recent Appointment Requests
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('appointments')}
                      className="text-xs font-semibold text-sky-700 hover:underline"
                    >
                      Manage All
                    </button>
                  </div>
                  {appointments.length === 0 ? (
                    <p className="text-sm text-slate-500">No appointment records yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {appointments.slice(0, 5).map((apt) => (
                        <div
                          key={apt.id}
                          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {apt.patientName} ·{' '}
                              <span className="font-normal text-slate-600">
                                {apt.departmentName}
                              </span>
                            </p>
                            <p className="text-xs font-mono tabular-nums text-slate-500">
                              {apt.referenceCode} · {apt.preferredDate} {apt.preferredTime}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <StatusLabel status={apt.status} />
                            <button
                              type="button"
                              onClick={() => openEditAppointment(apt)}
                              className="px-3 py-1.5 border border-slate-200 text-xs font-medium rounded-lg hover:bg-slate-50"
                            >
                              Review
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB: APPOINTMENTS */}
            {activeTab === 'appointments' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
                    {[
                      { key: 'all', label: 'All' },
                      { key: AppointmentStatus.PENDING, label: 'Pending' },
                      { key: AppointmentStatus.APPROVED, label: 'Approved' },
                      { key: AppointmentStatus.RESCHEDULED, label: 'Rescheduled' },
                      { key: AppointmentStatus.CANCELLATION_REQUESTED, label: 'Cancel Req' },
                      { key: AppointmentStatus.COMPLETED, label: 'Completed' },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setAptFilter(tab.key)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                          aptFilter === tab.key
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="search"
                    value={aptSearch}
                    onChange={(e) => setAptSearch(e.target.value)}
                    placeholder="Search patient, ref code, doctor..."
                    className="px-3.5 py-2 border border-slate-300 rounded-lg text-xs w-full md:w-64 focus:outline-none focus:border-sky-600"
                  />
                </div>

                {filteredAppointments.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    No appointments match the current filter.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                          <th className="py-2.5 pr-3">Patient</th>
                          <th className="py-2.5 pr-3">Department &amp; Doctor</th>
                          <th className="py-2.5 pr-3">Requested Slot</th>
                          <th className="py-2.5 pr-3">Status</th>
                          <th className="py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredAppointments.map((apt) => (
                          <tr key={apt.id} className="hover:bg-slate-50/70">
                            <td className="py-3 pr-3">
                              <p className="font-medium text-slate-900">{apt.patientName}</p>
                              <p className="text-xs font-mono tabular-nums text-slate-500">
                                {apt.patientPhone} · {apt.referenceCode}
                              </p>
                            </td>
                            <td className="py-3 pr-3">
                              <p className="text-slate-900">{apt.departmentName}</p>
                              <p className="text-xs text-slate-500">{apt.doctorName}</p>
                            </td>
                            <td className="py-3 pr-3 font-mono tabular-nums text-xs text-slate-700">
                              {apt.preferredDate} · {apt.preferredTime}
                            </td>
                            <td className="py-3 pr-3">
                              <StatusLabel status={apt.status} />
                            </td>
                            <td className="py-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {apt.status === AppointmentStatus.PENDING && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleQuickAppointmentStatus(
                                        apt,
                                        AppointmentStatus.APPROVED
                                      )
                                    }
                                    className="px-2.5 py-1 bg-emerald-700 text-white text-xs font-medium rounded hover:bg-emerald-800"
                                  >
                                    Approve
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openEditAppointment(apt)}
                                  className="px-2.5 py-1 border border-slate-300 text-slate-700 text-xs font-medium rounded hover:bg-slate-50"
                                >
                                  Manage
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB: DOCTORS */}
            {activeTab === 'doctors' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      Doctors Directory Management
                    </h2>
                    <p className="text-xs text-slate-500">
                      Changes publish immediately to the Doctors Directory and Booking selectors.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openDoctorModal()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-700 text-white text-xs font-semibold rounded-lg hover:bg-sky-800"
                  >
                    <Plus className="w-4 h-4" />
                    Add Doctor
                  </button>
                </div>

                <div className="divide-y divide-slate-200">
                  {doctors.map((docItem) => (
                    <div
                      key={docItem.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-display text-base font-semibold text-slate-900">
                            {docItem.fullName}
                          </p>
                          <span className="text-xs text-slate-500">
                            · {docItem.active ? 'Active' : 'Hidden'}
                          </span>
                        </div>
                        <p className="text-xs text-sky-800 mt-0.5">
                          {docItem.departmentName} · {docItem.qualifications}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-slate-500 mt-1">
                          {docItem.visitingHours}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openDoctorModal(docItem)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-xs font-medium rounded-lg hover:bg-slate-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteDoctor(docItem)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-red-200 text-red-700 text-xs font-medium rounded-lg hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: SERVICES */}
            {activeTab === 'services' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      Medical Departments &amp; Services
                    </h2>
                    <p className="text-xs text-slate-500">
                      Add, edit, or reorder medical services displayed on the website.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openServiceModal()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-700 text-white text-xs font-semibold rounded-lg hover:bg-sky-800"
                  >
                    <Plus className="w-4 h-4" />
                    Add Service
                  </button>
                </div>

                <div className="divide-y divide-slate-200">
                  {services.map((svc) => (
                    <div
                      key={svc.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="max-w-xl">
                        <p className="font-display text-base font-semibold text-slate-900">
                          {svc.title}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            · {svc.category} · {svc.active ? 'Active' : 'Hidden'}
                          </span>
                        </p>
                        <p className="text-xs text-slate-600 mt-1">{svc.shortSummary}</p>
                        <p className="text-xs font-mono tabular-nums text-slate-500 mt-1">
                          {svc.availability}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openServiceModal(svc)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-xs font-medium rounded-lg hover:bg-slate-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteService(svc)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-red-200 text-red-700 text-xs font-medium rounded-lg hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: PATIENTS */}
            {activeTab === 'patients' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Registered Patients Directory
                </h2>
                {patients.length === 0 ? (
                  <p className="text-sm text-slate-500">No registered user accounts yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                          <th className="py-2.5 pr-4">Name</th>
                          <th className="py-2.5 pr-4">Role</th>
                          <th className="py-2.5 pr-4">Appointments</th>
                          <th className="py-2.5 text-right">Intake Record</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {patients.map((p) => {
                          const count = appointments.filter((a) => a.patientUid === p.uid).length;
                          return (
                            <tr key={p.uid}>
                              <td className="py-3 pr-4 font-medium text-slate-900">
                                {p.displayName}
                              </td>
                              <td className="py-3 pr-4 text-xs text-slate-600 capitalize">
                                {p.role}
                              </td>
                              <td className="py-3 pr-4 font-mono tabular-nums text-xs text-slate-700">
                                {count}
                              </td>
                              <td className="py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => void handleInspectPatient(p)}
                                  className="px-3 py-1.5 border border-slate-300 text-xs font-medium rounded-lg hover:bg-slate-50"
                                >
                                  View Intake Info
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB: TESTIMONIALS */}
            {activeTab === 'testimonials' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Testimonials &amp; Patient Feedback Moderation
                </h2>
                {allTestimonials.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No testimonials in Firestore yet. Sync the default catalog or wait for patient
                    submissions.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {allTestimonials.map((t) => (
                      <div
                        key={t.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                      >
                        <div>
                          <p className="font-display text-sm font-semibold text-slate-900">
                            {t.patientName} ·{' '}
                            <span className="font-normal text-slate-500">
                              {t.department} · {t.approved ? 'Published' : 'Pending Approval'}
                            </span>
                          </p>
                          <p className="text-sm text-slate-700 mt-1">“{t.quote}”</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleToggleTestimonial(t, 'approved')}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                              t.approved
                                ? 'border border-slate-300 text-slate-700 hover:bg-slate-50'
                                : 'bg-emerald-700 text-white hover:bg-emerald-800'
                            }`}
                          >
                            {t.approved ? 'Unpublish' : 'Approve & Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteTestimonial(t.id)}
                            className="px-3 py-1.5 border border-red-200 text-red-700 text-xs font-medium rounded-lg hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: MESSAGES */}
            {activeTab === 'messages' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Contact Messages Inbox
                </h2>
                {messages.length === 0 ? (
                  <p className="text-sm text-slate-500">No visitor inquiries received yet.</p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {messages.map((m) => (
                      <div key={m.id} className="py-4 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <p className="font-display text-sm font-semibold text-slate-900">
                              {m.subject}
                            </p>
                            <p className="text-xs text-slate-500">
                              {m.name} · {m.email} {m.phone ? `· ${m.phone}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <a
                              href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(
                                `Re: ${m.subject}`
                              )}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50"
                            >
                              <Mail className="w-3.5 h-3.5 text-sky-700" />
                              Reply
                            </a>
                            <select
                              value={m.status}
                              onChange={(e) =>
                                void handleMessageStatus(
                                  m,
                                  e.target.value as ContactMessageStatus
                                )
                              }
                              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                            >
                              <option value={ContactMessageStatus.NEW}>New</option>
                              <option value={ContactMessageStatus.REVIEWED}>Reviewed</option>
                              <option value={ContactMessageStatus.RESOLVED}>Resolved</option>
                            </select>
                          </div>
                        </div>
                        <p className="text-sm text-slate-700 bg-slate-50 border border-slate-100 rounded-lg p-3">
                          {m.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: SETTINGS */}
            {activeTab === 'settings' && (
              <form
                onSubmit={handleSaveSettings}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      Contact Information, Website Settings &amp; Opening Hours
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Changes publish immediately to the Homepage, Contact page, Footer, and inquiry
                      email notifications.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsError(null);
                      setSettingsForm((prev) => ({
                        ...prev,
                        clinicName: VERIFIED_CLINIC_SETTINGS.clinicName,
                        phone: VERIFIED_CLINIC_SETTINGS.phone,
                        whatsapp: VERIFIED_CLINIC_SETTINGS.whatsapp,
                        emergencyPhone: VERIFIED_CLINIC_SETTINGS.emergencyPhone,
                        email: VERIFIED_CLINIC_SETTINGS.email,
                        address: VERIFIED_CLINIC_SETTINGS.address,
                        googleMapsUrl: VERIFIED_CLINIC_SETTINGS.googleMapsUrl,
                      }));
                    }}
                    className="px-3 py-1.5 border border-slate-300 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Restore Verified Contact Info
                  </button>
                </div>

                {settingsError && (
                  <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-xs">
                    {settingsError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Clinic Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={settingsForm.clinicName}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, clinicName: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tagline
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={settingsForm.tagline}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, tagline: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={settingsForm.phone}
                      onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      WhatsApp Number *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={settingsForm.whatsapp}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, whatsapp: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Emergency Phone *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={settingsForm.emergencyPhone}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, emergencyPhone: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Contact &amp; Notification Email *
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={150}
                      value={settingsForm.email}
                      onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Verified Address *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={300}
                      value={settingsForm.address}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, address: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Google Maps Link *
                    </label>
                    <input
                      type="url"
                      required
                      maxLength={300}
                      value={settingsForm.googleMapsUrl}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, googleMapsUrl: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                {/* Editable Opening Hours */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-700">
                      Opening Hours Rows
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsForm({
                          ...settingsForm,
                          openingHours: [
                            ...settingsForm.openingHours,
                            { day: 'New Schedule', hours: '08:00 AM – 08:00 PM' },
                          ],
                        })
                      }
                      className="text-xs font-medium text-sky-700 hover:underline"
                    >
                      + Add Row
                    </button>
                  </div>
                  <div className="space-y-2">
                    {settingsForm.openingHours.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={row.day}
                          onChange={(e) => {
                            const updated = [...settingsForm.openingHours];
                            updated[idx] = { ...row, day: e.target.value };
                            setSettingsForm({ ...settingsForm, openingHours: updated });
                          }}
                          className="col-span-5 px-3 py-2 border border-slate-300 rounded-lg text-xs"
                        />
                        <input
                          type="text"
                          value={row.hours}
                          onChange={(e) => {
                            const updated = [...settingsForm.openingHours];
                            updated[idx] = { ...row, hours: e.target.value };
                            setSettingsForm({ ...settingsForm, openingHours: updated });
                          }}
                          className="col-span-6 px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setSettingsForm({
                              ...settingsForm,
                              openingHours: settingsForm.openingHours.filter((_, i) => i !== idx),
                            })
                          }
                          className="col-span-1 text-red-600 hover:text-red-800 flex justify-center"
                          aria-label="Remove opening hours row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      About History
                    </label>
                    <textarea
                      rows={3}
                      value={settingsForm.aboutHistory}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, aboutHistory: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mission Statement
                      </label>
                      <textarea
                        rows={3}
                        value={settingsForm.mission}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, mission: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Vision Statement
                      </label>
                      <textarea
                        rows={3}
                        value={settingsForm.vision}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, vision: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Core Values (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={valuesText}
                      onChange={(e) => setValuesText(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Facilities &amp; Technology Description
                    </label>
                    <textarea
                      rows={3}
                      value={settingsForm.facilitiesHighlight}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, facilitiesHighlight: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-sky-700 text-white text-sm font-semibold rounded-lg hover:bg-sky-800 disabled:opacity-60"
                  >
                    <Check className="w-4 h-4" />
                    {savingSettings ? 'Saving Settings...' : 'Save Website Settings'}
                  </button>
                </div>
              </form>
            )}
          </main>
        </div>
      </div>

      {/* MODAL: Edit / Reschedule Appointment */}
      {editingApt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAppointmentUpdate}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Manage Appointment · {editingApt.referenceCode}
              </h3>
              <button type="button" onClick={() => setEditingApt(null)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Patient: <span className="font-medium text-slate-900">{editingApt.patientName}</span> (
              {editingApt.patientPhone})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={aptEditStatus}
                  onChange={(e) => setAptEditStatus(e.target.value as AppointmentStatus)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value={AppointmentStatus.PENDING}>Pending</option>
                  <option value={AppointmentStatus.APPROVED}>Approved</option>
                  <option value={AppointmentStatus.RESCHEDULED}>Rescheduled</option>
                  <option value={AppointmentStatus.COMPLETED}>Completed</option>
                  <option value={AppointmentStatus.CANCELLED}>Cancelled</option>
                  <option value={AppointmentStatus.REJECTED}>Declined</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assigned Doctor
                </label>
                <select
                  value={aptEditDoctorId}
                  onChange={(e) => setAptEditDoctorId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="any">Any Available Specialist</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={aptEditDate}
                  onChange={(e) => setAptEditDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Time</label>
                <input
                  type="text"
                  value={aptEditTime}
                  onChange={(e) => setAptEditTime(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Clinic Note to Patient
              </label>
              <textarea
                rows={3}
                maxLength={FIELD_LIMITS.ADMIN_NOTE_MAX}
                value={aptEditNote}
                onChange={(e) => setAptEditNote(e.target.value)}
                placeholder="Confirmation instructions, room number, or fasting reminder..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingApt(null)}
                className="px-4 py-2 border border-slate-300 text-xs font-medium rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-sky-700 text-white text-xs font-semibold rounded-lg hover:bg-sky-800"
              >
                Save Update
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Add / Edit Doctor */}
      {doctorModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveDoctor}
            className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingDoctor ? 'Edit Doctor Profile' : 'Add Specialist Doctor'}
              </h3>
              <button type="button" onClick={() => setDoctorModalOpen(false)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={docForm.fullName}
                  onChange={(e) => setDocForm({ ...docForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Specialty *</label>
                <input
                  type="text"
                  required
                  value={docForm.specialty}
                  onChange={(e) => setDocForm({ ...docForm, specialty: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
                <select
                  value={docForm.departmentId}
                  onChange={(e) => setDocForm({ ...docForm, departmentId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Experience (Years) *
                </label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  required
                  value={docForm.experienceYears}
                  onChange={(e) =>
                    setDocForm({ ...docForm, experienceYears: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Qualifications *
                </label>
                <input
                  type="text"
                  required
                  value={docForm.qualifications}
                  onChange={(e) => setDocForm({ ...docForm, qualifications: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Visiting Hours *
                </label>
                <input
                  type="text"
                  required
                  value={docForm.visitingHours}
                  onChange={(e) => setDocForm({ ...docForm, visitingHours: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Languages (comma separated)
                </label>
                <input
                  type="text"
                  value={docForm.languages}
                  onChange={(e) => setDocForm({ ...docForm, languages: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Portrait Visual
                </label>
                <select
                  value={docForm.avatarKey}
                  onChange={(e) => setDocForm({ ...docForm, avatarKey: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {DOCTOR_AVATAR_KEYS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-5 pt-5">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={docForm.featured}
                    onChange={(e) => setDocForm({ ...docForm, featured: e.target.checked })}
                  />
                  Featured on Home
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={docForm.active}
                    onChange={(e) => setDocForm({ ...docForm, active: e.target.checked })}
                  />
                  Active
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Bio (min 20 chars) *
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={20}
                  value={docForm.bio}
                  onChange={(e) => setDocForm({ ...docForm, bio: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDoctorModalOpen(false)}
                className="px-4 py-2 border border-slate-300 text-xs font-medium rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-sky-700 text-white text-xs font-semibold rounded-lg hover:bg-sky-800"
              >
                Save Doctor
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Add / Edit Service */}
      {serviceModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveService}
            className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingService ? 'Edit Medical Service' : 'Add Medical Service'}
              </h3>
              <button type="button" onClick={() => setServiceModalOpen(false)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={svcForm.title}
                  onChange={(e) => setSvcForm({ ...svcForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                <input
                  type="text"
                  required
                  value={svcForm.category}
                  onChange={(e) => setSvcForm({ ...svcForm, category: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Short Summary (min 10 chars) *
                </label>
                <input
                  type="text"
                  required
                  minLength={10}
                  value={svcForm.shortSummary}
                  onChange={(e) => setSvcForm({ ...svcForm, shortSummary: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Detailed Description (min 20 chars) *
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={20}
                  value={svcForm.description}
                  onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Highlights (one per line)
                </label>
                <textarea
                  rows={3}
                  value={svcForm.highlights}
                  onChange={(e) => setSvcForm({ ...svcForm, highlights: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Availability *
                </label>
                <input
                  type="text"
                  required
                  value={svcForm.availability}
                  onChange={(e) => setSvcForm({ ...svcForm, availability: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Visual Theme
                </label>
                <select
                  value={svcForm.imageKey}
                  onChange={(e) => setSvcForm({ ...svcForm, imageKey: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {SERVICE_IMAGE_KEYS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 flex items-center gap-6">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={svcForm.featured}
                    onChange={(e) => setSvcForm({ ...svcForm, featured: e.target.checked })}
                  />
                  Featured on Home
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={svcForm.active}
                    onChange={(e) => setSvcForm({ ...svcForm, active: e.target.checked })}
                  />
                  Active
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setServiceModalOpen(false)}
                className="px-4 py-2 border border-slate-300 text-xs font-medium rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-sky-700 text-white text-xs font-semibold rounded-lg hover:bg-sky-800"
              >
                Save Service
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Patient Intake Viewer */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Patient Profile · {selectedPatient.displayName}
              </h3>
              <button type="button" onClick={() => setSelectedPatient(null)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            {selectedPatientPrivate ? (
              <div className="space-y-2.5 text-sm">
                <p>
                  <span className="text-slate-500">Email:</span> {selectedPatientPrivate.email}
                </p>
                <p>
                  <span className="text-slate-500">Phone:</span>{' '}
                  <span className="font-mono">{selectedPatientPrivate.phone || 'Not provided'}</span>
                </p>
                <p>
                  <span className="text-slate-500">DOB / Gender:</span>{' '}
                  {selectedPatientPrivate.dateOfBirth || '—'} ·{' '}
                  {selectedPatientPrivate.gender || '—'}
                </p>
                <p>
                  <span className="text-slate-500">Blood Group:</span>{' '}
                  {selectedPatientPrivate.bloodGroup || '—'}
                </p>
                <p>
                  <span className="text-slate-500">Address:</span>{' '}
                  {selectedPatientPrivate.address || '—'}
                </p>
                <p>
                  <span className="text-slate-500">Emergency Contact:</span>{' '}
                  {selectedPatientPrivate.emergencyContact || '—'}
                </p>
                <p>
                  <span className="text-slate-500">Allergies:</span>{' '}
                  {selectedPatientPrivate.allergies || 'None listed'}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Loading private intake details...</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
