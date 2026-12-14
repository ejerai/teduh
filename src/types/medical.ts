export type ConditionStatus = "aktif" | "terkontrol" | "sembuh";
export type VisitKind = "checkup" | "kontrol" | "vaksin" | "tindakan" | "lainnya";
export type ScheduleStatus = "terjadwal" | "selesai" | "batal";

export interface MedicalCondition {
  id: string;
  residentId: string;
  name: string;
  status: ConditionStatus;
  diagnosedAt: string | null; // YYYY-MM-DD
  medication: string | null;
  notes: string | null;
}

export interface MedicalCheckup {
  id: string;
  residentId: string;
  checkupDate: string; // YYYY-MM-DD
  facility: string | null;
  doctorName: string | null;
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  weightKg: number | null;
  bloodSugar: number | null;
  cholesterol: number | null;
  uricAcid: number | null;
  conclusion: string | null;
}

export interface RecentCheckup extends MedicalCheckup {
  residentName: string;
}

export interface SchedulePerson {
  id: string;
  fullName: string;
}

export interface MedicalSchedule {
  id: string;
  scheduledAt: string; // ISO 8601
  facility: string;
  kind: VisitKind;
  status: ScheduleStatus;
  notes: string | null;
  upcoming: boolean; // terjadwal dan waktunya belum lewat (dihitung di server)
  participants: SchedulePerson[];
}
