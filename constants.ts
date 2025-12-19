
import { Trainset, ServiceStatus, CertificateStatus, JobCardStatus, CleaningStatus, Line, Depot, MaximoStatus } from './types';

const generateRandomDate = (daysAhead: number) => {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return date.toISOString().split('T')[0];
};

const getRandomCertStatusForHealthyTrain = (): CertificateStatus => {
    // Cannot be EXPIRED
    return Math.random() > 0.2 ? CertificateStatus.VALID : CertificateStatus.EXPIRING_SOON;
}

const lines = [Line.BLUE, Line.GREEN, Line.RED];
const depots = [Depot.ALUVA, Depot.MUTTOM];

const totalTrainsets = 40;
const maintenanceTrainCount = Math.floor(8 + Math.random() * 3); // Randomly 8, 9, or 10
const nonMaintenanceTrainCount = totalTrainsets - maintenanceTrainCount;
const revenueServiceCount = Math.ceil(nonMaintenanceTrainCount / 2);
const standbyCount = nonMaintenanceTrainCount - revenueServiceCount;

export const INITIAL_TRAINSETS: Trainset[] = Array.from({ length: totalTrainsets }, (_, i) => {
  const id = `T-${101 + i}`;
  
  let status: ServiceStatus;
  let line: Line | null = null;
  let jobCardStatus: JobCardStatus;
  let certificates: Trainset['certificates'];
  let maximoStatus: MaximoStatus;

  // Assign statuses deterministically based on counts
  if (i < maintenanceTrainCount) {
    status = ServiceStatus.MAINTENANCE;
    
    // Create at least one alert condition to justify maintenance status
    jobCardStatus = JobCardStatus.CLOSED;
    certificates = [
      { department: 'Rolling-Stock' as const, status: CertificateStatus.VALID, validUntil: generateRandomDate(60) },
      { department: 'Signalling' as const, status: CertificateStatus.VALID, validUntil: generateRandomDate(60) },
      { department: 'Telecom' as const, status: CertificateStatus.VALID, validUntil: generateRandomDate(60) },
    ];
    maximoStatus = MaximoStatus.OPERATIONAL;
    
    const alertType = i % 3; // Distribute the alert types
    if (alertType === 0) {
        jobCardStatus = JobCardStatus.OPEN;
    } else if (alertType === 1) {
        certificates[i % 3].status = CertificateStatus.EXPIRED;
    } else {
        maximoStatus = MaximoStatus.IN_MAINTENANCE;
    }

  } else if (i < maintenanceTrainCount + revenueServiceCount) {
    status = ServiceStatus.REVENUE_SERVICE;
    line = lines[ (i - maintenanceTrainCount) % 3 ]; // Distribute lines
    
    // Ensure no alert conditions
    jobCardStatus = JobCardStatus.CLOSED;
    certificates = [
      { department: 'Rolling-Stock' as const, status: getRandomCertStatusForHealthyTrain(), validUntil: generateRandomDate(Math.floor(15 + Math.random() * 75)) },
      { department: 'Signalling' as const, status: getRandomCertStatusForHealthyTrain(), validUntil: generateRandomDate(Math.floor(15 + Math.random() * 75)) },
      { department: 'Telecom' as const, status: getRandomCertStatusForHealthyTrain(), validUntil: generateRandomDate(Math.floor(15 + Math.random() * 75)) },
    ];
    maximoStatus = MaximoStatus.OPERATIONAL;

  } else {
    status = ServiceStatus.STANDBY;
    line = null;

    // Ensure no alert conditions
    jobCardStatus = JobCardStatus.CLOSED;
    certificates = [
      { department: 'Rolling-Stock' as const, status: getRandomCertStatusForHealthyTrain(), validUntil: generateRandomDate(Math.floor(15 + Math.random() * 75)) },
      { department: 'Signalling' as const, status: getRandomCertStatusForHealthyTrain(), validUntil: generateRandomDate(Math.floor(15 + Math.random() * 75)) },
      { department: 'Telecom' as const, status: getRandomCertStatusForHealthyTrain(), validUntil: generateRandomDate(Math.floor(15 + Math.random() * 75)) },
    ];
    maximoStatus = MaximoStatus.OPERATIONAL;
  }

  const mileage = Math.floor(50000 + Math.random() * 150000);
  const contractHours = Math.random() > 0.3 ? 1000 : 0;
  
  return {
    id,
    status,
    mileage,
    certificates,
    jobCardStatus,
    branding: {
      advertiser: contractHours > 0 ? `Brand ${String.fromCharCode(65 + (i % 26))}` : null,
      exposureHours: contractHours > 0 ? Math.floor(Math.random() * contractHours) : 0,
      contractHours: contractHours,
    },
    cleaningStatus: Math.random() > 0.5 ? CleaningStatus.COMPLETED : CleaningStatus.PENDING,
    bayPosition: `IBL-${Math.floor(1 + Math.random() * 10)}`,
    line,
    depot: depots[i % 2],
    maximoStatus,
  };
});
