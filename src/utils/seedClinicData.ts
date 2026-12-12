import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError } from '../firebase';
import { OperationType } from '../types';
import {
  DEFAULT_DOCTORS,
  DEFAULT_SERVICES,
  DEFAULT_TESTIMONIALS,
  VERIFIED_CLINIC_SETTINGS,
} from '../data/defaultClinicData';

export async function seedDefaultClinicData(): Promise<void> {
  const batch = writeBatch(db);

  // Clinic settings
  batch.set(doc(db, 'clinicSettings', 'main'), {
    clinicName: VERIFIED_CLINIC_SETTINGS.clinicName,
    tagline: VERIFIED_CLINIC_SETTINGS.tagline,
    phone: VERIFIED_CLINIC_SETTINGS.phone,
    whatsapp: VERIFIED_CLINIC_SETTINGS.whatsapp,
    emergencyPhone: VERIFIED_CLINIC_SETTINGS.emergencyPhone,
    email: VERIFIED_CLINIC_SETTINGS.email,
    address: VERIFIED_CLINIC_SETTINGS.address,
    googleMapsUrl: VERIFIED_CLINIC_SETTINGS.googleMapsUrl,
    openingHours: VERIFIED_CLINIC_SETTINGS.openingHours,
    aboutHistory: VERIFIED_CLINIC_SETTINGS.aboutHistory,
    mission: VERIFIED_CLINIC_SETTINGS.mission,
    vision: VERIFIED_CLINIC_SETTINGS.vision,
    values: VERIFIED_CLINIC_SETTINGS.values,
    facilitiesHighlight: VERIFIED_CLINIC_SETTINGS.facilitiesHighlight,
    updatedAt: serverTimestamp(),
  });

  // Services (9 core departments)
  for (const service of DEFAULT_SERVICES) {
    batch.set(doc(db, 'services', service.id), {
      slug: service.slug,
      title: service.title,
      shortSummary: service.shortSummary,
      description: service.description,
      category: service.category,
      highlights: service.highlights,
      availability: service.availability,
      consultationFee: service.consultationFee || '',
      imageKey: service.imageKey,
      featured: service.featured,
      sortOrder: service.sortOrder,
      active: service.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Doctors
  for (const doctor of DEFAULT_DOCTORS) {
    batch.set(doc(db, 'doctors', doctor.id), {
      slug: doctor.slug,
      fullName: doctor.fullName,
      specialty: doctor.specialty,
      departmentId: doctor.departmentId,
      departmentName: doctor.departmentName,
      qualifications: doctor.qualifications,
      experienceYears: doctor.experienceYears,
      visitingHours: doctor.visitingHours,
      languages: doctor.languages,
      bio: doctor.bio,
      consultationNote: doctor.consultationNote || '',
      avatarKey: doctor.avatarKey,
      featured: doctor.featured,
      active: doctor.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Testimonials
  for (const t of DEFAULT_TESTIMONIALS) {
    batch.set(doc(db, 'testimonials', t.id), {
      patientName: t.patientName,
      patientRole: t.patientRole,
      department: t.department,
      quote: t.quote,
      outcome: t.outcome || '',
      approved: t.approved,
      featured: t.featured,
      authorUid: t.authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'clinicSettings/services/doctors/testimonials');
  }
}
