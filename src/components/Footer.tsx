import React from 'react';
import { ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { AppPage } from '../types';
import { useClinic } from '../contexts/ClinicContext';
import { VERIFIED_SOCIAL_PROFILES } from '../data/defaultClinicData';
import { FacebookIcon, InstagramIcon } from './SocialIcons';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { clinicSettings, services } = useClinic();
  const whatsappDigits = clinicSettings.whatsapp.replace(/[^0-9]/g, '');

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand & Verified Contact */}
          <div>
            <p className="font-display text-lg font-bold text-white tracking-tight">
              {clinicSettings.clinicName}
            </p>
            <p className="text-sm text-slate-400 mt-3 leading-relaxed">
              {clinicSettings.tagline}
            </p>
            <div className="mt-5 space-y-2.5 text-sm">
              <a
                href={`tel:${clinicSettings.phone.replace(/\s+/g, '')}`}
                className="flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
              >
                <Phone className="w-4 h-4 text-teal-400 shrink-0" />
                <span className="font-mono tabular-nums">{clinicSettings.phone}</span>
              </a>
              <a
                href={`mailto:${clinicSettings.email}`}
                className="flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
              >
                <Mail className="w-4 h-4 text-teal-400 shrink-0" />
                <span className="break-all">{clinicSettings.email}</span>
              </a>
              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-teal-400 shrink-0" />
                <span>WhatsApp Care Desk</span>
              </a>
              <a
                href={clinicSettings.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2.5 text-slate-300 hover:text-white transition-colors"
              >
                <MapPin className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>{clinicSettings.address}</span>
              </a>
            </div>
            <div className="mt-5 flex items-center gap-2.5" aria-label="Follow City Medical Park">
              <a
                href={VERIFIED_SOCIAL_PROFILES.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow City Medical Park on Instagram"
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800/60 text-xs font-medium text-slate-200 hover:text-white hover:border-slate-500 transition-colors"
              >
                <InstagramIcon className="w-4 h-4 text-rose-400" />
                <span>Instagram</span>
              </a>
              <a
                href={VERIFIED_SOCIAL_PROFILES.facebook.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow City Medical Park on Facebook"
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800/60 text-xs font-medium text-slate-200 hover:text-white hover:border-slate-500 transition-colors"
              >
                <FacebookIcon className="w-4 h-4 text-sky-400" />
                <span>Facebook</span>
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h2 className="font-display text-sm font-semibold text-white mb-4">Clinic Navigation</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-white transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors"
                >
                  About Us &amp; Facilities
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="hover:text-white transition-colors"
                >
                  Medical Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('doctors')}
                  className="hover:text-white transition-colors"
                >
                  Doctors Directory
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('book')}
                  className="hover:text-white transition-colors"
                >
                  Book Online Appointment
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-white transition-colors"
                >
                  Contact &amp; Location
                </button>
              </li>
            </ul>
          </div>

          {/* Medical Departments */}
          <div>
            <h2 className="font-display text-sm font-semibold text-white mb-4">Departments</h2>
            <ul className="space-y-2.5 text-sm">
              {services.slice(0, 6).map((service) => (
                <li key={service.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate('services')}
                    className="hover:text-white transition-colors text-left"
                  >
                    {service.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Hours & Portals */}
          <div>
            <h2 className="font-display text-sm font-semibold text-white mb-4">Clinic Hours</h2>
            <ul className="space-y-2 text-xs text-slate-300">
              {clinicSettings.openingHours.map((item) => (
                <li key={item.day} className="flex justify-between gap-3 border-b border-slate-800 pb-1.5">
                  <span className="text-slate-400">{item.day}</span>
                  <span className="font-mono tabular-nums text-slate-200 text-right">{item.hours}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-3 text-xs">
              <button
                type="button"
                onClick={() => onNavigate('portal')}
                className="px-3 py-2 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors"
              >
                Patient Portal
              </button>
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="px-3 py-2 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors"
              >
                Admin Console
              </button>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} {clinicSettings.clinicName}. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href={VERIFIED_SOCIAL_PROFILES.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
            >
              <InstagramIcon className="w-3.5 h-3.5 text-rose-400" />
              @citymedicalparkqatar
            </a>
            <a
              href={VERIFIED_SOCIAL_PROFILES.facebook.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
            >
              <FacebookIcon className="w-3.5 h-3.5 text-sky-400" />
              Facebook
            </a>
            <a
              href={clinicSettings.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
            >
              Verified Clinic Location on Google Maps
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
