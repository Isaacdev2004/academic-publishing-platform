import React from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';

interface AdminAlertProps {
  type: 'success' | 'error';
  message: string;
}

export const AdminAlert: React.FC<AdminAlertProps> = ({ type, message }) => {
  if (!message) return null;
  const isSuccess = type === 'success';
  return (
    <div
      className={`p-4 rounded-lg text-sm flex items-center gap-2 ${
        isSuccess
          ? 'bg-green-50 border border-green-200 text-green-800'
          : 'bg-red-50 border border-red-200 text-red-700'
      }`}
    >
      {isSuccess ? (
        <CheckCircle className="w-4 h-4 flex-shrink-0" />
      ) : (
        <AlertCircle className="w-4 h-4 flex-shrink-0" />
      )}
      {message}
    </div>
  );
};

export const inputClassName =
  'w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8922A]';

export const labelClassName = 'block text-sm font-medium text-gray-700 mb-1';

interface AdminModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}

export const AdminModal: React.FC<AdminModalProps> = ({ title, onClose, children, wide }) => (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
    <div
      className={`bg-white rounded-lg w-full p-6 my-8 ${wide ? 'max-w-2xl' : 'max-w-md'}`}
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-['Playfair_Display'] text-xl font-bold text-[#1A3A5C]">{title}</h3>
        <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">
          ×
        </button>
      </div>
      {children}
    </div>
  </div>
);

export function parseCommaList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseLineList(value: string): string[] {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function slugifyId(value: string, prefix: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return slug ? `${prefix}-${slug}` : prefix;
}
