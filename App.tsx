
import React, { useState, useMemo, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { AIAssistant } from './components/AIAssistant';
import { ActivityFeed } from './components/ActivityFeed';
import { Header } from './components/Header';
import { Trainset, AIAction, Filter, TrainsetKey, ServiceStatus, JobCardStatus, CertificateStatus, MaximoStatus, CleaningStatus, ScheduleUpdate, ActivityLog, Line } from './types';
import { StatusSummary } from './components/StatusSummary';
import { FilterBar } from './components/FilterBar';
import { ActionModal } from './components/ActionModal';
import { LandingPage } from './components/LandingPage';
import { LoginPage } from './components/LoginPage';
import { generateSchedule } from './services/geminiService';
import { GenerationLoader } from './components/GenerationLoader';
import { ScheduleConfirmationModal } from './components/ScheduleConfirmationModal';
import { auth } from './services/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { fleetService } from './services/fleetService';

type ModalState = {
  isOpen: true;
  formType: 'RENEW_CERTIFICATE' | 'CLOSE_JOB_CARD';
  trainId: string;
  details: any;
} | { isOpen: false };

type AppRoute = 'landing' | 'login' | 'dashboard';

const App: React.FC = () => {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<'ai' | 'logs'>('ai');

  const [trainsets, setTrainsets] = useState<Trainset[]>([]);
  const [filter, setFilter] = useState<Filter | null>(null);
  const [highlightedTrainId, setHighlightedTrainId] = useState<string | null>(null);
  const [modalState, setModalState] = useState<ModalState>({ isOpen: false });
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  const [isGeneratingSchedule, setIsGeneratingSchedule] = useState(false);
  const [schedulePlan, setSchedulePlan] = useState<ScheduleUpdate[] | null>(null);
  const [scheduleReasoning, setScheduleReasoning] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        setRoute('dashboard');
      } else if (route === 'dashboard') {
        setRoute('landing');
      }
      setIsInitializing(false);
    });
    return () => unsubscribe();
  }, [route]);

  useEffect(() => {
    let isMounted = true;
    let unsubTrains: (() => void) | undefined;
    let unsubLogs: (() => void) | undefined;

    if (!user) {
      setTrainsets([]);
      setLogs([]);
      return;
    }

    // Subscription logic wrapped to handle async initialization safely
    const setupSubscriptions = async () => {
      try {
        // Ensure the DB is seeded for the new user if it's empty
        await fleetService.seedDatabaseIfEmpty();
        
        // Double check we are still mounted and logged in before starting listeners
        if (isMounted && auth.currentUser) {
          unsubTrains = fleetService.subscribeToTrainsets(setTrainsets);
          unsubLogs = fleetService.subscribeToLogs(setLogs);
        }
      } catch (error) {
        console.error("Critical: Subscription setup failed:", error);
      }
    };

    setupSubscriptions();

    return () => {
      isMounted = false;
      if (unsubTrains) unsubTrains();
      if (unsubLogs) unsubLogs();
    };
  }, [user]);

  const addLog = async (action: string, details: string, type: 'manual' | 'ai' | 'system' = 'manual') => {
    await fleetService.addLog({
      timestamp: new Date().toISOString(),
      user: user?.email || 'System',
      action,
      details,
      type
    });
  };

  const handleAIAction = async (action: AIAction) => {
    switch (action.action) {
      case 'UPDATE_TRAIN': {
        const { trainId, updates: aiUpdates } = action.payload;
        const train = trainsets.find(t => t.id.toUpperCase() === trainId.toUpperCase());
        
        if (train) {
          const finalUpdates: Partial<Trainset> = { ...aiUpdates };
          
          if (finalUpdates.line && !finalUpdates.status) {
            finalUpdates.status = ServiceStatus.REVENUE_SERVICE;
          } else if (finalUpdates.status && finalUpdates.status !== ServiceStatus.REVENUE_SERVICE) {
            finalUpdates.line = null;
          } else if (finalUpdates.status === ServiceStatus.REVENUE_SERVICE && !finalUpdates.line && !train.line) {
            finalUpdates.line = Line.BLUE;
          }
          
          await fleetService.updateTrainset(train.id, finalUpdates);
          
          const detailStr = Object.entries(finalUpdates)
            .map(([k, v]) => `${k} to ${v}`)
            .join(', ');
          addLog(`AI Operation`, `Updated ${train.id}: ${detailStr}`, 'ai');
          
          setHighlightedTrainId(train.id);
          setTimeout(() => setHighlightedTrainId(null), 3000);
        }
        break;
      }
      case 'APPLY_FILTER': {
        const { field, value } = action.payload;
        setFilter({ field: field as TrainsetKey, value });
        addLog(`AI Filter`, `${field} filtered by ${value}`, 'ai');
        break;
      }
      case 'CLEAR_FILTER': {
        setFilter(null);
        addLog(`AI Filter`, `Cleared all constraints`, 'ai');
        break;
      }
      case 'SHOW_FORM': {
        setModalState({ 
          isOpen: true, 
          formType: action.payload.formType, 
          trainId: action.payload.trainId, 
          details: action.payload.details 
        });
        break;
      }
    }
  };
  
  const handleStatusUpdate = async (trainId: string, newStatus: ServiceStatus) => {
    const train = trainsets.find(t => t.id === trainId);
    if (!train) return;
    const updates: Partial<Trainset> = {
      status: newStatus,
      line: newStatus === ServiceStatus.REVENUE_SERVICE ? (train.line || Line.BLUE) : null
    };
    await fleetService.updateTrainset(trainId, updates);
    addLog(`Status Shift`, `${trainId} changed to ${newStatus}`, 'manual');
  };

  const filteredTrainsets = useMemo(() => {
    if (!filter) return trainsets;
    if (filter.field === 'alerts') {
      return trainsets.filter(t => 
        t.jobCardStatus === JobCardStatus.OPEN || 
        t.certificates.some(c => c.status === CertificateStatus.EXPIRED) || 
        t.maximoStatus === MaximoStatus.IN_MAINTENANCE
      );
    }
    const field = filter.field as keyof Trainset;
    return trainsets.filter(t => t[field] == filter.value);
  }, [trainsets, filter]);

  if (isInitializing) return <div className="flex h-screen items-center justify-center bg-white"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-gray-900"></div></div>;

  if (!user) {
    if (route === 'login') return <LoginPage onLoginSuccess={() => setRoute('dashboard')} />;
    return <LandingPage onNavigateToLogin={() => setRoute('login')} />;
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans">
      <main className="flex-1 h-screen overflow-y-auto scroll-smooth">
        <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-10">
          <Header user={user} />
          <StatusSummary trainsets={trainsets} />
          <FilterBar 
            activeFilter={filter} 
            setFilter={setFilter} 
            clearFilter={() => setFilter(null)}
            onGenerateSchedule={async () => {
              setIsGeneratingSchedule(true);
              try {
                const result = await generateSchedule(trainsets);
                setSchedulePlan(result.plan);
                setScheduleReasoning(result.reasoning);
              } catch (e) {
                console.error(e);
              } finally {
                setIsGeneratingSchedule(false);
              }
            }}
          />
          <Dashboard 
            trainsets={filteredTrainsets} 
            highlightedTrainId={highlightedTrainId} 
            onStatusUpdate={handleStatusUpdate}
            onSystemStatusUpdate={async (tid, f, v) => {
              await fleetService.updateTrainset(tid, { [f]: v });
              addLog(`System Update`, `${tid} ${f} updated`, 'manual');
            }}
            onRenewCertificate={(tid, d) => setModalState({ isOpen: true, formType: 'RENEW_CERTIFICATE', trainId: tid, details: { department: d } })}
          />
        </div>
      </main>

      <aside className="w-[28rem] flex-shrink-0 h-screen bg-white border-l border-slate-200 flex flex-col shadow-2xl z-20">
        <div className="flex border-b border-slate-200 bg-slate-50/30">
          <button onClick={() => setSidebarTab('ai')} className={`flex-1 py-5 text-[10px] font-black uppercase tracking-[0.2em] transition-all ${sidebarTab === 'ai' ? 'text-slate-900 border-b-2 border-slate-900 bg-white' : 'text-slate-400 hover:text-slate-600 hover:bg-white/50'}`}>Fleet Intelligence</button>
          <button onClick={() => setSidebarTab('logs')} className={`flex-1 py-5 text-[10px] font-black uppercase tracking-[0.2em] transition-all ${sidebarTab === 'logs' ? 'text-slate-900 border-b-2 border-slate-900 bg-white' : 'text-slate-400 hover:text-slate-600 hover:bg-white/50'}`}>Audit Trail</button>
        </div>
        <div className="flex-1 overflow-hidden relative">
          {sidebarTab === 'ai' ? (
            <AIAssistant onAction={handleAIAction} fullTrainsetData={trainsets} onHighlightTrain={setHighlightedTrainId} onShowForm={handleAIAction} />
          ) : (
            <ActivityFeed logs={logs} />
          )}
        </div>
      </aside>

      {isGeneratingSchedule && <GenerationLoader />}
      {schedulePlan && scheduleReasoning && (
        <ScheduleConfirmationModal plan={schedulePlan} reasoning={scheduleReasoning} onConfirm={async () => {
          for (const update of schedulePlan) {
            await fleetService.updateTrainset(update.trainId, { 
              status: update.status, 
              line: update.line 
            });
          }
          addLog(`Induction Plan`, `AI schedule deployed to fleet`, 'system');
          setSchedulePlan(null);
          setScheduleReasoning(null);
        }} onClose={() => { setSchedulePlan(null); setScheduleReasoning(null); }} />
      )}

      {modalState.isOpen && (
        <ActionModal 
          {...modalState}
          onClose={() => setModalState({ isOpen: false })}
          onSubmit={async (formData) => {
            const train = trainsets.find(t => t.id === modalState.trainId);
            if (modalState.formType === 'RENEW_CERTIFICATE' && train) {
              const updatedCerts = train.certificates.map(c => 
                c.department === modalState.details.department 
                ? { ...c, status: CertificateStatus.VALID, validUntil: formData.validUntil } 
                : c
              );
              await fleetService.updateTrainset(modalState.trainId, { certificates: updatedCerts });
            } else if (modalState.formType === 'CLOSE_JOB_CARD') {
              await fleetService.updateTrainset(modalState.trainId, { jobCardStatus: JobCardStatus.CLOSED });
            }
            addLog(`Maintenance`, `${modalState.formType} finalized for ${modalState.trainId}`, 'manual');
            setModalState({ isOpen: false });
          }}
        />
      )}
    </div>
  );
};

export default App;
