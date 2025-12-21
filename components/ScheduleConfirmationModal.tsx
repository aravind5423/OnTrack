import React, { useMemo } from 'react';
import { ScheduleUpdate, ServiceStatus, Line } from '../types';
import { XIcon } from './icons/XIcon';
import { CheckIcon } from './icons/CheckIcon';
import { TrainIcon } from './icons/TrainIcon';
import { StandbyIcon } from './icons/StandbyIcon';
import { WrenchIcon } from './icons/WrenchIcon';

interface ScheduleConfirmationModalProps {
  plan: ScheduleUpdate[];
  reasoning: string;
  onClose: () => void;
  onConfirm: () => void;
}

const Category: React.FC<{ title: string; count: number; colorClass: string; icon: React.ReactNode; children: React.ReactNode }> = ({ title, count, colorClass, icon, children }) => (
    <div className="bg-slate-50/50 rounded-2xl border border-slate-100 overflow-hidden">
        <div className={`flex items-center justify-between px-6 py-4 border-b border-slate-100 ${colorClass}`}>
            <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                    {icon}
                </div>
                <h4 className="text-sm font-black uppercase tracking-widest">{title}</h4>
            </div>
            <span className="text-xs font-black bg-white/20 px-3 py-1 rounded-full">{count} Assets</span>
        </div>
        <div className="p-6">
            {children}
        </div>
    </div>
);

const TrainLineGroup: React.FC<{ line: Line; trains: string[] }> = ({ line, trains }) => {
    const lineColors = {
        [Line.BLUE]: 'border-blue-500 text-blue-700 bg-blue-50',
        [Line.GREEN]: 'border-green-500 text-green-700 bg-green-50',
        [Line.RED]: 'border-red-500 text-red-700 bg-red-50',
    };
    return (
        <div className="space-y-3">
            <h5 className={`text-[10px] font-black uppercase tracking-tighter px-3 py-1 rounded-lg border-l-4 inline-block ${lineColors[line]}`}>
                {line}
            </h5>
            <div className="flex flex-wrap gap-2">
                {trains.map(id => (
                    <span key={id} className="px-3 py-1.5 bg-white border border-slate-200 text-slate-800 text-xs font-bold rounded-lg shadow-sm">
                        {id}
                    </span>
                ))}
            </div>
        </div>
    );
};

export const ScheduleConfirmationModal: React.FC<ScheduleConfirmationModalProps> = ({ plan, reasoning, onClose, onConfirm }) => {
  interface GroupedPlan {
    revenue: Record<string, string[]>;
    standby: string[];
    maintenance: string[];
  }

  const groupedPlan = useMemo<GroupedPlan>(() => {
    const revenue: Record<string, string[]> = {};
    const standby: string[] = [];
    const maintenance: string[] = [];

    plan.forEach(update => {
      switch (update.status) {
        case ServiceStatus.REVENUE_SERVICE:
          if (update.line) {
            const lineKey = String(update.line);
            if (!revenue[lineKey]) revenue[lineKey] = [];
            revenue[lineKey].push(update.trainId);
          }
          break;
        case ServiceStatus.STANDBY:
          standby.push(update.trainId);
          break;
        case ServiceStatus.MAINTENANCE:
          maintenance.push(update.trainId);
          break;
      }
    });

    return { revenue, standby, maintenance };
  }, [plan]);

  const totalRevenue = Object.values(groupedPlan.revenue).reduce((acc, val) => acc + (val?.length || 0), 0);

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-[100] animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl m-auto transform transition-all flex flex-col max-h-[90vh] border border-slate-200 overflow-hidden" onClick={e => e.stopPropagation()}>
        <header className="px-10 py-8 border-b border-slate-100 flex items-center justify-between">
            <div>
                <h3 className="text-3xl font-light text-slate-900 tracking-tight">AI Induction Plan</h3>
                <p className="text-sm text-slate-500 mt-1">Reviewing proposed shift deployment strategy</p>
            </div>
            <button type="button" onClick={onClose} className="w-12 h-12 flex items-center justify-center rounded-2xl bg-slate-50 text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-all">
                <XIcon className="w-6 h-6" />
            </button>
        </header>

        <main className="px-10 py-8 flex-1 overflow-y-auto space-y-10">
            <div className="bg-blue-600 rounded-[2rem] p-8 text-white relative overflow-hidden shadow-xl shadow-blue-200">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none" />
                <h4 className="text-[10px] font-black uppercase tracking-[0.3em] mb-3 opacity-80">AI Strategy Reasoning</h4>
                <p className="text-lg font-light leading-relaxed">{reasoning}</p>
            </div>

            <div className="grid grid-cols-1 gap-8">
                {totalRevenue > 0 && (
                    <Category title="Revenue Service" count={totalRevenue} colorClass="bg-green-600 text-white" icon={<TrainIcon className="w-5 h-5"/>}>
                       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {Object.entries(groupedPlan.revenue).map(([line, trains]) => (
                                trains && <TrainLineGroup key={line} line={line as Line} trains={[...trains].sort()} />
                            ))}
                       </div>
                    </Category>
                )}
                
                {groupedPlan.standby.length > 0 && (
                    <Category title="Standby Reserved" count={groupedPlan.standby.length} colorClass="bg-amber-500 text-white" icon={<StandbyIcon className="w-5 h-5"/>}>
                        <div className="flex flex-wrap gap-2">
                            {[...groupedPlan.standby].sort().map(id => (
                                <span key={id} className="px-4 py-2 bg-white border border-slate-200 text-slate-800 text-xs font-bold rounded-xl shadow-sm">{id}</span>
                            ))}
                        </div>
                    </Category>
                )}

                {groupedPlan.maintenance.length > 0 && (
                    <Category title="Maintenance Required" count={groupedPlan.maintenance.length} colorClass="bg-red-600 text-white" icon={<WrenchIcon className="w-5 h-5"/>}>
                        <div className="flex flex-wrap gap-2">
                            {[...groupedPlan.maintenance].sort().map(id => (
                                <span key={id} className="px-4 py-2 bg-white border border-red-100 text-red-600 text-xs font-bold rounded-xl shadow-sm">{id}</span>
                            ))}
                        </div>
                    </Category>
                )}
            </div>
        </main>

        <footer className="bg-slate-50/80 backdrop-blur-md px-10 py-8 flex justify-end gap-4 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-8 py-4 bg-white border border-slate-200 text-slate-700 font-bold text-xs uppercase tracking-widest rounded-2xl hover:bg-slate-100 transition-all flex items-center gap-2">
            Abort Plan
          </button>
          <button type="button" onClick={onConfirm} className="px-8 py-4 bg-slate-900 text-white font-bold text-xs uppercase tracking-widest rounded-2xl hover:bg-black transition-all flex items-center gap-3 shadow-2xl shadow-slate-200">
            <CheckIcon className="w-4 h-4 text-green-400"/>
            Deploy Induction Plan
          </button>
        </footer>
      </div>
    </div>
  );
};