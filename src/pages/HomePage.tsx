import React from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Microscope,
  Phone,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { AppPage, DoctorProfile, MedicalService } from '../types';
import { useClinic } from '../contexts/ClinicContext';
import { DoctorAvatar, HERO_IMAGE_PATH, ServiceVisual } from '../components/ClinicVisuals';
import { SocialMediaShowcase } from '../components/SocialMediaShowcase';

interface HomePageProps {
  onNavigate: (page: AppPage) => void;
  onSelectService: (service: MedicalService) => void;
  onSelectDoctor: (doctor: DoctorProfile) => void;
  onBookWithDoctor: (doctor: DoctorProfile) => void;
  onBookInService: (service: MedicalService) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  onSelectService,
  onSelectDoctor,
  onBookWithDoctor,
  onBookInService,
}) => {
  const { clinicSettings, services, doctors, testimonials } = useClinic();

  const activeServices = services.filter((s) => s.active);
  const featuredServices = activeServices.filter((s) => s.featured).slice(0, 6);
  const activeDoctors = doctors.filter((d) => d.active);
  const featuredDoctors = activeDoctors.filter((d) => d.featured).slice(0, 4);

  return (
    <div className="bg-white">
      {/* 1. Hero Section */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-xs font-medium text-sky-800 mb-4">
                <span>Al Thumama, Doha</span>
                <span aria-hidden="true">·</span>
                <span>Multi-Specialty Medical Center</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] max-w-xl [text-wrap:balance]">
                Your Health, Our Priority.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {clinicSettings.clinicName} brings experienced primary care physicians, medical specialists,
                on-site laboratory diagnostics, and responsive urgent care together in a calm,
                accessible setting in {clinicSettings.address.split(',').slice(-2).join(',').trim()}.
              </p>

              {/* Primary & Secondary Actions */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('book')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-sky-700 text-white text-sm font-semibold rounded-lg hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Calendar className="w-4 h-4" />
                  Book an Appointment
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-white text-slate-800 border border-slate-300 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Our Services
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Emergency Contact Strip */}
              <div className="mt-10 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-8 gap-y-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">Emergency &amp; Urgent Triage Desk</p>
                  <a
                    href={`tel:${clinicSettings.emergencyPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2 mt-1 font-mono tabular-nums text-base font-semibold text-rose-700 hover:text-rose-800 transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    {clinicSettings.emergencyPhone}
                  </a>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Clinic Hours Today</p>
                  <p className="mt-1 text-sm font-medium text-slate-800 font-mono tabular-nums">
                    {clinicSettings.openingHours[0]?.hours || '08:00 AM – 10:00 PM'}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Hero Media Column */}
            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[280px] lg:min-h-[430px]">
                <img
                  src={HERO_IMAGE_PATH}
                  alt="City Medical Park modern clinic facade and sunlit reception atrium"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-Column Operational Highlights Strip below hero split */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-slate-200">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                {activeServices.length}
              </p>
              <p className="text-sm font-medium text-slate-800 mt-1">Medical Departments</p>
              <p className="text-xs text-slate-500 mt-1">
                Primary care, specialist clinics, dental &amp; diagnostics
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                {activeDoctors.length}
              </p>
              <p className="text-sm font-medium text-slate-800 mt-1">Directory Specialists</p>
              <p className="text-xs text-slate-500 mt-1">
                Verified visiting hours and direct appointment booking
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="font-mono tabular-nums text-2xl font-bold text-teal-700">
                7 Days
              </p>
              <p className="text-sm font-medium text-slate-800 mt-1">Weekly Access</p>
              <p className="text-xs text-slate-500 mt-1">
                Saturday through Friday clinic and urgent triage availability
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="font-mono tabular-nums text-2xl font-bold text-sky-700">
                On-Site
              </p>
              <p className="text-sm font-medium text-slate-800 mt-1">Pathology &amp; ECG</p>
              <p className="text-xs text-slate-500 mt-1">
                Clinical lab panels and cardiac screening under one roof
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Medical Services */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-medium text-teal-700 mb-2">Clinical Capabilities</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Comprehensive Medical Services
              </h2>
              <p className="mt-2 text-base text-slate-600 max-w-2xl">
                Every department operates with connected digital records, on-site diagnostics, and
                direct physician coordination.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0"
            >
              View All {activeServices.length} Departments
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredServices.map((service, index) => (
              <article
                key={service.id}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-sky-300 transition-colors"
              >
                <ServiceVisual
                  imageKey={service.imageKey}
                  title={service.title}
                  category={service.category}
                  className="w-full h-44"
                />
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                    <span className="font-mono tabular-nums text-sky-700 font-medium">
                      0{index + 1}.
                    </span>
                    <span>{service.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{service.availability}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">
                    {service.shortSummary}
                  </p>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onSelectService(service)}
                      className="text-sm font-medium text-slate-700 hover:text-sky-800 transition-colors"
                    >
                      Department Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onBookInService(service)}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-sky-700 hover:text-sky-900 transition-colors"
                    >
                      Book Visit
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Why Choose City Medical Park */}
      <section className="py-16 lg:py-20 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-teal-700 mb-2">Why Patients Choose Us</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Thoughtful clinical standards built around patient clarity.
              </h2>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                From online scheduling to laboratory confirmation, every step is designed to reduce
                waiting time and ensure you leave with a clear, actionable care plan.
              </p>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-900"
                >
                  Read About Our Facility &amp; Standards
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <Stethoscope className="w-6 h-6 text-sky-700 mb-3" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Coordinated Multi-Specialty Care
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  General physicians, cardiologists, pediatricians, and dental specialists collaborate
                  directly when your care spans multiple departments.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <Microscope className="w-6 h-6 text-teal-700 mb-3" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  On-Site Diagnostics &amp; Lab
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Complete blood panels, HbA1c, lipid checks, and digital ECGs without traveling to a
                  separate external facility.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <Clock className="w-6 h-6 text-sky-700 mb-3" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Confirmed Online Scheduling
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Request your preferred department, specialist, date, and time online and track
                  approval status in your Patient Portal.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <ShieldCheck className="w-6 h-6 text-teal-700 mb-3" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Private Patient Records
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Your intake profile, allergies, emergency contact, and appointment history stay
                  strictly protected under authenticated access.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Experienced Doctors Showcase */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-medium text-teal-700 mb-2">Medical Team</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Experienced Physicians &amp; Specialists
              </h2>
              <p className="mt-2 text-base text-slate-600 max-w-2xl">
                Review specialist qualifications, visiting hours, and spoken languages before booking
                your visit.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('doctors')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0"
            >
              Browse All {activeDoctors.length} Doctors
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredDoctors.map((doctor) => (
              <article
                key={doctor.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-sky-300 transition-colors"
              >
                <DoctorAvatar
                  avatarKey={doctor.avatarKey}
                  fullName={doctor.fullName}
                  specialty={doctor.specialty}
                  className="w-full aspect-square"
                />
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-1.5 text-xs text-sky-800 font-medium mb-1">
                    <span>{doctor.departmentName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{doctor.experienceYears} yrs</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    {doctor.fullName}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">{doctor.qualifications}</p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums mt-3">
                    {doctor.visitingHours}
                  </p>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectDoctor(doctor)}
                      className="text-xs font-medium text-slate-700 hover:text-sky-800"
                    >
                      View Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onBookWithDoctor(doctor)}
                      className="px-3 py-1.5 bg-sky-700 text-white text-xs font-medium rounded-lg hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      Book Visit
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Patient Testimonials */}
      <section className="py-16 lg:py-20 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <p className="text-xs font-medium text-teal-700 mb-2">Patient Experiences</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Feedback from Patients &amp; Families
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.slice(0, 3).map((item) => (
              <blockquote
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                    <span className="font-medium text-sky-800">{item.department}</span>
                    {item.outcome && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.outcome}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">“{item.quote}”</p>
                </div>
                <footer className="mt-5 pt-4 border-t border-slate-100">
                  <p className="font-display text-sm font-semibold text-slate-900">
                    {item.patientName}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{item.patientRole}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Follow Us & Instagram Gallery */}
      <SocialMediaShowcase />

      {/* 7. Closing Conversion Banner */}
      <section className="py-14 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-sky-900 text-white rounded-xl p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div>
              <h3 className="font-display text-2xl font-bold tracking-tight">
                Ready to schedule your consultation?
              </h3>
              <p className="mt-2 text-sm sm:text-base text-sky-100 max-w-2xl">
                Choose your medical department and preferred specialist online, call our Al Thumama
                reception at{' '}
                <a
                  href={`tel:${clinicSettings.phone.replace(/\s+/g, '')}`}
                  className="font-mono tabular-nums font-semibold text-white hover:underline"
                >
                  {clinicSettings.phone}
                </a>
                , or email{' '}
                <a
                  href={`mailto:${clinicSettings.email}`}
                  className="font-semibold text-white hover:underline"
                >
                  {clinicSettings.email}
                </a>
                .
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="px-5 py-3 bg-white text-sky-900 text-sm font-semibold rounded-lg hover:bg-sky-50 transition-colors whitespace-nowrap shrink-0"
              >
                Book Appointment
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="px-5 py-3 border border-sky-400/60 text-white text-sm font-medium rounded-lg hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0"
              >
                Clinic Location &amp; Map
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
