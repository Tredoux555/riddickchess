'use client';

import { useState } from 'react';

interface ChallengeNotificationProps {
  challengerName: string;
  challengerId: string;
  onAccept: () => void;
  onDecline: () => void;
}

export default function ChallengeNotification({
  challengerName,
  challengerId,
  onAccept,
  onDecline,
}: ChallengeNotificationProps) {
  const [isProcessing, setIsProcessing] = useState(false);

  const handleAccept = async () => {
    setIsProcessing(true);
    onAccept();
  };

  const handleDecline = () => {
    setIsProcessing(true);
    onDecline();
  };

  return (
    <div 
      className="fixed top-4 right-4 z-50 bg-white rounded-lg shadow-2xl border-2 border-blue-500 p-4 min-w-[300px] max-w-[400px]"
      style={{
        animation: 'slideIn 0.3s ease-out',
      }}
    >
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
            <h3 className="text-lg font-semibold text-gray-800">New Challenge!</h3>
          </div>
          <p className="text-gray-600 mb-4">
            <span className="font-medium text-blue-600">{challengerName}</span> wants to play chess with you!
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleAccept}
              disabled={isProcessing}
              className="flex-1 bg-green-500 hover:bg-green-600 disabled:bg-green-300 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200 disabled:cursor-not-allowed"
            >
              {isProcessing ? 'Accepting...' : 'Accept'}
            </button>
            <button
              onClick={handleDecline}
              disabled={isProcessing}
              className="flex-1 bg-red-500 hover:bg-red-600 disabled:bg-red-300 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200 disabled:cursor-not-allowed"
            >
              {isProcessing ? 'Declining...' : 'Decline'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
