
import React, { useState, useMemo } from 'react';
import { Dashboard } from './components/Dashboard';
import { AIAssistant } from './components/AIAssistant';
import { Header } from './components/Header';
import { Trainset, AIAction, Filter, TrainsetKey, ServiceStatus, JobCardStatus, CertificateStatus, MaximoStatus, CleaningStatus, ScheduleUpdate } from './types';
import { INITIAL_TRAINSETS } from './constants';
import { StatusSummary } from './components/StatusSummary';
import { FilterBar } from './components/FilterBar';
import { ActionModal } from './components/ActionModal';
import { LandingPage } from './components/LandingPage';
import { LoginPage } from './components/LoginPage';
import { generateSchedule } from './services/geminiService';
import { GenerationLoader } from './components/GenerationLoader';
import { ScheduleConfirmationModal } from './components/ScheduleConfirmationModal';

type ModalState = {
  isOpen: true;
  formType: 'RENEW_CERTIFICATE' | 'CLOSE_JOB_CARD';
  trainId: string;
  details: any;
} | { isOpen: false };

type AppRoute = 'landing' | 'login' | 'dashboard';

const App: React.FC = () => {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [trainsets, setTrainsets] = useState<Trainset[]>(INITIAL_TRAINSETS);
  const [filter, setFilter] = useState<Filter | null>(null);
  const [highlightedTrainId, setHighlightedTrainId] = useState<string | null>(null);
  const [modalState, setModalState] = useState<ModalState>({ isOpen: false });

  const [isGeneratingSchedule, setIsGeneratingSchedule] = useState(false);
  const [schedulePlan, setSchedulePlan] = useState<ScheduleUpdate[] | null>(null);
  const [scheduleReasoning, setScheduleReasoning] = useState<string | null>(null);

  const handleAIAction = (action: AIAction) => {
    switch (action.action) {
      case 'UPDATE_TRAIN': {
        const { trainId, field, value } = action.payload;
        setTrainsets(prevTrainsets =>
          prevTrainsets.map(t =>
            t.id === trainId ? { ...t, [field]: value } : t
          )
        );
        break;
      }
      case 'APPLY_FILTER': {
        const { field, value } = action.payload;
        setFilter({ field: field as TrainsetKey, value });
        break;
      }
      case 'CLEAR_FILTER': {
        setFilter(null);
        break;
      }
      case 'SUGGEST_PLAN': {
        setTrainsets(prevTrainsets => {
          let newTrainsets = [...prevTrainsets];
          action.payload.forEach(({ trainId, field, value }) => {
            const index = newTrainsets.findIndex(t => t.id === trainId);
            if (index !== -1) {
              newTrainsets[index] = { ...newTrainsets[index], [field]: value };
            }
          });
          return newTrainsets;
        });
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
      default:
        console.warn('Unknown AI action:', action);
    }
  };
  
  const handleModalSubmit = (formData: Record<string, any>) => {
    if (!modalState.isOpen) return;

    const { formType, trainId } = modalState;
    
    setTrainsets(prev => prev.map(t => {
      if (t.id !== trainId) return t;

      const originalStatus = t.status;
      let updatedTrain = { ...t };

      if (formType === 'CLOSE_JOB_CARD') {
        updatedTrain.jobCardStatus = JobCardStatus.CLOSED;
      }
      
      if (formType === 'RENEW_CERTIFICATE') {
        const department = modalState.details.department;
        updatedTrain.certificates = t.certificates.map(cert => 
          cert.department === department
            ? { ...cert, status: CertificateStatus.VALID, validUntil: formData.validUntil }
            : cert
        );
      }

      // Re-evaluate status: if the last alert was just cleared, move from Maintenance to Standby.
      const hasAlertsNow = 
        updatedTrain.jobCardStatus === JobCardStatus.OPEN ||
        updatedTrain.certificates.some(c => c.status === CertificateStatus.EXPIRED) ||
        updatedTrain.maximoStatus === MaximoStatus.IN_MAINTENANCE;

      if (originalStatus === ServiceStatus.MAINTENANCE && !hasAlertsNow) {
        updatedTrain.status = ServiceStatus.STANDBY;
        updatedTrain.line = null; // Ensure line is cleared
      }
      
      return updatedTrain;
    }));
    
    setModalState({ isOpen: false });
  };

  const handleStatusUpdate = (trainId: string, newStatus: ServiceStatus) => {
    setTrainsets(prev => 
        prev.map(t => {
            if (t.id === trainId) {
                const updatedTrain = { ...t, status: newStatus };
                if (newStatus === ServiceStatus.STANDBY || newStatus === ServiceStatus.MAINTENANCE) {
                    updatedTrain.line = null;
                }
                return updatedTrain;
            }
            return t;
        })
    );
  };
  
  const handleSystemStatusUpdate = (
    trainId: string, 
    field: 'maximoStatus' | 'cleaningStatus', 
    value: MaximoStatus | CleaningStatus
  ) => {
    setTrainsets(prev => 
      prev.map(t => {
        if (t.id === trainId) {
          const originalStatus = t.status;
          const updatedTrain = { ...t, [field]: value };
          
          // Re-check for any alerts on the newly updated train object
          const hasAlertsNow = 
            updatedTrain.jobCardStatus === JobCardStatus.OPEN ||
            updatedTrain.certificates.some(c => c.status === CertificateStatus.EXPIRED) ||
            updatedTrain.maximoStatus === MaximoStatus.IN_MAINTENANCE;

          if (hasAlertsNow) {
            // If any alert exists, it MUST be in Maintenance.
            updatedTrain.status = ServiceStatus.MAINTENANCE;
            updatedTrain.line = null; // Clear the line when moving to maintenance
          } else if (originalStatus === ServiceStatus.MAINTENANCE && !hasAlertsNow) {
            // If it WAS in maintenance and alerts are now cleared, move to Standby.
            updatedTrain.status = ServiceStatus.STANDBY;
            updatedTrain.line = null; // Ensure line is clear on standby
          }
          // Otherwise, the status remains unchanged (e.g., changing cleaning status on a healthy train).
          
          return updatedTrain;
        }
        return t;
      })
    );
  };
  
  const handleRenewCertificate = (trainId: string, department: 'Rolling-Stock' | 'Signalling' | 'Telecom') => {
    setModalState({
      isOpen: true,
      formType: 'RENEW_CERTIFICATE',
      trainId: trainId,
      details: { department }
    });
  };

  const handleGenerateSchedule = async () => {
    setIsGeneratingSchedule(true);
    try {
      const result = await generateSchedule(trainsets);
      if (result) {
        setSchedulePlan(result.plan);
        setScheduleReasoning(result.reasoning);
      }
    } catch (error) {
      console.error("Failed to generate schedule:", error);
      // You could show an error toast/modal here
    } finally {
      setIsGeneratingSchedule(false);
    }
  };

  const handleApplySchedule = () => {
    if (!schedulePlan) return;
    
    const planMap = new Map(schedulePlan.map(p => [p.trainId, p]));

    setTrainsets(prevTrainsets => 
      prevTrainsets.map(t => {
        if (planMap.has(t.id)) {
          // FIX: Explicitly cast the result of planMap.get to ScheduleUpdate to resolve TS error.
          const update = planMap.get(t.id) as ScheduleUpdate;
          return { ...t, status: update.status, line: update.line };
        }
        return t;
      })
    );
    
    setSchedulePlan(null);
    setScheduleReasoning(null);
  };

  const filteredTrainsets = useMemo(() => {
    if (!filter) {
      return trainsets;
    }
    if (filter.field === 'alerts') {
      return trainsets.filter(t => 
        t.jobCardStatus === JobCardStatus.OPEN || 
        t.certificates.some(c => c.status === CertificateStatus.EXPIRED) ||
        t.maximoStatus === MaximoStatus.IN_MAINTENANCE
      );
    }
    return trainsets.filter(t => {
      const trainValue = t[filter.field];
      if (typeof trainValue === 'string' && typeof filter.value === 'string') {
        return trainValue.toLowerCase() === filter.value.toLowerCase();
      }
      if (typeof trainValue === 'number' && typeof filter.value === 'string') {
        const numericValue = parseFloat(filter.value.replace(/[^\d.-]/g, ''));
        if (filter.value.includes('>')) return trainValue > numericValue;
        if (filter.value.includes('<')) return trainValue < numericValue;
      }
      return trainValue == filter.value;
    });
  }, [trainsets, filter]);

  if (route === 'landing') {
    return <LandingPage onNavigateToLogin={() => setRoute('login')} />;
  }
  
  if (route === 'login') {
    return <LoginPage onLoginSuccess={() => setRoute('dashboard')} />;
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Main content area */}
      <main className="flex-1 h-screen overflow-y-auto">
        <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-8">
          <Header />
          <StatusSummary trainsets={trainsets} />
          <FilterBar 
            activeFilter={filter} 
            setFilter={setFilter} 
            clearFilter={() => setFilter(null)}
            onGenerateSchedule={handleGenerateSchedule}
          />
          <Dashboard 
            trainsets={filteredTrainsets} 
            highlightedTrainId={highlightedTrainId} 
            onStatusUpdate={handleStatusUpdate}
            onSystemStatusUpdate={handleSystemStatusUpdate}
            onRenewCertificate={handleRenewCertificate}
          />
        </div>
      </main>

      {/* AI Assistant Sidebar */}
      <aside className="w-[28rem] flex-shrink-0 h-screen bg-white border-l border-slate-200">
        <AIAssistant
          onAction={handleAIAction}
          fullTrainsetData={trainsets}
          onHighlightTrain={setHighlightedTrainId}
          onShowForm={(action) => handleAIAction(action)}
        />
      </aside>

      {isGeneratingSchedule && <GenerationLoader />}

      {schedulePlan && scheduleReasoning && (
        <ScheduleConfirmationModal
          plan={schedulePlan}
          reasoning={scheduleReasoning}
          onConfirm={handleApplySchedule}
          onClose={() => {
            setSchedulePlan(null);
            setScheduleReasoning(null);
          }}
        />
      )}

      {modalState.isOpen && (
        <ActionModal 
          isOpen={modalState.isOpen}
          formType={modalState.formType}
          trainId={modalState.trainId}
          details={modalState.details}
          onClose={() => setModalState({ isOpen: false })}
          onSubmit={handleModalSubmit}
        />
      )}
    </div>
  );
};

export default App;
