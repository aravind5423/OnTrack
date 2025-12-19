import React, { useState } from 'react';
import { XIcon } from './icons/XIcon';
import { CertificateIcon } from './icons/CertificateIcon';
import { WrenchIcon } from './icons/WrenchIcon';

interface ActionModalProps {
  isOpen: boolean;
  formType: 'RENEW_CERTIFICATE' | 'CLOSE_JOB_CARD';
  trainId: string;
  details: any;
  onClose: () => void;
  onSubmit: (formData: Record<string, any>) => void;
}

const getTodayString = () => new Date().toISOString().split('T')[0];

const ModalContent: React.FC<Omit<ActionModalProps, 'isOpen'>> = ({ formType, trainId, details, onClose, onSubmit }) => {
  const [formData, setFormData] = useState<Record<string, any>>(
    formType === 'RENEW_CERTIFICATE' ? { validUntil: getTodayString() } : { workOrder: '' }
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const config = {
    'RENEW_CERTIFICATE': {
      icon: <CertificateIcon className="w-6 h-6 text-blue-600" />,
      title: `Renew ${details?.department} Certificate`,
      description: `Please provide the new expiry date for the certificate on trainset ${trainId}.`,
      fields: [
        { name: 'validUntil', label: 'New Expiry Date', type: 'date', required: true },
      ],
      submitText: 'Renew Certificate'
    },
    'CLOSE_JOB_CARD': {
      icon: <WrenchIcon className="w-6 h-6 text-green-600" />,
      title: `Close Job Card`,
      description: `Please enter the work order number to close the job card for trainset ${trainId}.`,
      fields: [
        { name: 'workOrder', label: 'Work Order Number', type: 'text', required: true },
      ],
      submitText: 'Close Job Card'
    }
  }[formType];
  
  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md m-auto transform transition-all" onClick={e => e.stopPropagation()}>
      <form onSubmit={handleSubmit}>
        <div className="p-6 space-y-4">
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${formType === 'RENEW_CERTIFICATE' ? 'bg-blue-100' : 'bg-green-100'}`}>
                        {config.icon}
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-900">{config.title}</h3>
                        <p className="text-sm text-slate-500">{config.description}</p>
                    </div>
                </div>
                <button type="button" onClick={onClose} className="p-1 rounded-full text-slate-400 hover:bg-slate-100">
                    <XIcon className="w-5 h-5" />
                </button>
            </div>
            <div className="pt-4 space-y-4">
                {config.fields.map(field => (
                    <div key={field.name}>
                        <label htmlFor={field.name} className="block text-sm font-semibold text-slate-700 mb-1.5">{field.label}</label>
                        <input
                            type={field.type}
                            id={field.name}
                            name={field.name}
                            value={formData[field.name] || ''}
                            onChange={handleInputChange}
                            required={field.required}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow text-sm"
                        />
                    </div>
                ))}
            </div>
        </div>
        <div className="bg-slate-50 px-6 py-4 flex justify-end gap-3 rounded-b-xl border-t border-slate-200">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-300 rounded-lg bg-white text-slate-700 font-semibold text-sm hover:bg-slate-50 transition-colors">
            Cancel
          </button>
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold text-sm hover:bg-blue-700 transition-colors">
            {config.submitText}
          </button>
        </div>
      </form>
    </div>
  );
};


export const ActionModal: React.FC<ActionModalProps> = (props) => {
  if (!props.isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in"
      onClick={props.onClose}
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
      <ModalContent {...props} />
    </div>
  );
};
