import React, { useState, useEffect } from 'react';

const loadingMessages = [
    "Analyzing maintenance records...",
    "Balancing mileage across the fleet...",
    "Optimizing for branding contracts...",
    "Checking certificate validities...",
    "Finalizing induction plan..."
];

export const GenerationLoader: React.FC = () => {
    const [messageIndex, setMessageIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setMessageIndex(prevIndex => (prevIndex + 1) % loadingMessages.length);
        }, 2500);

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex flex-col items-center justify-center p-4 z-50 animate-fade-in">
            <style>{`
                @keyframes fade-in {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                .animate-fade-in {
                    animation: fade-in 0.2s ease-out forwards;
                }
            `}</style>
            <div className="flex items-center justify-center p-4 bg-white/10 rounded-full">
                <svg className="animate-spin h-10 w-10 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            </div>
            <div className="mt-6 text-center">
                <h3 className="text-lg font-semibold text-white">AI is generating schedule...</h3>
                <p className="text-sm text-slate-300 mt-1 transition-opacity duration-500">{loadingMessages[messageIndex]}</p>
            </div>
        </div>
    );
};
