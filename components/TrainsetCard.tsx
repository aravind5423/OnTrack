
import React from 'react';
import { Trainset, ServiceStatus, CertificateStatus, JobCardStatus, CleaningStatus, MaximoStatus } from '../types';
import { AlertIcon } from './icons/AlertIcon';

interface TrainsetCardProps {
  trainset: Trainset;
  isHighlighted?: boolean;
  onStatusUpdate: (trainId: string, newStatus: ServiceStatus) => void;
  onSystemStatusUpdate: (trainId: string, field: 'maximoStatus' | 'cleaningStatus', value: MaximoStatus | CleaningStatus) => void;
  onRenewCertificate: (trainId: string, department: 'Rolling-Stock' | 'Signalling' | 'Telecom') => void;
}

const getStatusStyles = (status: ServiceStatus) => {
  switch (status) {
    case ServiceStatus.REVENUE_SERVICE:
      return {
        barClass: 'bg-green-500',
        selectClasses: 'bg-green-100 text-green-700',
        iconClasses: 'text-green-700'
      };
    case ServiceStatus.STANDBY:
      return {
        barClass: 'bg-yellow-500',
        selectClasses: 'bg-yellow-100 text-yellow-700',
        iconClasses: 'text-yellow-700'
      };
    case ServiceStatus.MAINTENANCE:
      return {
        barClass: 'bg-red-500',
        selectClasses: 'bg-red-100 text-red-700',
        iconClasses: 'text-red-700'
      };
    default:
      return {
        barClass: 'bg-slate-400',
        selectClasses: 'bg-gray-100 text-gray-700',
        iconClasses: 'text-gray-700'
      };
  }
};

const getCleaningStatusStyles = (status: CleaningStatus) => {
    return status === CleaningStatus.PENDING ? 'text-yellow-700' : 'text-slate-800';
}

const getJobCardStatusStyles = (status: JobCardStatus) => {
    return status === JobCardStatus.OPEN ? 'text-red-700' : 'text-slate-800';
}

const getMaximoStatusStyles = (status: MaximoStatus) => {
    return status === MaximoStatus.IN_MAINTENANCE ? 'text-red-700' : 'text-green-700';
}

const ProgressBar: React.FC<{ value: number, max: number }> = ({ value, max }) => {
    const percentage = max > 0 ? (value / max) * 100 : 0;
    return (
        <div className="w-full bg-slate-200 rounded-full h-1.5">
            <div className="bg-slate-800 h-1.5 rounded-full" style={{ width: `${percentage}%` }}></div>
        </div>
    );
};

export const TrainsetCard: React.FC<TrainsetCardProps> = ({ trainset, isHighlighted, onStatusUpdate, onSystemStatusUpdate, onRenewCertificate }) => {
  const statusStyleInfo = getStatusStyles(trainset.status);

  const alertMessage = (() => {
    if (trainset.jobCardStatus === JobCardStatus.OPEN) return 'Open Job Card';
    if (trainset.certificates.some(c => c.status === CertificateStatus.EXPIRED)) return 'Expired Certificate';
    if (trainset.maximoStatus === MaximoStatus.IN_MAINTENANCE) return 'Maximo: In Maintenance';
    return null;
  })();
  
  const hasAlert = !!alertMessage;

  const highlightClasses = isHighlighted ? 'border-2 border-blue-500 shadow-xl ring-4 ring-blue-500/20' : 'border border-slate-200 shadow-sm';

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onStatusUpdate(trainset.id, e.target.value as ServiceStatus);
  };
  
  const handleSystemStatusChange = (
    e: React.ChangeEvent<HTMLSelectElement>, 
    field: 'maximoStatus' | 'cleaningStatus'
  ) => {
    onSystemStatusUpdate(trainset.id, field, e.target.value as MaximoStatus | CleaningStatus);
  };


  return (
    <div className={`bg-white rounded-xl overflow-hidden flex flex-col transition-all duration-300 ${highlightClasses}`}>
      <div className={`h-2 w-full ${statusStyleInfo.barClass}`}></div>
      <div className="p-5 flex flex-col gap-4">
        {alertMessage && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-red-50 border border-red-200">
              <AlertIcon className="w-5 h-5 text-red-600 flex-shrink-0" />
              <span className="text-sm font-semibold text-red-700">{alertMessage}</span>
            </div>
        )}

        <div className="flex justify-between items-start">
          <h3 className="font-bold text-2xl text-slate-900">{trainset.id}</h3>
          <div className="relative">
            <select
                value={trainset.status}
                onChange={handleStatusChange}
                className={`pl-3 pr-8 py-1 rounded-full text-xs font-semibold appearance-none focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 cursor-pointer ${statusStyleInfo.selectClasses}`}
                aria-label={`Update status for train ${trainset.id}`}
            >
                <option value={ServiceStatus.REVENUE_SERVICE} disabled={hasAlert} title={hasAlert ? "Cannot enter service with active alerts" : ""}>
                    Revenue Service
                </option>
                <option value={ServiceStatus.STANDBY}>Standby</option>
                <option value={ServiceStatus.MAINTENANCE}>Maintenance</option>
            </select>
            <div className={`pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 ${statusStyleInfo.iconClasses}`}>
                <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
            </div>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
              <span className="text-slate-500">Mileage</span>
              <span className="font-semibold text-slate-800">{trainset.mileage.toLocaleString()} km</span>
          </div>
          <div className="flex justify-between">
              <span className="text-slate-500">Depot</span>
              <span className="font-semibold text-slate-800">{trainset.depot}</span>
          </div>
          <div className="flex justify-between">
              <span className="text-slate-500">Line</span>
              <span className="font-semibold text-slate-800">{trainset.line ?? 'N/A'}</span>
          </div>
          <div className="flex justify-between">
              <span className="text-slate-500">Bay Position</span>
              <span className="font-semibold text-slate-800">{trainset.bayPosition}</span>
          </div>
          {trainset.branding.advertiser && (
              <div className="flex justify-between">
                  <span className="text-slate-500">Branding</span>
                  <span className="font-semibold text-slate-800">{trainset.branding.advertiser}</span>
              </div>
          )}
        </div>

        {trainset.branding.advertiser && (
          <div className="space-y-1.5 pt-2">
              <ProgressBar value={trainset.branding.exposureHours} max={trainset.branding.contractHours} />
              <div className="text-right text-xs text-slate-400 font-medium">{trainset.branding.exposureHours} / {trainset.branding.contractHours} hrs</div>
          </div>
        )}

        <div className="pt-4 mt-2 border-t border-slate-200/80 space-y-2 text-sm">
          <h4 className="text-base font-semibold text-slate-900 mb-2">System Status</h4>
          <div className="flex justify-between items-center">
              <span className="text-slate-500">Job Card</span>
              <span className={`font-semibold ${getJobCardStatusStyles(trainset.jobCardStatus)}`}>{trainset.jobCardStatus}</span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-slate-500">IBM Maximo</span>
            <div className="relative">
              <select
                value={trainset.maximoStatus}
                onChange={(e) => handleSystemStatusChange(e, 'maximoStatus')}
                className={`w-full appearance-none bg-transparent pr-5 text-right font-semibold focus:outline-none cursor-pointer ${getMaximoStatusStyles(trainset.maximoStatus)}`}
                aria-label={`Update IBM Maximo status for ${trainset.id}`}
              >
                <option value={MaximoStatus.OPERATIONAL}>Operational</option>
                <option value={MaximoStatus.IN_MAINTENANCE}>In Maintenance</option>
              </select>
              <div className={`pointer-events-none absolute inset-y-0 right-0 flex items-center ${getMaximoStatusStyles(trainset.maximoStatus)}`}>
                <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
              </div>
            </div>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Cleaning</span>
            <div className="relative">
              <select
                value={trainset.cleaningStatus}
                onChange={(e) => handleSystemStatusChange(e, 'cleaningStatus')}
                className={`w-full appearance-none bg-transparent pr-5 text-right font-semibold focus:outline-none cursor-pointer ${getCleaningStatusStyles(trainset.cleaningStatus)}`}
                aria-label={`Update cleaning status for ${trainset.id}`}
              >
                <option value={CleaningStatus.COMPLETED}>Completed</option>
                <option value={CleaningStatus.PENDING}>Pending</option>
              </select>
              <div className={`pointer-events-none absolute inset-y-0 right-0 flex items-center ${getCleaningStatusStyles(trainset.cleaningStatus)}`}>
                <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
              </div>
            </div>
          </div>
          
          {trainset.certificates.map(cert => {
              const isActionable = cert.status === CertificateStatus.EXPIRED || cert.status === CertificateStatus.EXPIRING_SOON;
              const styles = {
                [CertificateStatus.VALID]: { dot: 'bg-green-500', text: 'text-slate-800' },
                [CertificateStatus.EXPIRING_SOON]: { dot: 'bg-yellow-500', text: 'text-yellow-700' },
                [CertificateStatus.EXPIRED]: { dot: 'bg-red-500', text: 'text-red-700' },
              }[cert.status];
              
              return (
                <div key={cert.department} className="flex justify-between items-center">
                  <span className="text-slate-500">{cert.department} Cert.</span>
                  <div className="flex items-center gap-2">
                      <span className={`font-semibold ${styles.text}`}>{cert.status}</span>
                      <div className={`w-2 h-2 rounded-full ${styles.dot}`}></div>
                      {isActionable && (
                          <button 
                              onClick={() => onRenewCertificate(trainset.id, cert.department)}
                              className="ml-2 text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
                              aria-label={`Renew ${cert.department} certificate for train ${trainset.id}`}
                          >
                              Renew
                          </button>
                      )}
                  </div>
                </div>
              );
          })}
        </div>
      </div>
    </div>
  );
};
