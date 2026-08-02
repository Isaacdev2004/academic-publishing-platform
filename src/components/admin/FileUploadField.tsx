import React, { useState } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import { StorageBucket, uploadAdminFile } from '../../services/storageService';
import { labelClassName, inputClassName } from './AdminUi';

interface FileUploadFieldProps {
  label: string;
  bucket: StorageBucket;
  folder?: string;
  value: string;
  onChange: (url: string) => void;
  accept?: string;
}

const FileUploadField: React.FC<FileUploadFieldProps> = ({
  label,
  bucket,
  folder,
  value,
  onChange,
  accept = 'image/*,.pdf',
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setError('');
    try {
      const result = await uploadAdminFile(bucket, file, folder);
      onChange(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div>
      <label className={labelClassName}>{label}</label>
      <div className="flex gap-2">
        <input
          className={inputClassName}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="URL or upload a file"
        />
        <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#1A3A5C] text-white rounded-lg cursor-pointer hover:bg-[#152C47] whitespace-nowrap">
          {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          Upload
          <input type="file" accept={accept} className="hidden" onChange={handleUpload} disabled={isUploading} />
        </label>
      </div>
      {error && <p className="text-red-600 text-xs mt-1">{error}</p>}
    </div>
  );
};

export default FileUploadField;
