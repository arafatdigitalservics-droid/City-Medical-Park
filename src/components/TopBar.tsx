import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppPage } from '../types';
import { useClinic } from '../contexts/ClinicContext';
import { VERIFIED_SOCIAL_PROFILES } from '../data/defaultClinicData';
import { FacebookIcon, InstagramIcon } from './SocialIcons';

interface TopBarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
}

export const TopBar: React.FC<TopBarProps> = ({ currentPage, onNavigate }) => {
  const { clinicSettings, isAdmin, user } = useClinic();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; page: AppPage }[] = [
    { label: 'About', page: 'about' },
    { label: 'Services', page: 'services' },
    { label: 'Doctors', page: 'doctors' },
    { label: 'Contact', page: 'contact' },
    { label: isAdmin ? 'Admin' : user ? 'Portal' : 'Sign In', page: isAdmin ? 'admin' : 'portal' },
  ];

  const handleNav = (page: AppPage) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-sky-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-700"
        >
          {clinicSettings.clinicName}
        </button>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active =
              currentPage === item.page ||
              (item.page === 'services' && currentPage === 'service-detail') ||
              (item.page === 'doctors' && currentPage === 'doctor-detail');
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNav(item.page)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-700 ${
                  active
                    ? 'text-sky-800 border-sky-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Social icons + primary action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5" aria-label="Social media profiles">
            <a
              href={VERIFIED_SOCIAL_PROFILES.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="City Medical Park on Instagram"
              title="Instagram (@citymedicalparkqatar)"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/40 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              <InstagramIcon className="w-4 h-4" />
            </a>
            <a
              href={VERIFIED_SOCIAL_PROFILES.facebook.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="City Medical Park on Facebook"
              title="Facebook (City Medical Park Qatar)"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:text-sky-700 hover:border-sky-200 hover:bg-sky-50/40 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              <FacebookIcon className="w-4 h-4" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => handleNav('book')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
          >
            Book Appointment
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-1">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
              currentPage === 'home' ? 'bg-sky-50 text-sky-800' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Home
          </button>
          {navItems.map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => handleNav(item.page)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                currentPage === item.page ? 'bg-sky-50 text-sky-800' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 flex items-center gap-2">
            <a
              href={VERIFIED_SOCIAL_PROFILES.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <InstagramIcon className="w-4 h-4 text-rose-600" />
              Instagram
            </a>
            <a
              href={VERIFIED_SOCIAL_PROFILES.facebook.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FacebookIcon className="w-4 h-4 text-sky-700" />
              Facebook
            </a>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => handleNav('book')}
              className="w-full py-2.5 px-4 bg-sky-700 text-white text-sm font-medium rounded-lg hover:bg-sky-800 transition-colors"
            >
              Book Appointment
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
