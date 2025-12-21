import React, { useState, useRef, useEffect } from 'react';
import { getAIAction } from '../services/geminiService';
import { AIAction, ChatMessage, Trainset, ConfirmableAction, GroundingChunk } from '../types';
import { SendIcon } from './icons/SendIcon';
import { BotIcon } from './icons/BotIcon';
import { CheckIcon } from './icons/CheckIcon';
import { XIcon } from './icons/XIcon';

interface AIAssistantProps {
  onAction: (action: AIAction) => void;
  fullTrainsetData: Trainset[];
  onHighlightTrain: (trainId: string | null) => void;
  onShowForm: (action: Extract<ConfirmableAction, { action: 'SHOW_FORM' }>) => void;
}

const SourceBadge: React.FC<{ source: GroundingChunk }> = ({ source }) => (
  source.web ? (
    <a 
      href={source.web.uri} 
      target="_blank" 
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-white border border-slate-200 rounded text-[10px] text-blue-600 font-semibold hover:bg-blue-50 transition-colors"
    >
      <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" strokeWidth="2" strokeLinecap="round"/></svg>
      {source.web.title || 'Source'}
    </a>
  ) : null
);

const LoadingIndicator = () => (
    <div className="flex items-center space-x-2 p-2">
        <style>{`
            @keyframes bounce { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1.0); } }
            .dot { width: 6px; height: 6px; background: #3b82f6; border-radius: 50%; animation: bounce 1.4s infinite ease-in-out both; }
        `}</style>
        <div className="dot" style={{ animationDelay: '-0.32s' }}></div>
        <div className="dot" style={{ animationDelay: '-0.16s' }}></div>
        <div className="dot"></div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">AI Thinking</span>
    </div>
);

export const AIAssistant: React.FC<AIAssistantProps> = ({ onAction, fullTrainsetData, onHighlightTrain, onShowForm }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { sender: 'ai', text: 'OnTrack AI operational. I have access to real-time rail intelligence and your fleet database. How can I help?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState<ConfirmableAction | null>(null);
  const [pendingConfirmationText, setPendingConfirmationText] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

  useEffect(scrollToBottom, [messages, isLoading, pendingAction]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || pendingAction) return;

    const userMsg = input.trim();
    setMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await getAIAction(userMsg, fullTrainsetData);
      const { action, confirmationText, trainId, sources } = response;

      if (action.action === 'CHAT') {
        setMessages(prev => [...prev, { sender: 'ai', text: (action.payload as any).text || confirmationText, trainId, sources }]);
      } else if (action.action === 'ERROR') {
        const errorText = action.payload?.message || "Internal error encountered.";
        setMessages(prev => [...prev, { sender: 'ai', text: errorText }]);
      } else {
        setMessages(prev => [...prev, { sender: 'ai', text: confirmationText, trainId, sources }]);
        setPendingAction(action as ConfirmableAction);
        setPendingConfirmationText(confirmationText);
      }
    } catch (error) {
      setMessages(prev => [...prev, { sender: 'ai', text: "Operational Error. Reconnecting..." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex items-end gap-2 ${msg.sender === 'user' ? 'justify-end' : ''}`}>
            {msg.sender === 'ai' && <div className="w-7 h-7 bg-slate-900 rounded-lg flex items-center justify-center flex-shrink-0"><BotIcon className="w-4 h-4 text-white" /></div>}
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              msg.sender === 'user' ? 'bg-slate-900 rounded-br-none text-white' : 
              msg.sender === 'system' ? 'bg-slate-50 italic text-slate-400 text-center w-full rounded-lg text-xs' :
              'bg-slate-100 rounded-bl-none text-slate-800'
            }`}>
              {msg.text}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-2 border-t border-slate-200/50">
                  <p className="text-[9px] font-black text-slate-400 uppercase mb-1.5 tracking-tighter">Verified Sources</p>
                  <div className="flex flex-wrap gap-1.5">
                    {msg.sources.map((s, idx) => <SourceBadge key={idx} source={s} />)}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="p-4 border-t border-slate-200 bg-slate-50/50 space-y-3">
        {isLoading && <LoadingIndicator />}
        {pendingAction && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-lg animate-fade-in">
            <h4 className="text-xs font-black uppercase text-slate-400 mb-2">Execute Operational Order?</h4>
            <p className="text-xs text-slate-600 mb-3">{pendingConfirmationText}</p>
            <div className="flex gap-2">
              <button onClick={() => { 
                if (pendingAction.action === 'SHOW_FORM') onShowForm(pendingAction as any); else onAction(pendingAction);
                setMessages(prev => [...prev, { sender: 'system', text: 'Action Confirmed.' }]);
                setPendingAction(null);
              }} className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-[11px] font-bold uppercase hover:bg-blue-700">Confirm</button>
              <button onClick={() => {
                setMessages(prev => [...prev, { sender: 'system', text: 'Action Aborted.' }]);
                setPendingAction(null);
              }} className="flex-1 py-2 border border-slate-200 rounded-lg text-[11px] font-bold uppercase hover:bg-slate-100">Cancel</button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="relative">
          <input 
            type="text" 
            value={input} 
            onChange={e => setInput(e.target.value)} 
            placeholder="Type command or search..." 
            className="w-full pl-4 pr-12 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 text-sm shadow-sm"
            disabled={isLoading || !!pendingAction}
          />
          <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-slate-900 rounded-lg text-white hover:bg-black disabled:bg-slate-200 transition-colors shadow-sm flex items-center justify-center">
            <SendIcon className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};