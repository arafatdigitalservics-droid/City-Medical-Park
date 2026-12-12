import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  LogOut,
  MessageSquarePlus,
  ShieldCheck,
  User,
  XCircle,
} from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError } from '../firebase';
import { useClinic } from '../contexts/ClinicContext';
import {
  AppPage,
  Appointment,
  AppointmentStatus,
  FIELD_LIMITS,
  OperationType,
} from '../types';
import { StatusLabel } from '../components/StatusLabel';

interface PatientPortalPageProps {
  onNavigate: (page: AppPage) => void;
}

type PortalTab = 'appointments' | 'profile' | 'feedback';

export const PatientPortalPage: React.FC<PatientPortalPageProps> = ({ onNavigate }) => {
  const {
    authReady,
    user,
    userAccount,
    privateProfile,
    isAdmin,
    services,
    signingIn,
    authError,
    signInWithGoogle,
    signOutUser,
    refreshUserProfile,
  } = useClinic();

  const [activeTab, setActiveTab] = useState<PortalTab>('appointments');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Profile form states
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [address, setAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [allergies, setAllergies] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  // Feedback form
  const [reviewDept, setReviewDept] = useState('General Medicine');
  const [reviewRole, setReviewRole] = useState('Outpatient · Doha');
  const [reviewOutcome, setReviewOutcome] = useState('');
  const [reviewQuote, setReviewQuote] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  useEffect(() => {
    setDisplayName(userAccount?.displayName || user?.displayName || '');
    setPhone(privateProfile?.phone || '');
    setDateOfBirth(privateProfile?.dateOfBirth || '');
    setGender(privateProfile?.gender || '');
    setAddress(privateProfile?.address || '');
    setEmergencyContact(privateProfile?.emergencyContact || '');
    setBloodGroup(privateProfile?.bloodGroup || '');
    setAllergies(privateProfile?.allergies || '');
  }, [userAccount, privateProfile, user]);

  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid) {
      setAppointments([]);
      setLoadingAppointments(false);
      return;
    }

    setLoadingAppointments(true);
    const q = query(
      collection(db, 'appointments'),
      where('patientUid', '==', uid),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Appointment, 'id'>),
        }));
        list.sort((a, b) => (b.preferredDate || '').localeCompare(a.preferredDate || ''));
        setAppointments(list);
        setLoadingAppointments(false);
      },
      (error) => {
        setLoadingAppointments(false);
        handleFirestoreError(error, OperationType.LIST, 'appointments');
      }
    );

    return unsubscribe;
  }, [authReady, user?.uid]);

  const upcomingAppointments = useMemo(
    () =>
      appointments.filter((a) =>
        [
          AppointmentStatus.PENDING,
          AppointmentStatus.APPROVED,
          AppointmentStatus.RESCHEDULED,
          AppointmentStatus.CANCELLATION_REQUESTED,
        ].includes(a.status)
      ),
    [appointments]
  );

  const historyAppointments = useMemo(
    () =>
      appointments.filter((a) =>
        [
          AppointmentStatus.COMPLETED,
          AppointmentStatus.CANCELLED,
          AppointmentStatus.REJECTED,
        ].includes(a.status)
      ),
    [appointments]
  );

  const handleRequestCancellation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget || !user) return;
    setCancelling(true);
    try {
      const updatedNotes = cancelReason.trim()
        ? `${cancelTarget.notes ? `${cancelTarget.notes} | ` : ''}Cancellation reason: ${cancelReason.trim()}`
        : cancelTarget.notes;
      await updateDoc(doc(db, 'appointments', cancelTarget.id), {
        status: AppointmentStatus.CANCELLATION_REQUESTED,
        notes: updatedNotes.slice(0, FIELD_LIMITS.NOTES_MAX),
        updatedAt: serverTimestamp(),
      });
      setCancelTarget(null);
      setCancelReason('');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `appointments/${cancelTarget.id}`);
    } finally {
      setCancelling(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: (displayName.trim() || user.displayName || 'Patient').slice(
          0,
          FIELD_LIMITS.NAME_MAX
        ),
        updatedAt: serverTimestamp(),
      });

      await setDoc(
        doc(db, 'users', user.uid, 'private', 'profile'),
        {
          uid: user.uid,
          email: user.email.slice(0, FIELD_LIMITS.EMAIL_MAX),
          phone: phone.trim().slice(0, FIELD_LIMITS.PHONE_MAX),
          dateOfBirth: dateOfBirth.trim().slice(0, 20),
          gender: gender.trim().slice(0, 30),
          address: address.trim().slice(0, FIELD_LIMITS.ADDRESS_MAX),
          emergencyContact: emergencyContact.trim().slice(0, FIELD_LIMITS.NAME_MAX),
          bloodGroup: bloodGroup.trim().slice(0, 10),
          allergies: allergies.trim().slice(0, FIELD_LIMITS.ALLERGIES_MAX),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      await refreshUserProfile();
      setProfileSaved(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/private/profile`);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanQuote = reviewQuote.trim().slice(0, FIELD_LIMITS.QUOTE_MAX);
    if (cleanQuote.length < 10) return;
    const tid = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setSubmittingReview(true);
    try {
      await setDoc(doc(db, 'testimonials', tid), {
        patientName: (displayName.trim() || user.displayName || 'Patient').slice(0, 100),
        patientRole: (reviewRole.trim() || 'Patient · Doha').slice(0, 100),
        department: reviewDept.slice(0, 100),
        quote: cleanQuote,
        outcome: reviewOutcome.trim().slice(0, FIELD_LIMITS.OUTCOME_MAX),
        approved: false,
        featured: false,
        authorUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReviewSubmitted(true);
      setReviewQuote('');
      setReviewOutcome('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `testimonials/${tid}`);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-[70vh] bg-slate-50 flex items-center justify-center p-8">
        <p className="text-sm text-slate-600">Checking authentication status...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8">
          <div className="w-11 h-11 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-700 mb-5">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Patient &amp; Clinic Portal
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Sign in with your Google account to register your patient profile, view upcoming
            appointments, track approval statuses, and manage medical intake details.
          </p>

          {authError && (
            <div className="mt-4 bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg p-3">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="mt-6 w-full py-3 px-4 bg-sky-700 text-white text-sm font-semibold rounded-lg hover:bg-sky-800 transition-colors disabled:opacity-60"
          >
            {signingIn ? 'Signing in...' : 'Continue with Google'}
          </button>

          <p className="mt-4 text-xs text-slate-500 text-center">
            Looking to book without signing in first?{' '}
            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="text-sky-700 font-medium hover:underline"
            >
              Go to Appointment Booking
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-[75vh] py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-teal-700">Patient Portal</p>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
              Welcome, {displayName || user.displayName || 'Patient'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">{user.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Open Admin Console
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-700 text-white text-xs font-semibold rounded-lg hover:bg-sky-800 whitespace-nowrap shrink-0"
            >
              <Calendar className="w-3.5 h-3.5" />
              New Appointment
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit mb-6">
          <button
            type="button"
            onClick={() => setActiveTab('appointments')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'appointments'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Appointments ({appointments.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'profile'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Profile &amp; Intake
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('feedback')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'feedback'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            Share Feedback
          </button>
        </div>

        {/* Tab 1: Appointments */}
        {activeTab === 'appointments' && (
          <div className="space-y-8">
            {/* Upcoming Appointments */}
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">
                Upcoming &amp; Active Requests
              </h2>
              {loadingAppointments ? (
                <div className="space-y-3">
                  <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
                  <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
                </div>
              ) : upcomingAppointments.length === 0 ? (
                <div className="border border-slate-200 rounded-lg p-8 text-center bg-slate-50">
                  <p className="text-sm font-medium text-slate-800">
                    You have no upcoming appointments.
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Schedule a visit with one of our specialists online.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('book')}
                    className="mt-4 px-4 py-2 bg-sky-700 text-white text-xs font-semibold rounded-lg hover:bg-sky-800"
                  >
                    Book an Appointment
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {upcomingAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-mono tabular-nums text-xs font-semibold text-slate-500">
                            {apt.referenceCode}
                          </span>
                          <StatusLabel status={apt.status} />
                        </div>
                        <p className="font-display text-base font-semibold text-slate-900">
                          {apt.departmentName} — {apt.doctorName}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-slate-600">
                          {apt.preferredDate} · {apt.preferredTime}
                        </p>
                        {apt.adminNote && (
                          <p className="text-xs text-sky-800 bg-sky-50 border border-sky-100 rounded px-2.5 py-1.5 mt-2">
                            Clinic note: {apt.adminNote}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0">
                        {apt.status !== AppointmentStatus.CANCELLATION_REQUESTED && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(apt)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50"
                          >
                            <XCircle className="w-3.5 h-3.5 text-slate-500" />
                            Request Cancellation
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Cancellation Modal */}
            {cancelTarget && (
              <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
                <form
                  onSubmit={handleRequestCancellation}
                  className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
                >
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Request Appointment Cancellation
                  </h3>
                  <p className="text-sm text-slate-600">
                    Reference <span className="font-mono font-semibold">{cancelTarget.referenceCode}</span>{' '}
                    ({cancelTarget.departmentName} on {cancelTarget.preferredDate})
                  </p>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Reason (Optional)
                    </label>
                    <textarea
                      rows={3}
                      maxLength={300}
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Let our scheduling team know if you prefer to reschedule..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-600"
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCancelTarget(null);
                        setCancelReason('');
                      }}
                      className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50"
                    >
                      Keep Appointment
                    </button>
                    <button
                      type="submit"
                      disabled={cancelling}
                      className="px-4 py-2 bg-rose-700 text-white text-xs font-semibold rounded-lg hover:bg-rose-800 disabled:opacity-60"
                    >
                      {cancelling ? 'Submitting...' : 'Submit Cancellation Request'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Appointment History */}
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">
                Appointment History
              </h2>
              {historyAppointments.length === 0 ? (
                <p className="text-sm text-slate-500">No past or closed appointments yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-2.5 pr-4">Ref</th>
                        <th className="py-2.5 pr-4">Department</th>
                        <th className="py-2.5 pr-4">Specialist</th>
                        <th className="py-2.5 pr-4">Date &amp; Time</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {historyAppointments.map((apt) => (
                        <tr key={apt.id} className="hover:bg-slate-50/70">
                          <td className="py-3 pr-4 font-mono tabular-nums text-xs text-slate-600">
                            {apt.referenceCode}
                          </td>
                          <td className="py-3 pr-4 font-medium text-slate-900">
                            {apt.departmentName}
                          </td>
                          <td className="py-3 pr-4 text-slate-600">{apt.doctorName}</td>
                          <td className="py-3 pr-4 font-mono tabular-nums text-xs text-slate-600">
                            {apt.preferredDate} · {apt.preferredTime}
                          </td>
                          <td className="py-3">
                            <StatusLabel status={apt.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {/* Tab 2: Profile Management */}
        {activeTab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-3xl space-y-6"
          >
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Patient Profile &amp; Private Medical Intake
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Your contact and clinical intake details are encrypted at rest and accessible only
                to you and authorized clinic administrators.
              </p>
            </div>

            {profileSaved && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg p-3.5 flex items-center gap-2 text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Profile updated successfully.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.NAME_MAX}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  maxLength={FIELD_LIMITS.PHONE_MAX}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+974 XXXX XXXX"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-sky-600"
                >
                  <option value="">Select</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Blood Group
                </label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-sky-600"
                >
                  <option value="">Unknown / Select</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Emergency Contact
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.NAME_MAX}
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Name & phone number"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Home Address
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.ADDRESS_MAX}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Area, street, Doha"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Known Allergies or Chronic Notes
                </label>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.ALLERGIES_MAX}
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  placeholder="Medication allergies, dietary sensitivities, or ongoing prescriptions..."
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 bg-sky-700 text-white text-sm font-semibold rounded-lg hover:bg-sky-800 disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: Patient Feedback */}
        {activeTab === 'feedback' && (
          <form
            onSubmit={handleSubmitReview}
            className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-2xl space-y-5"
          >
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Share Your Care Experience
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Submitted feedback is reviewed by clinic administration before appearing on the
                public website.
              </p>
            </div>

            {reviewSubmitted && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg p-3.5 flex items-center gap-2 text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Thank you! Your feedback has been submitted for moderation.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Department Visited
                </label>
                <select
                  value={reviewDept}
                  onChange={(e) => setReviewDept(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-sky-600"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.title}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Your Role / City
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={reviewRole}
                  onChange={(e) => setReviewRole(e.target.value)}
                  placeholder="Outpatient · Al Thumama"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Visit Summary (Optional)
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.OUTCOME_MAX}
                value={reviewOutcome}
                onChange={(e) => setReviewOutcome(e.target.value)}
                placeholder="e.g., Same-day checkup and lab panel"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Your Feedback *
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                maxLength={FIELD_LIMITS.QUOTE_MAX}
                value={reviewQuote}
                onChange={(e) => setReviewQuote(e.target.value)}
                placeholder="Describe your consultation, communication clarity, and clinic experience..."
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-600"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submittingReview}
                className="px-5 py-2.5 bg-sky-700 text-white text-sm font-semibold rounded-lg hover:bg-sky-800 disabled:opacity-60"
              >
                {submittingReview ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
