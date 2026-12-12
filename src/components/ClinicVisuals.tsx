import React, { useState } from 'react';
import {
  Activity,
  Baby,
  Bone,
  HeartPulse,
  Microscope,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  UserRound,
} from 'lucide-react';

const GENERATED_ASSETS: Record<string, string> = {
  hero: '/src/assets/images/hero_medical_park_1796980200885.jpg',
  diagnostics: '/src/assets/images/about_diagnostic_suite_1796980200066.jpg',
  cardiology: '/src/assets/images/service_cardiology_care_1796980201140.jpg',
  dental: '/src/assets/images/service_dental_studio_1796980202204.jpg',
  'doctor-1': '/src/assets/images/doctor_portrait_1_1796980200299.jpg',
  'doctor-2': '/src/assets/images/doctor_portrait_2_1796980201745.jpg',
};

function isExternalImageUrl(key: string): boolean {
  return key.startsWith('http://') || key.startsWith('https://') || key.startsWith('/');
}

interface ServiceVisualProps {
  imageKey: string;
  title: string;
  category?: string;
  className?: string;
}

export const ServiceVisual: React.FC<ServiceVisualProps> = ({
  imageKey,
  title,
  category,
  className = 'w-full h-48',
}) => {
  const [failed, setFailed] = useState(false);
  const mappedSrc = GENERATED_ASSETS[imageKey] || (isExternalImageUrl(imageKey) ? imageKey : null);

  if (mappedSrc && !failed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={mappedSrc}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  // Bespoke clinical visual panel for secondary departments beyond the 6-image asset cap
  const paletteMap: Record<string, { bg: string; fg: string; Icon: React.FC<{ className?: string }> }> = {
    'general-medicine': { bg: 'from-sky-50 via-white to-teal-50', fg: 'text-sky-700', Icon: Stethoscope },
    pediatrics: { bg: 'from-teal-50 via-white to-sky-50', fg: 'text-teal-700', Icon: Baby },
    gynecology: { bg: 'from-emerald-50 via-white to-slate-50', fg: 'text-emerald-700', Icon: HeartPulse },
    orthopedics: { bg: 'from-slate-100 via-white to-sky-50', fg: 'text-slate-700', Icon: Bone },
    emergency: { bg: 'from-rose-50 via-white to-slate-50', fg: 'text-rose-700', Icon: ShieldAlert },
    consultations: { bg: 'from-sky-50 via-slate-50 to-emerald-50', fg: 'text-sky-800', Icon: Activity },
    diagnostics: { bg: 'from-slate-100 via-white to-teal-50', fg: 'text-teal-800', Icon: Microscope },
  };

  const theme = paletteMap[imageKey] || {
    bg: 'from-sky-50 via-white to-slate-50',
    fg: 'text-sky-700',
    Icon: Sparkles,
  };
  const Icon = theme.Icon;

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${theme.bg} border-b border-slate-200/80 flex flex-col justify-between p-6 ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">
          {category || 'Clinical Department'}
        </span>
        <div className={`w-10 h-10 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center ${theme.fg}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <div className="mt-auto">
        <svg viewBox="0 0 240 36" className="w-full h-7 opacity-40" aria-hidden="true">
          <path
            d="M0 18 L55 18 L68 6 L78 30 L90 12 L98 22 L108 18 L240 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className={theme.fg}
          />
        </svg>
        <p className="font-display text-sm font-semibold text-slate-800 truncate">{title}</p>
      </div>
    </div>
  );
};

interface DoctorAvatarProps {
  avatarKey: string;
  fullName: string;
  specialty: string;
  className?: string;
}

export const DoctorAvatar: React.FC<DoctorAvatarProps> = ({
  avatarKey,
  fullName,
  specialty,
  className = 'w-full aspect-square',
}) => {
  const [failed, setFailed] = useState(false);
  const mappedSrc = GENERATED_ASSETS[avatarKey] || (isExternalImageUrl(avatarKey) ? avatarKey : null);

  if (mappedSrc && !failed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={mappedSrc}
          alt={`${fullName} — ${specialty}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  const initials = fullName
    .replace(/^Dr\.\s*/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-slate-100 via-sky-50/70 to-teal-50/80 flex flex-col items-center justify-center p-6 ${className}`}
    >
      <div className="w-20 h-20 rounded-full bg-white border border-slate-200 flex items-center justify-center mb-3">
        {initials ? (
          <span className="font-display text-2xl font-bold text-sky-800">{initials}</span>
        ) : (
          <UserRound className="w-9 h-9 text-sky-700" />
        )}
      </div>
      <span className="text-xs font-medium text-slate-600 text-center line-clamp-1">{specialty}</span>
    </div>
  );
};

export const HERO_IMAGE_PATH = GENERATED_ASSETS.hero;
export const DIAGNOSTIC_IMAGE_PATH = GENERATED_ASSETS.diagnostics;
