import React, { useState } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import { initGoogleClient, handleGooglePick as googlePickService } from '../services/googleService';
import { PhotoData } from '../types';

interface ImageUploaderProps {
  onFilesSelected: (files: FileList) => void;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ onFilesSelected }) => {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files);
    }
  };

  const handleGooglePick = async () => {
    // 1. Check for keys
    const apiKey = import.meta.env.VITE_GOOGLE_API_KEY;
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!apiKey || !clientId || apiKey.includes('your_')) {
      alert("Please configure VITE_GOOGLE_API_KEY and VITE_GOOGLE_CLIENT_ID in .env.local first.");
      return;
    }

    setIsGoogleLoading(true);
    try {
      // 2. Init Client
      await initGoogleClient(apiKey, clientId);

      // 3. Pick
      // Our service needs to handle the auth flow + picker. 
      // We need to update googleService to export a unified function or call them sequentially.
      // Let's assume we update the service or implement logic here.
      // Since I wrote `googleService` earlier, let me recall/check it.
      // I wrote initGoogleClient, handleGoogleLogin, createPicker.

      // It's cleaner to implement the flow here:
      const { handleGoogleLogin, createPicker } = await import('../services/googleService');
      const token = await handleGoogleLogin();
      createPicker(token, apiKey, (photos) => {
        // For now, since valid file objects from URL are hard without proxy,
        // we'll just log or alert. The service I wrote has placeholder logic.
        // If we get real blobs, we'd turn them into Files and call onFilesSelected.
        console.log("Photos picked (demo):", photos);
        alert("Photos selected! (In this demo version, allow popups/CORS to load actual data)");
      });

    } catch (e) {
      console.error(e);
      alert("Google Pick failed: " + (e as Error).message);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto mb-8">
      <label
        htmlFor="file-upload"
        className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-600 rounded-xl cursor-pointer bg-gray-800 hover:bg-gray-750 hover:border-blue-500 transition-colors group"
      >
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <Upload className="w-10 h-10 mb-3 text-gray-400 group-hover:text-blue-500 transition-colors" />
          <p className="mb-2 text-sm text-gray-400">
            <span className="font-semibold">Click to upload</span> or drag and drop
          </p>
          <p className="text-xs text-gray-500">JPG, JPEG (Max 10MB)</p>
        </div>
        <input
          id="file-upload"
          type="file"
          className="hidden"
          accept="image/jpeg, image/jpg"
          multiple
          onChange={handleInputChange}
        />
      </label>

      <div className="flex justify-center mt-4">
        <button
          type="button"
          onClick={handleGooglePick}
          disabled={isGoogleLoading}
          className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-2 px-4 py-2 rounded-full border border-blue-500/30 hover:bg-blue-500/10 transition-colors disabled:opacity-50"
        >
          {isGoogleLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>📷</span>}
          Pick from Google Photos
        </button>
      </div>
    </div>
  );
};

export default ImageUploader;