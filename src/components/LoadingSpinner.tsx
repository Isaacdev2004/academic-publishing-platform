import React from 'react';

interface LoadingSpinnerProps {
  message?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ message = 'Loading...' }) => (
  <div className="min-h-[40vh] flex flex-col items-center justify-center">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1A3A5C] mb-4" />
    <p className="text-gray-600">{message}</p>
  </div>
);

export default LoadingSpinner;
