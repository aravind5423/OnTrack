import React, { useMemo } from 'react';
import { Trainset, ServiceStatus } from '../types';
import { TrainIcon } from './icons/TrainIcon';
import { WrenchIcon } from './icons/WrenchIcon';
import { StandbyIcon } from './icons/StandbyIcon';

interface StatusSummaryProps {
  trainsets: Trainset[];
}

export const StatusSummary: React.FC<StatusSummaryProps> = ({ trainsets }) => {
  const summary = useMemo(() => {
    return trainsets.reduce(
      (acc, train) => {
        acc[train.status] = (acc[train.status] || 0) + 1;
        return acc;
      },
      {} as Record<ServiceStatus, number>
    );
  }, [trainsets]);

  const summaryItems = [
    {
      status: ServiceStatus.REVENUE_SERVICE,
      count: summary[ServiceStatus.REVENUE_SERVICE] || 0,
      icon: <TrainIcon className="w-6 h-6" />,
      color: "text-green-600",
      bgColor: "bg-green-100",
    },
    {
      status: ServiceStatus.STANDBY,
      count: summary[ServiceStatus.STANDBY] || 0,
      icon: <StandbyIcon className="w-6 h-6" />,
      color: "text-yellow-600",
      bgColor: "bg-yellow-100",
    },
    {
      status: ServiceStatus.MAINTENANCE,
      count: summary[ServiceStatus.MAINTENANCE] || 0,
      icon: <WrenchIcon className="w-6 h-6" />,
      color: "text-red-600",
      bgColor: "bg-red-100",
    },
  ];

  return (
    <section>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {summaryItems.map(item => (
            <div key={item.status} className="bg-white rounded-xl p-5 flex items-center gap-5 border border-slate-200 shadow-sm">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${item.bgColor} ${item.color}`}>
                {item.icon}
              </div>
              <div>
                  <div className="text-3xl font-bold text-slate-900">{item.count}</div>
                  <div className={`text-sm font-semibold text-slate-500`}>{item.status}</div>
              </div>
            </div>
        ))}
        </div>
    </section>
  );
};
