export enum PatientStatus {
  Active = 'Ativo',
  Discharged = 'Alta',
  Deceased = 'Óbito'
}

export enum OriginType {
  Internamento = "Serviço de Internamento",
  ConsultaExterna = "Consulta Externa",
  CSP = "Cuidados Saúde Primários",
  RNCCI_ERPI = "RNNCI/ERPI",
  OutroHospital = "Outro Hospital",
  Outro = "Outro"
}

export enum DiseaseType {
  Oncologico = "Oncológico",
  NaoOncologico = "Não Oncológico"
}

export enum DischargeReason {
  Obito = "Óbito",
  Estabilidade = "Estabilidade clínica",
  Recusa = "Recusa do doente/família",
  Falta = "Falta à consulta",
  Transferencia = "Transferência para outro hospital",
  Outro = "Outro"
}

export enum DeathLocation {
  Domicilio = "Domicílio",
  HospitalSU = "Hospital - SU",
  HospitalInternamento = "Hospital - Internamento",
  RNCCI = "RNCCI",
  ERPI = "ERPI",
  Outro = "Outro"
}

export interface ProtocolTask {
  completed: boolean;
  completionDate?: string; // ISO
  plannedDate: string; // ISO
}

export interface BereavementProtocol {
  letter: ProtocolTask;
  call4m: ProtocolTask;
  call8m: ProtocolTask;
}

export interface ActivityValence {
  enabled: boolean;
  count: number;
}

export interface Patient {
  id: string;
  sicpNumber: number;
  origin: OriginType;
  originDetail: string;
  
  requestDate: string;
  evaluationDate?: string;
  typology: string;
  
  sns: string;
  processNumber: string;
  name: string;
  dob: string;
  age: number;
  sex: 'M' | 'F' | 'Outro';
  county: string;
  countyDetail?: string;
  
  diseaseType: DiseaseType;
  inTreatment?: boolean;
  diagnosisDate?: string;
  diagnosis: string;
  diagnosisDetail?: string;
  
  // Refactored Activity Section
  activity: {
    EIHSCP: ActivityValence;
    CExt: ActivityValence;
    ECSCP: ActivityValence;
    HDia: ActivityValence;
    CAberta: ActivityValence;
  };
  
  socialWorker: boolean;
  psychologyEnabled?: boolean;
  psychology?: "Doente" | "Família" | "Doente e Família";
  
  rncci_rncp?: {
    type: "ULDM" | "UMDR" | "UC" | "ECCI";
    proposalDate?: string;
    admissionDate?: string;
  };
  
  suResource: boolean;
  phoneSupport: boolean;
  
  teamDischargeDate?: string;
  dischargeReason?: DischargeReason;
  dischargeReasonDetail?: string;
  
  deathLocation?: DeathLocation;
  deathLocationDetail?: string;

  familiarRef?: string;
  parentescoRef?: string;
  contactoRef?: string;
  
  observations: string;

  bereavementProtocol?: BereavementProtocol;
  
  createdAt: string;
  updatedAt: string;
}

export type PatientInput = Omit<Patient, 'id' | 'createdAt' | 'updatedAt'>;