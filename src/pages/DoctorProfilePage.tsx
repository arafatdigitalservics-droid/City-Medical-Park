import React from 'react';
import { ArrowLeft, Calendar, Clock, Globe2, GraduationCap } from 'lucide-react';
import { DoctorProfile } from '../types';
import { DoctorAvatar } from '../components/ClinicVisuals';

interface DoctorProfilePageProps {
  doctor: DoctorProfile;
  onBack: () => void;
  onBookWithDoctor: (doctor: DoctorProfile) => void;
}

export const DoctorProfilePage: React.FC<DoctorProfilePageProps> = ({
  doctor,
  onBack,
  onBookWithDoctor,
}) => {
  return (
    <div className="bg-white min-h-[75vh]">
      <div className="bg-slate-50 border-b border-slate-200 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Doctors Directory
          </button>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-4">
              <DoctorAvatar
                avatarKey={doctor.avatarKey}
                fullName={doctor.fullName}
                specialty={doctor.specialty}
                className="w-full aspect-square rounded-xl border border-slate-200"
              />
            </div>

            <div className="md:col-span-8">
              <div className="flex items-center gap-2 text-xs font-medium text-teal-700 mb-2">
                <span>{doctor.departmentName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{doctor.experienceYears} Years Experience</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                {doctor.fullName}
              </h1>
              <p className="text-lg text-sky-800 font-medium mt-1">{doctor.specialty}</p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <GraduationCap className="w-4 h-4 text-sky-700" />
                    <span>Qualifications</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">{doctor.qualifications}</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <Clock className="w-4 h-4 text-teal-700" />
                    <span>Visiting Hours</span>
                  </div>
                  <p className="text-sm font-mono tabular-nums font-medium text-slate-900">
                    {doctor.visitingHours}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-4 sm:col-span-2">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <Globe2 className="w-4 h-4 text-sky-700" />
                    <span>Spoken Languages</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">
                    {doctor.languages.join(' · ')}
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => onBookWithDoctor(doctor)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-sky-700 text-white text-sm font-semibold rounded-lg hover:bg-sky-800 transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  Book Appointment with {doctor.fullName}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-3xl space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 mb-3">
              Clinical Biography &amp; Practice Focus
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">{doctor.bio}</p>
          </div>
          {doctor.consultationNote && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
              <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
                Patient Preparation Note
              </h3>
              <p className="text-sm text-slate-600">{doctor.consultationNote}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
