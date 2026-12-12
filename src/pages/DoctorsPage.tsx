import React, { useMemo, useState } from 'react';
import { Calendar, Search } from 'lucide-react';
import { DoctorProfile } from '../types';
import { useClinic } from '../contexts/ClinicContext';
import { DoctorAvatar } from '../components/ClinicVisuals';

interface DoctorsPageProps {
  onSelectDoctor: (doctor: DoctorProfile) => void;
  onBookWithDoctor: (doctor: DoctorProfile) => void;
}

export const DoctorsPage: React.FC<DoctorsPageProps> = ({
  onSelectDoctor,
  onBookWithDoctor,
}) => {
  const { doctors, services } = useClinic();
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const activeDoctors = useMemo(() => doctors.filter((d) => d.active), [doctors]);

  const departmentTabs = useMemo(() => {
    const deptNames = Array.from(new Set(activeDoctors.map((d) => d.departmentName)));
    return ['All', ...deptNames];
  }, [activeDoctors, services]);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeDoctors.filter((d) => {
      const matchesDept = departmentFilter === 'All' || d.departmentName === departmentFilter;
      const matchesSearch =
        !q ||
        d.fullName.toLowerCase().includes(q) ||
        d.specialty.toLowerCase().includes(q) ||
        d.qualifications.toLowerCase().includes(q);
      return matchesDept && matchesSearch;
    });
  }, [activeDoctors, departmentFilter, searchQuery]);

  return (
    <div className="bg-white min-h-[70vh]">
      <section className="bg-slate-50 border-b border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-teal-700 mb-2">Doctors Directory</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Meet Our Medical Specialists
          </h1>
          <p className="mt-3 text-base text-slate-600 max-w-2xl">
            Browse physician qualifications, spoken languages, and clinic visiting hours to book
            directly with your preferred specialist.
          </p>

          <div className="mt-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
              {departmentTabs.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setDepartmentFilter(dept)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    departmentFilter === dept
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search doctor name or specialty..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {filteredDoctors.length === 0 ? (
            <div className="border border-slate-200 rounded-xl p-12 text-center bg-slate-50">
              <p className="font-display text-lg font-semibold text-slate-900">
                No matching doctors found
              </p>
              <p className="text-sm text-slate-600 mt-1">
                Try clearing the search query or selecting All departments.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDoctors.map((doctor) => (
                <article
                  key={doctor.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-sky-300 transition-colors"
                >
                  <DoctorAvatar
                    avatarKey={doctor.avatarKey}
                    fullName={doctor.fullName}
                    specialty={doctor.specialty}
                    className="w-full aspect-square max-h-72"
                  />
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-sky-800 font-medium mb-1.5">
                      <span>{doctor.departmentName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {doctor.experienceYears} years experience
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      {doctor.fullName}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">{doctor.qualifications}</p>

                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                      <p>
                        <span className="text-slate-500">Visiting Hours: </span>
                        <span className="font-mono tabular-nums text-slate-800">
                          {doctor.visitingHours}
                        </span>
                      </p>
                      <p>
                        <span className="text-slate-500">Languages: </span>
                        <span className="text-slate-800">{doctor.languages.join(', ')}</span>
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectDoctor(doctor)}
                        className="text-sm font-medium text-slate-700 hover:text-sky-800"
                      >
                        Full Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => onBookWithDoctor(doctor)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-700 text-white text-xs font-semibold rounded-lg hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        Book Appointment
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
