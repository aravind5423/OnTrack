import React from 'react';
import { Filter, ServiceStatus } from '../types';
import { XIcon } from './icons/XIcon';
import { SparklesIcon } from './icons/SparklesIcon';

interface FilterBarProps {
  activeFilter: Filter | null;
  setFilter: (filter: Filter | null) => void;
  clearFilter: () => void;
  onGenerateSchedule: () => void;
}

const filterOptions: { label: string; value: ServiceStatus | 'ALL' }[] = [
    { label: 'All', value: 'ALL' },
    { label: 'Revenue Service', value: ServiceStatus.REVENUE_SERVICE },
    { label: 'Standby', value: ServiceStatus.STANDBY },
    { label: 'Maintenance', value: ServiceStatus.MAINTENANCE },
];

export const FilterBar: React.FC<FilterBarProps> = ({ activeFilter, setFilter, clearFilter, onGenerateSchedule }) => {
    const isPresetActive = activeFilter?.field === 'status';

    const handleFilterClick = (value: ServiceStatus | 'ALL') => {
        if (value === 'ALL') {
            clearFilter();
        } else {
            setFilter({ field: 'status', value });
        }
    };
    
    const getIsActive = (value: ServiceStatus | 'ALL') => {
        if (value === 'ALL') return !activeFilter;
        return activeFilter?.field === 'status' && activeFilter?.value === value;
    }

    return (
        <div className="flex flex-wrap items-center justify-between gap-6 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400 mr-2">Quick View</span>
                {filterOptions.map(option => {
                    const isActive = getIsActive(option.value);
                    return (
                        <button
                            key={option.label}
                            onClick={() => handleFilterClick(option.value)}
                            className={`px-5 py-2 text-xs font-bold rounded-xl transition-all duration-300 ${
                                isActive 
                                ? 'bg-slate-900 text-white shadow-lg shadow-slate-200'
                                : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                            }`}
                        >
                            {option.label}
                        </button>
                    );
                })}

                {activeFilter && !isPresetActive && (
                     <div className="bg-blue-600 text-white text-[10px] font-black uppercase tracking-wider px-4 py-2 rounded-xl flex items-center gap-2 animate-fade-in shadow-lg shadow-blue-100">
                        <span>{activeFilter.field}: {String(activeFilter.value)}</span>
                        <button onClick={clearFilter} className="hover:opacity-70 transition-opacity">
                            <XIcon className="w-3.5 h-3.5" />
                        </button>
                    </div>
                )}
            </div>
            
            <button
                onClick={onGenerateSchedule}
                className="group relative inline-flex items-center gap-3 px-8 py-3.5 text-xs font-black uppercase tracking-widest rounded-2xl transition-all duration-500 bg-slate-900 text-white hover:bg-black hover:shadow-2xl overflow-hidden"
            >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                <SparklesIcon className="w-4 h-4 relative z-10 animate-pulse text-blue-400" />
                <span className="relative z-10">Generate Schedule</span>
                <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-blue-500 to-purple-500 scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-700" />
            </button>
        </div>
    );
};