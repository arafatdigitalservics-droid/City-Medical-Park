import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { MedicalService } from '../types';
import { useClinic } from '../contexts/ClinicContext';
import { ServiceVisual } from '../components/ClinicVisuals';

interface ServicesPageProps {
  onSelectService: (service: MedicalService) => void;
  onBookInService: (service: MedicalService) => void;
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  onSelectService,
  onBookInService,
}) => {
  const { services } = useClinic();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(activeServices.map((s) => s.category)));
    return ['All', ...unique];
  }, [activeServices]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeServices.filter((s) => {
      const matchesCat = selectedCategory === 'All' || s.category === selectedCategory;
      const matchesQuery =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.shortSummary.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [activeServices, selectedCategory, searchQuery]);

  return (
    <div className="bg-white min-h-[70vh]">
      <section className="bg-slate-50 border-b border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-teal-700 mb-2">Medical Departments</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Clinical Services &amp; Specialties
          </h1>
          <p className="mt-3 text-base text-slate-600 max-w-2xl">
            Explore our dedicated medical departments at City Medical Park. Select any service to
            view clinical details or book an appointment directly.
          </p>

          {/* Search & Category Filter Controls */}
          <div className="mt-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search departments or treatments..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {filteredServices.length === 0 ? (
            <div className="border border-slate-200 rounded-xl p-12 text-center bg-slate-50">
              <p className="font-display text-lg font-semibold text-slate-900">
                No matching departments found
              </p>
              <p className="text-sm text-slate-600 mt-1">
                Try clearing your search term or selecting All categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="mt-4 px-4 py-2 bg-sky-700 text-white text-sm font-medium rounded-lg hover:bg-sky-800"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredServices.map((service, index) => (
                <article
                  key={service.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-sky-300 transition-colors"
                >
                  <ServiceVisual
                    imageKey={service.imageKey}
                    title={service.title}
                    category={service.category}
                    className="w-full h-48"
                  />
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                      <span className="font-mono tabular-nums text-sky-700 font-medium">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <span>{service.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{service.availability}</span>
                    </div>
                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      {service.title}
                    </h2>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">
                      {service.shortSummary}
                    </p>
                    <ul className="mt-4 space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-4">
                      {service.highlights.slice(0, 2).map((h) => (
                        <li key={h} className="truncate">
                          &bull; {h}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectService(service)}
                        className="text-sm font-medium text-slate-700 hover:text-sky-800"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => onBookInService(service)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-700 text-white text-xs font-semibold rounded-lg hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        Book Appointment
                        <ArrowRight className="w-3.5 h-3.5" />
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
