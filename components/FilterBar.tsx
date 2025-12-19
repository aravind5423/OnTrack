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
    
    // A preset filter is one that corresponds to one of the main buttons.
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
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
                <span className="text-base font-semibold text-slate-600 mr-2">Filters:</span>
                {filterOptions.map(option => {
                    const isActive = getIsActive(option.value);
                    
                    return (
                        <button
                            key={option.label}
                            onClick={() => handleFilterClick(option.value)}
                            className={`px-4 py-2 text-sm font-semibold rounded-full transition-colors duration-200 ${
                                isActive 
                                ? 'bg-slate-900 text-white'
                                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
                            }`}
                        >
                            {option.label}
                        </button>
                    );
                })}

                {/* This section now correctly displays ANY filter that isn't a status preset button */}
                {activeFilter && !isPresetActive && (
                     <div className="bg-blue-100 text-blue-800 text-sm font-semibold px-4 py-2 rounded-full flex items-center gap-2 animate-fade-in border border-blue-200">
                        <span>AI Filter: <span className="font-bold capitalize">{activeFilter.field} = {String(activeFilter.value)}</span></span>
                        <button onClick={clearFilter} className="ml-1 p-0.5 rounded-full text-blue-500 hover:bg-blue-200 hover:text-blue-800 transition-colors">
                            <XIcon className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>
            
            <button
                onClick={onGenerateSchedule}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors duration-200 bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
            >
                <SparklesIcon className="w-4 h-4" />
                Generate Schedule
            </button>
        </div>
    );
};