import React from 'react';
import { ArrowRight, CheckCircle2, HeartHandshake, Microscope, ShieldCheck } from 'lucide-react';
import { AppPage } from '../types';
import { useClinic } from '../contexts/ClinicContext';
import { DIAGNOSTIC_IMAGE_PATH } from '../components/ClinicVisuals';

interface AboutPageProps {
  onNavigate: (page: AppPage) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const { clinicSettings, doctors, services } = useClinic();
  const activeDoctors = doctors.filter((d) => d.active);

  return (
    <div className="bg-white">
      {/* Header Banner */}
      <section className="bg-slate-50 border-b border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-teal-700 mb-2">About {clinicSettings.clinicName}</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Coordinated family healthcare built on clinical rigor and clear communication.
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              {clinicSettings.aboutHistory}
            </p>
          </div>
        </div>
      </section>

      {/* Mission, Vision, Values */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-7">
              <HeartHandshake className="w-6 h-6 text-sky-700 mb-3" />
              <h2 className="font-display text-xl font-semibold text-slate-900">Our Mission</h2>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">{clinicSettings.mission}</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-7">
              <ShieldCheck className="w-6 h-6 text-teal-700 mb-3" />
              <h2 className="font-display text-xl font-semibold text-slate-900">Our Vision</h2>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">{clinicSettings.vision}</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-7">
              <CheckCircle2 className="w-6 h-6 text-sky-700 mb-3" />
              <h2 className="font-display text-xl font-semibold text-slate-900">Core Values</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
                {clinicSettings.values.map((val) => (
                  <li key={val} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                    <span>{val}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Facilities & Medical Technology */}
      <section className="py-16 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
                <img
                  src={DIAGNOSTIC_IMAGE_PATH}
                  alt="City Medical Park diagnostic laboratory and imaging suite"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-teal-700 mb-2">
                <Microscope className="w-4 h-4" />
                <span>Facilities &amp; Clinical Technology</span>
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Equipped for same-visit diagnostics and specialist care.
              </h2>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                {clinicSettings.facilitiesHighlight}
              </p>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-lg p-4">
                  <p className="font-display text-sm font-semibold text-slate-900">
                    Digital Cardiac &amp; Dental Suites
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Resting 12-lead ECG, echocardiography, and panoramic dental radiography on site.
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-4">
                  <p className="font-display text-sm font-semibold text-slate-900">
                    Automated Pathology Lab
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Hematology, metabolic panels, HbA1c, and thyroid assays reviewed directly by your
                    physician.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Team & Department Summary */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-medium text-teal-700 mb-2">Clinical Team</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                {activeDoctors.length} Specialists across {services.filter((s) => s.active).length} Departments
              </h2>
              <p className="mt-2 text-base text-slate-600 max-w-2xl">
                Every physician in our directory maintains verified clinic visiting hours and works
                collaboratively across departments.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('doctors')}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-300 text-slate-800 text-sm font-medium rounded-lg hover:bg-slate-50"
              >
                Meet Our Doctors
              </button>
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-700 text-white text-sm font-medium rounded-lg hover:bg-sky-800"
              >
                Book Appointment
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {activeDoctors.slice(0, 3).map((doc) => (
              <div key={doc.id} className="border border-slate-200 rounded-xl p-6 bg-white">
                <p className="text-xs font-medium text-sky-800">{doc.departmentName}</p>
                <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                  {doc.fullName}
                </h3>
                <p className="text-xs text-slate-500 mt-1">{doc.qualifications}</p>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">{doc.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
