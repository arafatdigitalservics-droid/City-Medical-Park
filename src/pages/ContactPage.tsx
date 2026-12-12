import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError } from '../firebase';
import { useClinic } from '../contexts/ClinicContext';
import { ContactMessageStatus, FIELD_LIMITS, OperationType } from '../types';
import { ClinicLocationMap } from '../components/ClinicLocationMap';
import { VERIFIED_SOCIAL_PROFILES } from '../data/defaultClinicData';
import { FacebookIcon, InstagramIcon } from '../components/SocialIcons';

interface NotificationSummary {
  delivered: boolean;
  recipient: string;
  mailtoHref: string;
}

export const ContactPage: React.FC = () => {
  const { clinicSettings, user, signInWithGoogle, signingIn } = useClinic();
  const whatsappDigits = clinicSettings.whatsapp.replace(/[^0-9]/g, '');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentInfo, setSentInfo] = useState<NotificationSummary | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.displayName || '');
      setEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSentInfo(null);

    const cleanName = name.trim().slice(0, FIELD_LIMITS.NAME_MAX);
    const cleanEmail = email.trim().slice(0, FIELD_LIMITS.EMAIL_MAX);
    const cleanPhone = phone.trim().slice(0, FIELD_LIMITS.PHONE_MAX);
    const cleanSubject = subject.trim().slice(0, 160);
    const cleanMessage = message.trim().slice(0, 1500);

    if (
      cleanName.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
      cleanSubject.length < 2 ||
      cleanMessage.length < 5
    ) {
      setFormError('Please fill in your name, a valid email address, subject, and message.');
      return;
    }

    let activeUser = user;
    if (!activeUser) {
      activeUser = await signInWithGoogle();
      if (!activeUser) {
        setFormError('Google sign-in is required to submit a verified inquiry.');
        return;
      }
    }

    const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    setSubmitting(true);
    try {
      await setDoc(doc(db, 'contactMessages', messageId), {
        senderUid: activeUser.uid,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        subject: cleanSubject,
        message: cleanMessage,
        status: ContactMessageStatus.NEW,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const recipient = clinicSettings.email || 'cmp.doha3@gmail.com';
      const mailBody = [
        `Name: ${cleanName}`,
        `Reply Email: ${cleanEmail}`,
        cleanPhone ? `Phone: ${cleanPhone}` : null,
        `Reference ID: ${messageId}`,
        '',
        cleanMessage,
      ]
        .filter((line): line is string => line !== null)
        .join('\n');
      const mailtoHref = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(
        `[Clinic Inquiry] ${cleanSubject}`
      )}&body=${encodeURIComponent(mailBody)}`;

      let delivered = false;
      let resolvedRecipient = recipient;

      try {
        const idToken = await activeUser.getIdToken();
        const response = await fetch('/api/contact-notify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            messageId,
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            subject: cleanSubject,
            message: cleanMessage,
          }),
        });
        if (response.ok) {
          const data = (await response.json()) as {
            delivered?: boolean;
            recipient?: string;
          };
          delivered = Boolean(data.delivered);
          if (data.recipient) {
            resolvedRecipient = data.recipient;
          }
        }
      } catch {
        delivered = false;
      }

      setSentInfo({
        delivered,
        recipient: resolvedRecipient,
        mailtoHref,
      });
      setSubject('');
      setMessage('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `contactMessages/${messageId}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white min-h-[75vh]">
      <section className="bg-slate-50 border-b border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-teal-700 mb-2">Contact &amp; Location</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Visit {clinicSettings.clinicName}
          </h1>
          <p className="mt-3 text-base text-slate-600 max-w-2xl">
            Reach our reception desk directly by phone, email, or WhatsApp, view verified clinic
            opening hours, or navigate to our Al Thumama location.
          </p>

          {/* Direct Contact Actions */}
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={`tel:${clinicSettings.phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-2 px-5 py-3 bg-sky-700 text-white text-sm font-semibold rounded-lg hover:bg-sky-800 transition-colors"
            >
              <Phone className="w-4 h-4" />
              Call <span className="font-mono tabular-nums">{clinicSettings.phone}</span>
            </a>
            <a
              href={`mailto:${clinicSettings.email}`}
              className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 text-slate-800 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors"
            >
              <Mail className="w-4 h-4 text-sky-700" />
              Email {clinicSettings.email}
            </a>
            <a
              href={`https://wa.me/${whatsappDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Desk
            </a>
            <a
              href={clinicSettings.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 text-slate-800 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors"
            >
              <MapPin className="w-4 h-4 text-sky-700" />
              Open Google Maps Pin
              <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
            </a>
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Map + Info Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              <ClinicLocationMap
                clinicName={clinicSettings.clinicName}
                verifiedAddress={clinicSettings.address}
                googleMapsUrl={clinicSettings.googleMapsUrl}
              />
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                <h2 className="font-display text-lg font-semibold text-slate-900 mb-3">
                  Verified Clinic Details
                </h2>
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-xs text-slate-500">Facility Name</p>
                    <p className="font-medium text-slate-900">{clinicSettings.clinicName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Address</p>
                    <p className="text-slate-800">{clinicSettings.address}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Reception &amp; Emergency Phone</p>
                    <a
                      href={`tel:${clinicSettings.phone.replace(/\s+/g, '')}`}
                      className="font-mono tabular-nums font-semibold text-sky-800 hover:underline"
                    >
                      {clinicSettings.phone}
                    </a>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Email</p>
                    <a
                      href={`mailto:${clinicSettings.email}`}
                      className="font-medium text-sky-800 hover:underline break-all"
                    >
                      {clinicSettings.email}
                    </a>
                  </div>
                  <div className="pt-2 border-t border-slate-200">
                    <p className="text-xs text-slate-500 mb-2">Official Social Profiles</p>
                    <div className="flex flex-wrap gap-2.5">
                      <a
                        href={VERIFIED_SOCIAL_PROFILES.instagram.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-800 hover:border-sky-300 transition-colors"
                      >
                        <InstagramIcon className="w-3.5 h-3.5 text-rose-600" />
                        Instagram
                      </a>
                      <a
                        href={VERIFIED_SOCIAL_PROFILES.facebook.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-800 hover:border-sky-300 transition-colors"
                      >
                        <FacebookIcon className="w-3.5 h-3.5 text-sky-700" />
                        Facebook
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-4 h-4 text-teal-700" />
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    Opening Hours
                  </h2>
                </div>
                <ul className="space-y-2.5 text-sm">
                  {clinicSettings.openingHours.map((item) => (
                    <li
                      key={item.day}
                      className="flex justify-between gap-4 border-b border-slate-100 pb-2 last:border-none last:pb-0"
                    >
                      <span className="text-slate-600">{item.day}</span>
                      <span className="font-mono tabular-nums font-medium text-slate-900 text-right">
                        {item.hours}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Contact Inquiry Form */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-10">
            <div className="max-w-3xl">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Send a Message to Our Reception Desk
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Questions about lab preparation, insurance coverage, or specialist availability?
                Send us an inquiry below and notifications will be routed to{' '}
                <a
                  href={`mailto:${clinicSettings.email}`}
                  className="font-medium text-sky-800 hover:underline"
                >
                  {clinicSettings.email}
                </a>
                .
              </p>

              {sentInfo && (
                <div className="mt-5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg p-4 space-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">
                        {sentInfo.delivered
                          ? `Thank you. Your inquiry was saved and an email notification was sent to ${sentInfo.recipient}.`
                          : `Thank you. Your inquiry has been saved to the ${clinicSettings.clinicName} reception inbox.`}
                      </p>
                      {!sentInfo.delivered && (
                        <p className="text-xs text-emerald-800 mt-1">
                          Need to also send a direct copy from your email client? Use the quick
                          email action below.
                        </p>
                      )}
                    </div>
                  </div>
                  {!sentInfo.delivered && (
                    <div>
                      <a
                        href={sentInfo.mailtoHref}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Send Email Copy to {sentInfo.recipient}
                      </a>
                    </div>
                  )}
                </div>
              )}

              {formError && (
                <div className="mt-5 bg-red-50 border border-red-200 text-red-800 rounded-lg p-3.5 text-sm">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.NAME_MAX}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={FIELD_LIMITS.EMAIL_MAX}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-600"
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
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Lab test inquiry, billing, etc."
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Message *
                  </label>
                  <textarea
                    rows={4}
                    required
                    maxLength={1500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting || signingIn}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-sky-700 text-white text-sm font-semibold rounded-lg hover:bg-sky-800 transition-colors disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    {submitting
                      ? 'Sending...'
                      : user
                      ? 'Send Inquiry'
                      : 'Sign In & Send Inquiry'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
