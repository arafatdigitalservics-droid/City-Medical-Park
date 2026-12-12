import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Info, ShieldCheck } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError } from '../firebase';
import { useClinic } from '../contexts/ClinicContext';
import { AppPage, AppointmentStatus, FIELD_LIMITS, OperationType } from '../types';

interface BookingPageProps {
  preselectedDepartmentId?: string;
  preselectedDoctorId?: string;
  onNavigate: (page: AppPage) => void;
}

const TIME_SLOTS = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '02:30 PM',
  '04:00 PM',
  '05:30 PM',
  '07:00 PM',
  '08:30 PM',
];

function getTomorrowIsoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export const BookingPage: React.FC<BookingPageProps> = ({
  preselectedDepartmentId,
  preselectedDoctorId,
  onNavigate,
}) => {
  const {
    user,
    privateProfile,
    services,
    doctors,
    clinicSettings,
    signInWithGoogle,
    signingIn,
  } = useClinic();

  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);
  const activeDoctors = useMemo(() => doctors.filter((d) => d.active), [doctors]);

  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [departmentId, setDepartmentId] = useState(
    preselectedDepartmentId || activeServices[0]?.id || 'general-medicine'
  );
  const [doctorId, setDoctorId] = useState(preselectedDoctorId || 'any');
  const [preferredDate, setPreferredDate] = useState(getTomorrowIsoDate());
  const [preferredTime, setPreferredTime] = useState(TIME_SLOTS[0]);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    referenceCode: string;
    departmentName: string;
    doctorName: string;
    preferredDate: string;
    preferredTime: string;
  } | null>(null);

  useEffect(() => {
    if (preselectedDepartmentId) setDepartmentId(preselectedDepartmentId);
  }, [preselectedDepartmentId]);

  useEffect(() => {
    if (preselectedDoctorId) setDoctorId(preselectedDoctorId);
  }, [preselectedDoctorId]);

  useEffect(() => {
    if (user) {
      setPatientName((prev) => prev || user.displayName || '');
      setPatientEmail((prev) => prev || user.email || '');
    }
    if (privateProfile?.phone) {
      setPatientPhone((prev) => prev || privateProfile.phone || '');
    }
  }, [user, privateProfile]);

  const departmentDoctors = useMemo(
    () => activeDoctors.filter((d) => d.departmentId === departmentId),
    [activeDoctors, departmentId]
  );

  useEffect(() => {
    if (doctorId !== 'any' && !departmentDoctors.some((d) => d.id === doctorId)) {
      setDoctorId('any');
    }
  }, [departmentId, departmentDoctors, doctorId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = patientName.trim().slice(0, FIELD_LIMITS.NAME_MAX);
    const cleanPhone = patientPhone.trim().slice(0, FIELD_LIMITS.PHONE_MAX);
    const cleanEmail = patientEmail.trim().slice(0, FIELD_LIMITS.EMAIL_MAX);
    const cleanNotes = notes.trim().slice(0, FIELD_LIMITS.NOTES_MAX);

    if (cleanName.length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (cleanPhone.length < 5) {
      setFormError('Please enter a valid contact phone number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!preferredDate || preferredDate.length < 8) {
      setFormError('Please select a preferred appointment date.');
      return;
    }

    let activeUser = user;
    if (!activeUser) {
      activeUser = await signInWithGoogle();
      if (!activeUser) {
        setFormError('Google sign-in is required to link and track your appointment securely.');
        return;
      }
    }

    if (!activeUser.emailVerified) {
      setFormError('Your email address must be verified to submit an appointment request.');
      return;
    }

    const selectedDept = activeServices.find((s) => s.id === departmentId);
    if (!selectedDept) {
      setFormError('Please select a valid medical department.');
      return;
    }

    const selectedDoctor = activeDoctors.find((d) => d.id === doctorId);
    const resolvedDoctorId = selectedDoctor ? selectedDoctor.id : 'any';
    const resolvedDoctorName = selectedDoctor
      ? selectedDoctor.fullName
      : 'Any Available Specialist';

    const appointmentId = `apt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const referenceCode = `CMP-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    setSubmitting(true);
    try {
      await setDoc(doc(db, 'appointments', appointmentId), {
        patientUid: activeUser.uid,
        patientName: cleanName,
        patientPhone: cleanPhone,
        patientEmail: cleanEmail,
        departmentId: selectedDept.id,
        departmentName: selectedDept.title.slice(0, FIELD_LIMITS.NAME_MAX),
        doctorId: resolvedDoctorId,
        doctorName: resolvedDoctorName.slice(0, FIELD_LIMITS.NAME_MAX),
        preferredDate,
        preferredTime,
        notes: cleanNotes,
        status: AppointmentStatus.PENDING,
        adminNote: '',
        referenceCode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setConfirmation({
        referenceCode,
        departmentName: selectedDept.title,
        doctorName: resolvedDoctorName,
        preferredDate,
        preferredTime,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `appointments/${appointmentId}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="bg-slate-50 min-h-[75vh] py-14">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-slate-200 rounded-xl p-8">
            <div className="flex items-center gap-3 text-emerald-700 mb-4">
              <CheckCircle2 className="w-7 h-7 shrink-0" />
              <h1 className="font-display text-2xl font-bold text-slate-900">
                Appointment Request Submitted
              </h1>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your appointment request has been saved and placed in the clinic review queue. You
              will receive confirmation in your Patient Portal once approved by our scheduling team.
            </p>

            <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Reference Code</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {confirmation.referenceCode}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Department</span>
                <span className="font-medium text-slate-900">{confirmation.departmentName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Specialist</span>
                <span className="font-medium text-slate-900">{confirmation.doctorName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Requested Date &amp; Time</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {confirmation.preferredDate} · {confirmation.preferredTime}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Current Status</span>
                <span className="font-medium text-amber-700">Pending Clinic Approval</span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('portal')}
                className="px-5 py-2.5 bg-sky-700 text-white text-sm font-semibold rounded-lg hover:bg-sky-800 transition-colors"
              >
                Track in Patient Portal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmation(null);
                  setNotes('');
                }}
                className="px-5 py-2.5 border border-slate-300 text-slate-800 text-sm font-medium rounded-lg hover:bg-slate-50"
              >
                Book Another Visit
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-[75vh] py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-medium text-teal-700 mb-2">Online Appointment System</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Book an Appointment
          </h1>
          <p className="mt-2 text-base text-slate-600 max-w-2xl">
            Submit your preferred medical department, specialist, and time slot. Our clinic desk
            reviews and confirms appointments promptly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Booking Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
          >
            {!user && (
              <div className="bg-sky-50 border border-sky-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Sign in with Google to save &amp; track your appointment
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Signing in links this request to your private Patient Portal for status
                      updates and rescheduling.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void signInWithGoogle()}
                  className="px-4 py-2 bg-sky-700 text-white text-xs font-semibold rounded-lg hover:bg-sky-800 whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {signingIn ? 'Signing in...' : 'Sign in with Google'}
                </button>
              </div>
            )}

            {formError && (
              <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3.5 text-sm">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Patient Full Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.NAME_MAX}
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-sky-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={FIELD_LIMITS.PHONE_MAX}
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  placeholder="+974 XXXX XXXX"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-sky-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  maxLength={FIELD_LIMITS.EMAIL_MAX}
                  value={patientEmail}
                  onChange={(e) => setPatientEmail(e.target.value)}
                  placeholder="patient@example.com"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-sky-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Medical Department *
                </label>
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:outline-none focus:border-sky-600"
                >
                  {activeServices.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Preferred Doctor
                </label>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:outline-none focus:border-sky-600"
                >
                  <option value="any">Any Available Specialist</option>
                  {departmentDoctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.fullName} ({doc.visitingHours.split('·')[0].trim()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Preferred Date *
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-sky-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Preferred Time *
                </label>
                <select
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-slate-900 bg-white focus:outline-none focus:border-sky-600"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Symptoms or Additional Message (Optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.NOTES_MAX}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share brief context, preferred language, or follow-up details..."
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-4">
              <p className="text-xs text-slate-500">
                Appointments remain pending until confirmed by reception.
              </p>
              <button
                type="submit"
                disabled={submitting || signingIn}
                className="inline-flex items-center gap-2 px-6 py-3 bg-sky-700 text-white text-sm font-semibold rounded-lg hover:bg-sky-800 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Calendar className="w-4 h-4" />
                {submitting
                  ? 'Submitting...'
                  : user
                  ? 'Request Appointment'
                  : 'Sign In & Submit Request'}
              </button>
            </div>
          </form>

          {/* Clinic Assistance Sidebar */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center gap-2 text-sky-800 font-display text-base font-semibold mb-3">
                <Info className="w-5 h-5" />
                <span>Booking Process</span>
              </div>
              <ol className="space-y-3 text-sm text-slate-600">
                <li>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">01. </span>
                  Select department, physician, and preferred time window.
                </li>
                <li>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">02. </span>
                  Reception reviews specialist availability and approves your slot.
                </li>
                <li>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">03. </span>
                  Track status or request changes anytime inside your Patient Portal.
                </li>
              </ol>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center gap-2 text-teal-700 font-display text-base font-semibold mb-3">
                <Clock className="w-5 h-5" />
                <span>Need Urgent Care?</span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                For same-day urgent triage or direct assistance, call our clinic desk at:
              </p>
              <a
                href={`tel:${clinicSettings.phone.replace(/\s+/g, '')}`}
                className="inline-block mt-3 font-mono tabular-nums text-lg font-bold text-sky-800 hover:underline"
              >
                {clinicSettings.phone}
              </a>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
