import React from 'react';
import { TrainIcon } from './icons/TrainIcon';

export const Header: React.FC = () => {
  return (
    <header className="flex items-center gap-3">
      <div className="w-10 h-10 bg-slate-900 rounded-lg flex items-center justify-center">
          <TrainIcon className="h-6 w-6 text-white" />
      </div>
      <h1 className="text-2xl font-bold text-slate-900 tracking-tight">OnTrack</h1>
    </header>
  );
};