export interface ClinicalNoteAuthor {
  id: string;
  firstName: string;
  lastName: string;
}

export interface ClinicalNote {
  id: string;
  medicalRecordId: string;
  content: string;
  authorId: string;
  author: ClinicalNoteAuthor;
  createdAt: string;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  admissionReason: string | null;
  allergies: string | null;
  essentialHistory: string | null;
  diagnosis: string | null;
  createdAt: string;
  updatedAt: string;
  notes: ClinicalNote[];
}

export interface MedicalRecordResponse {
  medicalRecord: MedicalRecord;
}

export interface ClinicalNoteResponse {
  note: ClinicalNote;
}

export interface UpdateMedicalRecordPayload {
  admissionReason?: string | null;
  allergies?: string | null;
  essentialHistory?: string | null;
  diagnosis?: string | null;
}

export interface AddClinicalNotePayload {
  content: string;
}