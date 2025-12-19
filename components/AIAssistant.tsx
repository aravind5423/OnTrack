import React, { useState, useRef, useEffect } from 'react';
import { getAIAction } from '../services/geminiService';
import { AIAction, ChatMessage, Trainset, ConfirmableAction } from '../types';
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

const LoadingIndicator = () => (
    <div className="flex items-center space-x-2">
        <style>{`
            @keyframes bounce {
                0%, 20%, 53%, 80%, 100% {
                    transform: translate3d(0,0,0);
                }
                40%, 43% {
                    transform: translate3d(0, -8px, 0);
                }
                70% {
                    transform: translate3d(0, -4px, 0);
                }
                90% {
                    transform: translate3d(0, -2px, 0);
                }
            }
            .loading-dot {
                animation: bounce 1.4s ease-in-out infinite both;
            }
        `}</style>
        <div className="w-2 h-2 rounded-full bg-blue-500 loading-dot" style={{ animationDelay: '0s' }}></div>
        <div className="w-2 h-2 rounded-full bg-blue-500 loading-dot" style={{ animationDelay: '0.16s' }}></div>
        <div className="w-2 h-2 rounded-full bg-blue-500 loading-dot" style={{ animationDelay: '0.32s' }}></div>
        <span className="text-xs text-slate-500 ml-2">AI is thinking...</span>
    </div>
);

const ActionConfirmationCard: React.FC<{ text: string; onConfirm: (confirm: boolean) => void; }> = ({ text, onConfirm }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 mt-4 mb-4 animate-fade-in shadow-md">
        <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center">
                    <CheckIcon className="w-4 h-4 text-orange-600" />
                </div>
                <h4 className="text-lg font-semibold text-slate-900">Action Required</h4>
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{text}</p>
            <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-slate-100">
                <button onClick={() => onConfirm(false)} className="px-4 py-2 border border-slate-300 rounded-lg bg-white text-slate-700 font-semibold text-sm hover:bg-slate-50 transition-colors flex items-center gap-2">
                    <XIcon className="w-4 h-4" />
                    Cancel
                </button>
                <button onClick={() => onConfirm(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold text-sm hover:bg-blue-700 transition-colors flex items-center gap-2">
                    <CheckIcon className="w-4 h-4" />
                    Confirm
                </button>
            </div>
        </div>
    </div>
  )
}

export const AIAssistant: React.FC<AIAssistantProps> = ({ onAction, fullTrainsetData, onHighlightTrain, onShowForm }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { sender: 'ai', text: 'Hello! I\'m your AI Fleet Assistant. How can I help you manage the fleet today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState<ConfirmableAction | null>(null);
  const [pendingConfirmationText, setPendingConfirmationText] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

  // FIX: Safely access trainId from pendingAction payload by checking the action type.
  // The `payload` type is a discriminated union, and not all members have a `trainId`.
  useEffect(() => {
    let trainIdToHighlight: string | null = null;
    if (pendingAction) {
      if (pendingAction.action === 'UPDATE_TRAIN' || pendingAction.action === 'SHOW_FORM') {
        trainIdToHighlight = pendingAction.payload.trainId;
      }
    }
    onHighlightTrain(trainIdToHighlight);
  }, [pendingAction, onHighlightTrain]);

  useEffect(scrollToBottom, [messages, isLoading, pendingAction]);

  const handleAIResponse = (response: { action: AIAction; confirmationText: string; trainId?: string; }) => {
    const { action, confirmationText, trainId } = response;
    
    setMessages(prev => [...prev, { sender: 'ai', text: confirmationText, trainId }]);

    if (action.action !== 'ERROR') {
      setPendingAction(action as ConfirmableAction);
      setPendingConfirmationText(confirmationText);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || pendingAction) return;

    const userMessage: ChatMessage = { sender: 'user', text: input.trim() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const aiResponse = await getAIAction(input.trim(), fullTrainsetData);
      handleAIResponse(aiResponse);
    } catch (error) {
      console.error("Failed to get AI action:", error);
      const errorMessage: ChatMessage = { sender: 'ai', text: "Sorry, I couldn't process that. Please try again." };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleConfirm = (confirm: boolean) => {
    if (!pendingAction) return;
    
    if (confirm) {
      if (pendingAction.action === 'SHOW_FORM') {
        onShowForm(pendingAction as Extract<ConfirmableAction, { action: 'SHOW_FORM' }>);
      } else {
        onAction(pendingAction);
      }
      const confirmationMessage: ChatMessage = { sender: 'system', text: `Action Confirmed: ${pendingConfirmationText}`};
      setMessages(prev => [...prev, confirmationMessage]);
    } else {
      const cancellationMessage: ChatMessage = { sender: 'system', text: 'Action Cancelled.' };
      setMessages(prev => [...prev, cancellationMessage]);
    }
    
    setPendingAction(null);
    setPendingConfirmationText(null);
  };

  return (
    <div className="flex flex-col h-full">
      <header className="p-4 border-b border-slate-200">
          <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg text-slate-900">AI Fleet Assistant</h2>
                <p className="text-xs text-slate-500 font-semibold">RAIL FLEET MANAGEMENT</p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-green-700 bg-green-100 px-2 py-1 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  <span>ONLINE</span>
              </div>
          </div>
      </header>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, index) => (
          <div key={index} className={`flex items-end gap-2 ${msg.sender === 'user' ? 'justify-end' : ''}`}>
            {msg.sender === 'ai' && <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0"><BotIcon className="w-5 h-5 text-slate-600" /></div>}
            <div className={`max-w-md rounded-xl px-4 py-2.5 ${
              msg.sender === 'user' ? 'bg-blue-600' : 
              msg.sender === 'system' ? 'bg-slate-100 text-xs italic text-center w-full' :
              'bg-slate-100'
            }`}>
              <p className={`text-sm ${
                msg.sender === 'user' ? 'text-white' : 
                msg.sender === 'system' ? 'text-slate-600' :
                'text-slate-800'
              }`}>{msg.text}</p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="p-4 border-t border-slate-200 space-y-3">
        {isLoading && <LoadingIndicator />}
        {pendingAction && pendingConfirmationText && (
          <ActionConfirmationCard text={pendingConfirmationText} onConfirm={handleConfirm} />
        )}

        <form onSubmit={handleSubmit} className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me to filter trains, update status..."
            className="w-full pl-4 pr-12 py-3 bg-slate-100 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow text-sm"
            disabled={isLoading || !!pendingAction}
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-slate-800 rounded-lg text-white hover:bg-slate-900 disabled:bg-slate-300 transition-colors"
            disabled={!input.trim() || isLoading || !!pendingAction}
          >
            <SendIcon className="w-4 h-4" />
          </button>
        </form>
         <div className="text-xs text-slate-500">
           Try: "Show maintenance trains" or "Update T-101 to standby"
         </div>
      </div>
    </div>
  );
};
