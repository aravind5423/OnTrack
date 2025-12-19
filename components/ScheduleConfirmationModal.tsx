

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

const Category: React.FC<{ title: string; count: number; icon: React.ReactNode; children: React.ReactNode }> = ({ title, count, icon, children }) => (
    <div>
        <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">{icon}</div>
            <h4 className="text-lg font-bold text-slate-800">{title} <span className="text-base font-medium text-slate-500">({count})</span></h4>
        </div>
        <div className="pl-11 space-y-2">
            {children}
        </div>
    </div>
);

const TrainLineGroup: React.FC<{ line: Line; trains: string[] }> = ({ line, trains }) => {
    const lineColors = {
        [Line.BLUE]: 'border-blue-500',
        [Line.GREEN]: 'border-green-500',
        [Line.RED]: 'border-red-500',
    };
    return (
        <div>
            <h5 className={`text-sm font-semibold text-slate-600 mb-2 pb-1 border-b-2 ${lineColors[line]}`}>{line}</h5>
            <div className="flex flex-wrap gap-2">
                {trains.map(id => (
                    <span key={id} className="px-2.5 py-1 bg-slate-100 text-slate-800 text-xs font-bold rounded-md">{id}</span>
                ))}
            </div>
        </div>
    );
};


export const ScheduleConfirmationModal: React.FC<ScheduleConfirmationModalProps> = ({ plan, reasoning, onClose, onConfirm }) => {
  // FIX: Add explicit type to useMemo to fix type inference issues where properties were being inferred as `unknown`.
  const groupedPlan = useMemo<{
    revenue: { [key in Line]?: string[] };
    standby: string[];
    maintenance: string[];
  }>(() => {
    const revenue: { [key in Line]?: string[] } = {};
    const standby: string[] = [];
    const maintenance: string[] = [];

    plan.forEach(update => {
      switch (update.status) {
        case ServiceStatus.REVENUE_SERVICE:
          if (update.line) {
            if (!revenue[update.line]) {
              revenue[update.line] = [];
            }
            revenue[update.line]!.push(update.trainId);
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

  // FIX: With `groupedPlan` correctly typed, `Object.values` returns `(string[] | undefined)[]`.
  // Use optional chaining (`?.`) for safe access to `.length`, fixing the `unknown` type error.
  const totalRevenue = Object.values(groupedPlan.revenue).reduce((acc, val) => acc + (val?.length || 0), 0);

  return (
    <div 
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in"
      onClick={onClose}
    >
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in {
          animation: fade-in 0.2s ease-out forwards;
        }
      `}</style>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl m-auto transform transition-all flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
        <header className="p-6 border-b border-slate-200">
            <div className="flex items-start justify-between">
                <div>
                    <h3 className="text-xl font-bold text-slate-900">AI Generated Induction Plan</h3>
                    <p className="text-sm text-slate-500">Please review the proposed schedule before applying.</p>
                </div>
                <button type="button" onClick={onClose} className="p-1 rounded-full text-slate-400 hover:bg-slate-100">
                    <XIcon className="w-5 h-5" />
                </button>
            </div>
        </header>
        <main className="p-6 flex-1 overflow-y-auto space-y-6">
            <div>
                <h4 className="text-base font-semibold text-slate-900 mb-2">AI Reasoning</h4>
                <blockquote className="border-l-4 border-blue-500 bg-blue-50 p-4 text-sm text-blue-800 rounded-r-lg">
                    {reasoning}
                </blockquote>
            </div>

            <div className="space-y-6">
                <Category title="Revenue Service" count={totalRevenue} icon={<TrainIcon className="w-5 h-5"/>}>
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {Object.entries(groupedPlan.revenue).map(([line, trains]) => (
                            trains && <TrainLineGroup key={line} line={line as Line} trains={trains.sort()} />
                        ))}
                   </div>
                </Category>
                
                {/* FIX: Removed unnecessary cast, as `groupedPlan.standby` is now correctly typed as `string[]`. */}
                <Category title="Standby" count={groupedPlan.standby.length} icon={<StandbyIcon className="w-5 h-5"/>}>
                    <div className="flex flex-wrap gap-2">
                        {/* FIX: Removed unnecessary cast to fix `.sort()` on `unknown` type error. */}
                        {groupedPlan.standby.sort().map(id => (
                            <span key={id} className="px-2.5 py-1 bg-slate-100 text-slate-800 text-xs font-bold rounded-md">{id}</span>
                        ))}
                    </div>
                </Category>

                {/* FIX: Removed unnecessary cast, as `groupedPlan.maintenance` is now correctly typed as `string[]`. */}
                <Category title="Maintenance" count={groupedPlan.maintenance.length} icon={<WrenchIcon className="w-5 h-5"/>}>
                    <div className="flex flex-wrap gap-2">
                         {/* FIX: Removed unnecessary cast. */}
                        {groupedPlan.maintenance.sort().map(id => (
                            <span key={id} className="px-2.5 py-1 bg-red-100 text-red-800 text-xs font-bold rounded-md">{id}</span>
                        ))}
                    </div>
                </Category>
            </div>
        </main>
        <footer className="bg-slate-50 px-6 py-4 flex justify-end gap-3 rounded-b-xl border-t border-slate-200">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-300 rounded-lg bg-white text-slate-700 font-semibold text-sm hover:bg-slate-50 transition-colors flex items-center gap-2">
            <XIcon className="w-4 h-4"/>
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold text-sm hover:bg-blue-700 transition-colors flex items-center gap-2">
            <CheckIcon className="w-4 h-4"/>
            Confirm & Apply Schedule
          </button>
        </footer>
      </div>
    </div>
  );
};