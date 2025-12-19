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

export type ConfirmableAction =
  | { action: 'UPDATE_TRAIN'; payload: { trainId: string; field: string; value: any } }
  | { action: 'APPLY_FILTER'; payload: { field: string; value: any } }
  | { action: 'CLEAR_FILTER'; payload: Record<string, never> }
  | { action: 'SUGGEST_PLAN'; payload: Array<{ trainId: string; field: string; value: any }> }
  | { action: 'SHOW_FORM'; payload: { formType: 'RENEW_CERTIFICATE' | 'CLOSE_JOB_CARD'; trainId: string; details: any } };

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