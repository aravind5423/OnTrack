import React from 'react';
import { TrainIcon } from './icons/TrainIcon';
import { auth } from '../services/firebase';
import { signOut, User } from 'firebase/auth';

interface HeaderProps {
  user?: User | null;
}

export const Header: React.FC<HeaderProps> = ({ user }) => {
  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <header className="flex items-center justify-between w-full">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-slate-900 rounded-lg flex items-center justify-center">
            <TrainIcon className="h-6 w-6 text-white" />
        </div>
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight leading-none">OnTrack</h1>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Fleet Intelligence v3.0</span>
        </div>
      </div>
      
      {user && (
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-sm font-semibold text-slate-900">{user.email?.split('@')[0]}</span>
            <span className="text-[10px] text-slate-400 font-medium">{user.email}</span>
          </div>
          <button 
            onClick={handleSignOut}
            className="px-4 py-2 text-sm font-semibold text-slate-600 border border-slate-200 rounded-full hover:bg-slate-50 transition-colors"
          >
            Sign Out
          </button>
        </div>
      )}
    </header>
  );
};