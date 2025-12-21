import React from 'react';
import { ActivityLog } from '../types';

interface ActivityFeedProps {
  logs: ActivityLog[];
}

export const ActivityFeed: React.FC<ActivityFeedProps> = ({ logs }) => {
  return (
    <div className="flex flex-col h-full bg-slate-50">
      <header className="p-4 border-b border-slate-200 bg-white">
        <h2 className="font-bold text-lg text-slate-900">Activity Log</h2>
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Operational Audit Trail</p>
      </header>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {logs.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-sm italic">No activity recorded today.</div>
        ) : (
          logs.slice().reverse().map(log => (
            <div key={log.id} className="bg-white border border-slate-200 rounded-lg p-3 shadow-sm animate-fade-in">
              <div className="flex justify-between items-start mb-1">
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${
                  log.type === 'ai' ? 'bg-blue-100 text-blue-700' : 
                  log.type === 'manual' ? 'bg-orange-100 text-orange-700' : 
                  'bg-slate-100 text-slate-600'
                }`}>
                  {log.type}
                </span>
                <span className="text-[10px] text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</span>
              </div>
              <p className="text-xs font-bold text-slate-900">{log.action}</p>
              <p className="text-[11px] text-slate-600 mt-0.5">{log.details}</p>
              <div className="mt-2 pt-2 border-t border-slate-50 flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                <span className="text-[10px] text-slate-400 font-medium">{log.user}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};