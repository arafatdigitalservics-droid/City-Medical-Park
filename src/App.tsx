import React, { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ClinicProvider, useClinic } from './contexts/ClinicContext';
import { TopBar } from './components/TopBar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { DoctorsPage } from './pages/DoctorsPage';
import { DoctorProfilePage } from './pages/DoctorProfilePage';
import { BookingPage } from './pages/BookingPage';
import { PatientPortalPage } from './pages/PatientPortalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ContactPage } from './pages/ContactPage';
import { AppPage, DoctorProfile, MedicalService } from './types';

const CityMedicalParkShell: React.FC = () => {
  const { services, doctors } = useClinic();
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [bookingDeptId, setBookingDeptId] = useState<string | undefined>(undefined);
  const [bookingDoctorId, setBookingDoctorId] = useState<string | undefined>(undefined);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  const navigate = (page: AppPage) => {
    setCurrentPage(page);
    if (page !== 'book') {
      setBookingDeptId(undefined);
      setBookingDoctorId(undefined);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectService = (service: MedicalService) => {
    setSelectedServiceId(service.id);
    setCurrentPage('service-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDoctor = (doctor: DoctorProfile) => {
    setSelectedDoctorId(doctor.id);
    setCurrentPage('doctor-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookInService = (service: MedicalService) => {
    setBookingDeptId(service.id);
    setBookingDoctorId('any');
    setCurrentPage('book');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookWithDoctor = (doctor: DoctorProfile) => {
    setBookingDeptId(doctor.departmentId);
    setBookingDoctorId(doctor.id);
    setCurrentPage('book');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeService =
    services.find((s) => s.id === selectedServiceId) || services[0];
  const activeDoctor =
    doctors.find((d) => d.id === selectedDoctorId) || doctors[0];

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <TopBar currentPage={currentPage} onNavigate={navigate} />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            onNavigate={navigate}
            onSelectService={handleSelectService}
            onSelectDoctor={handleSelectDoctor}
            onBookWithDoctor={handleBookWithDoctor}
            onBookInService={handleBookInService}
          />
        )}
        {currentPage === 'about' && <AboutPage onNavigate={navigate} />}
        {currentPage === 'services' && (
          <ServicesPage
            onSelectService={handleSelectService}
            onBookInService={handleBookInService}
          />
        )}
        {currentPage === 'service-detail' && activeService && (
          <ServiceDetailPage
            service={activeService}
            onBack={() => navigate('services')}
            onBookInService={handleBookInService}
            onSelectDoctor={handleSelectDoctor}
          />
        )}
        {currentPage === 'doctors' && (
          <DoctorsPage
            onSelectDoctor={handleSelectDoctor}
            onBookWithDoctor={handleBookWithDoctor}
          />
        )}
        {currentPage === 'doctor-detail' && activeDoctor && (
          <DoctorProfilePage
            doctor={activeDoctor}
            onBack={() => navigate('doctors')}
            onBookWithDoctor={handleBookWithDoctor}
          />
        )}
        {currentPage === 'book' && (
          <BookingPage
            preselectedDepartmentId={bookingDeptId}
            preselectedDoctorId={bookingDoctorId}
            onNavigate={navigate}
          />
        )}
        {currentPage === 'portal' && <PatientPortalPage onNavigate={navigate} />}
        {currentPage === 'admin' && <AdminDashboardPage />}
        {currentPage === 'contact' && <ContactPage />}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ClinicProvider>
        <CityMedicalParkShell />
      </ClinicProvider>
    </ErrorBoundary>
  );
}
