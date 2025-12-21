export enum ServiceStatus {
  REVENUE_SERVICE = 'Revenue Service',
  STANDBY = 'Standby',
  MAINTENANCE = 'Maintenance',
}

export enum CertificateStatus {
  VALID = 'Valid',
  EXPIRING_SOON = 'Expiring Soon',
  EXPIRED = 'Expired',
}

export enum JobCardStatus {
  OPEN = 'Open',
  CLOSED = 'Closed',
}

export enum CleaningStatus {
  PENDING = 'Pending',
  COMPLETED = 'Completed',
}

export enum Line {
  BLUE = 'Blue Line',
  GREEN = 'Green Line',
  RED = 'Red Line',
}

export enum Depot {
  ALUVA = 'Aluva',
  MUTTOM = 'Muttom',
}

export enum MaximoStatus {
  OPERATIONAL = 'Operational',
  IN_MAINTENANCE = 'In Maintenance',
}

export interface Certificate {
  department: 'Rolling-Stock' | 'Signalling' | 'Telecom';
  status: CertificateStatus;
  validUntil: string;
}

export interface Trainset {
  id: string;
  status: ServiceStatus;
  mileage: number;
  certificates: Certificate[];
  jobCardStatus: JobCardStatus;
  branding: {
    advertiser: string | null;
    exposureHours: number;
    contractHours: number;
  };
  cleaningStatus: CleaningStatus;
  bayPosition: string;
  line: Line | null;
  depot: Depot;
  maximoStatus: MaximoStatus;
}

export type TrainsetKey = keyof Trainset | 'alerts';

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export type ConfirmableAction =
  | { action: 'UPDATE_TRAIN'; payload: { trainId: string; updates: Partial<Trainset> } }
  | { action: 'APPLY_FILTER'; payload: { field: string; value: any } }
  | { action: 'CLEAR_FILTER'; payload: Record<string, never> }
  | { action: 'SUGGEST_PLAN'; payload: Array<{ trainId: string; field: string; value: any }> }
  | { action: 'SHOW_FORM'; payload: { formType: 'RENEW_CERTIFICATE' | 'CLOSE_JOB_CARD'; trainId: string; details: any } }
  | { action: 'CHAT'; payload: { text: string } };

export type AIAction =
  | ConfirmableAction
  | { action: 'ERROR'; payload: { message: string } };

export interface Filter {
    field: TrainsetKey;
    value: any;
}

export interface ChatMessage {
  sender: 'user' | 'ai' | 'system';
  text: string;
  action?: ConfirmableAction;
  trainId?: string;
  sources?: GroundingChunk[];
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  details: string;
  type: 'manual' | 'ai' | 'system';
}

export interface ScheduleUpdate {
  trainId: string;
  status: ServiceStatus;
  line: Line | null;
}

export interface SchedulePlan {
  plan: ScheduleUpdate[];
  reasoning: string;
}