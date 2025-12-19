import React from 'react';
import { TrainsetCard } from './TrainsetCard';
import { Trainset, ServiceStatus, MaximoStatus, CleaningStatus } from '../types';

interface DashboardProps {
  trainsets: Trainset[];
  highlightedTrainId: string | null;
  onStatusUpdate: (trainId: string, newStatus: ServiceStatus) => void;
  onSystemStatusUpdate: (trainId: string, field: 'maximoStatus' | 'cleaningStatus', value: MaximoStatus | CleaningStatus) => void;
  onRenewCertificate: (trainId: string, department: 'Rolling-Stock' | 'Signalling' | 'Telecom') => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ trainsets, highlightedTrainId, onStatusUpdate, onSystemStatusUpdate, onRenewCertificate }) => {
  return (
    <section>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-6">Trainset Fleet Status</h2>
        {trainsets.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {trainsets.map(trainset => (
              <TrainsetCard 
                key={trainset.id} 
                trainset={trainset} 
                isHighlighted={trainset.id === highlightedTrainId}
                onStatusUpdate={onStatusUpdate}
                onSystemStatusUpdate={onSystemStatusUpdate}
                onRenewCertificate={onRenewCertificate}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-lg border border-slate-200 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-800">No trainsets match the current filter.</h3>
            <p className="text-sm text-slate-500 mt-1">Try adjusting your filters or clearing them to see all trainsets.</p>
          </div>
        )}
    </section>
  );
};