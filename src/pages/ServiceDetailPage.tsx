import React from 'react';
import { ArrowLeft, Calendar, CheckCircle2, Clock, Phone } from 'lucide-react';
import { DoctorProfile, MedicalService } from '../types';
import { useClinic } from '../contexts/ClinicContext';
import { DoctorAvatar, ServiceVisual } from '../components/ClinicVisuals';

interface ServiceDetailPageProps {
  service: MedicalService;
  onBack: () => void;
  onBookInService: (service: MedicalService) => void;
  onSelectDoctor: (doctor: DoctorProfile) => void;
}

export const ServiceDetailPage: React.FC<ServiceDetailPageProps> = ({
  service,
  onBack,
  onBookInService,
  onSelectDoctor,
}) => {
  const { doctors, clinicSettings } = useClinic();
  const departmentDoctors = doctors.filter(
    (d) => d.active && (d.departmentId === service.id || d.departmentName === service.title)
  );

  return (
    <div className="bg-white min-h-[75vh]">
      <div className="bg-slate-50 border-b border-slate-200 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to All Services
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-xs font-medium text-teal-700 mb-2">
                <span>{service.category}</span>
                <span aria-hidden="true">·</span>
                <span>{clinicSettings.clinicName}</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                {service.title}
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                {service.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-6 text-sm text-slate-700">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-sky-700" />
                  <span className="font-mono tabular-nums">{service.availability}</span>
                </div>
                {service.consultationFee && (
                  <div className="text-slate-600">
                    Type: <span className="font-medium text-slate-900">{service.consultationFee}</span>
                  </div>
                )}
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onBookInService(service)}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-sky-700 text-white text-sm font-semibold rounded-lg hover:bg-sky-800 transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  Book {service.title} Appointment
                </button>
                <a
                  href={`tel:${clinicSettings.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-2 px-4 py-3 border border-slate-300 bg-white text-slate-800 text-sm font-medium rounded-lg hover:bg-slate-50"
                >
                  <Phone className="w-4 h-4 text-teal-700" />
                  <span className="font-mono tabular-nums">{clinicSettings.phone}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <ServiceVisual
                imageKey={service.imageKey}
                title={service.title}
                category={service.category}
                className="w-full h-full min-h-[260px] rounded-xl border border-slate-200"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Clinical Highlights + Assigned Doctors */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6">
            <h2 className="font-display text-2xl font-bold text-slate-900 mb-5">
              Clinical Scope &amp; Care Offerings
            </h2>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-3.5">
              {service.highlights.map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-700 leading-relaxed">{item}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <h2 className="font-display text-2xl font-bold text-slate-900 mb-5">
              Department Specialists
            </h2>
            {departmentDoctors.length === 0 ? (
              <div className="border border-slate-200 rounded-xl p-6 bg-slate-50">
                <p className="text-sm text-slate-700">
                  Rotating senior physicians and nursing specialists cover this department daily.
                  Choose “Any Available Specialist” when booking your slot.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {departmentDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="border border-slate-200 rounded-xl p-4 bg-white flex items-center gap-4"
                  >
                    <DoctorAvatar
                      avatarKey={doc.avatarKey}
                      fullName={doc.fullName}
                      specialty={doc.specialty}
                      className="w-20 h-20 rounded-lg shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display text-base font-semibold text-slate-900 truncate">
                        {doc.fullName}
                      </h3>
                      <p className="text-xs text-slate-600 truncate">{doc.qualifications}</p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums mt-1">
                        {doc.visitingHours}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectDoctor(doc)}
                      className="px-3 py-2 text-xs font-medium text-sky-700 border border-sky-200 rounded-lg hover:bg-sky-50 whitespace-nowrap shrink-0"
                    >
                      View Profile
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
