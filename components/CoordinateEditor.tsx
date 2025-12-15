import React, { useState, useEffect } from 'react';
import { Crosshair, MapPin, Clipboard, Calculator } from 'lucide-react';
import { toDMS, fromDMS, parseCoordinateString } from '../utils/geoUtils';
import { GeoLocation } from '../types';

interface CoordinateEditorProps {
  location: GeoLocation | null;
  onLocationChange: (lat: number, lng: number) => void;
  onUseCurrentLocation: () => void;
  className?: string;
}

const CoordinateEditor: React.FC<CoordinateEditorProps> = ({ location, onLocationChange, onUseCurrentLocation, className }) => {
  const lat = location?.lat || 0;
  const lng = location?.lng || 0;

  // Local state for the "Combined" input to allow typing without jumping
  const [combinedInput, setCombinedInput] = useState(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);

  // Sync combined input when props change externally
  useEffect(() => {
    setCombinedInput(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
  }, [lat, lng]);

  const handleCombinedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCombinedInput(val);
    const parsed = parseCoordinateString(val);
    if (parsed) {
      onLocationChange(parsed.lat, parsed.lng);
    }
  };

  const handleDecimalChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'lat' | 'lng') => {
    const val = parseFloat(e.target.value);
    if (isNaN(val)) return; // Allow typing
    if (field === 'lat') onLocationChange(val, lng);
    else onLocationChange(lat, val);
  };

  // DMS Handlers
  const dmsLat = toDMS(lat, 'lat');
  const dmsLng = toDMS(lng, 'lng');

  const updateFromDMS = (newDms: { d: number, m: number, s: number, dir: string }, type: 'lat' | 'lng') => {
      const newVal = fromDMS(newDms.d, newDms.m, newDms.s, newDms.dir);
      if (type === 'lat') onLocationChange(newVal, lng);
      else onLocationChange(lat, newVal);
  };

  return (
    <div className={`space-y-4 ${className}`}>
      
      {/* 1. Combined Search Input */}
      <div>
        <label className="text-xs text-gray-400 font-semibold mb-1 block">Coordinate String</label>
        <div className="flex gap-2">
            <input 
                type="text" 
                value={combinedInput}
                onChange={handleCombinedChange}
                placeholder="e.g. 5.362042, 100.387659"
                className="flex-1 bg-blue-900/20 border border-blue-500/50 rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-blue-400 focus:bg-blue-900/30 transition-colors"
            />
            <button 
                className="bg-yellow-500 hover:bg-yellow-400 text-gray-900 rounded px-3 py-2 transition-colors"
                title="Paste / Format"
            >
                <Calculator size={16} />
            </button>
        </div>
      </div>

      {/* 2. Current Location Button */}
      <button 
        onClick={onUseCurrentLocation}
        className="w-full flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 border border-gray-600 text-gray-200 py-2 rounded-md text-sm font-medium transition-colors"
      >
        <Crosshair size={16} />
        My current location
      </button>

      {/* 3. Decimal Degrees Section */}
      <div className="bg-gray-800/50 rounded p-2 border border-gray-700">
        <div className="flex items-center gap-2 mb-2">
            <MapPin size={12} className="text-gray-400"/>
            <span className="text-xs font-semibold text-gray-300">Decimal degree (WGS84)</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
            <div>
                <div className="flex items-center bg-gray-900 border border-gray-600 rounded overflow-hidden">
                    <span className="text-gray-500 px-2 text-xs border-r border-gray-600">Lat</span>
                    <input 
                        type="number" 
                        step="any"
                        value={lat}
                        onChange={(e) => handleDecimalChange(e, 'lat')}
                        className="w-full bg-transparent px-2 py-1 text-sm text-white focus:outline-none"
                    />
                </div>
            </div>
            <div>
                <div className="flex items-center bg-gray-900 border border-gray-600 rounded overflow-hidden">
                    <span className="text-gray-500 px-2 text-xs border-r border-gray-600">Lon</span>
                    <input 
                        type="number" 
                        step="any"
                        value={lng}
                        onChange={(e) => handleDecimalChange(e, 'lng')}
                        className="w-full bg-transparent px-2 py-1 text-sm text-white focus:outline-none"
                    />
                </div>
            </div>
        </div>
      </div>

      {/* 4. DMS Section */}
      <div className="bg-gray-800/50 rounded p-2 border border-gray-700">
        <div className="flex items-center gap-2 mb-2">
            <MapPin size={12} className="text-gray-400"/>
            <span className="text-xs font-semibold text-gray-300">Degrees Minutes Seconds</span>
        </div>
        
        {/* Latitude DMS */}
        <div className="flex items-center gap-1 mb-2">
            <span className="text-xs text-gray-500 w-6">Lat:</span>
            <input 
                type="number" 
                className="w-12 bg-gray-900 border border-gray-600 rounded px-1 py-1 text-sm text-center focus:outline-none focus:border-blue-500" 
                value={dmsLat.d}
                onChange={(e) => updateFromDMS({ ...dmsLat, d: Number(e.target.value) }, 'lat')}
            />
            <span className="text-gray-400">°</span>
            <input 
                type="number" 
                className="w-12 bg-gray-900 border border-gray-600 rounded px-1 py-1 text-sm text-center focus:outline-none focus:border-blue-500" 
                value={dmsLat.m}
                onChange={(e) => updateFromDMS({ ...dmsLat, m: Number(e.target.value) }, 'lat')}
            />
            <span className="text-gray-400">'</span>
            <input 
                type="number" 
                step="0.01"
                className="flex-1 min-w-0 bg-gray-900 border border-gray-600 rounded px-1 py-1 text-sm text-center focus:outline-none focus:border-blue-500" 
                value={dmsLat.s}
                onChange={(e) => updateFromDMS({ ...dmsLat, s: Number(e.target.value) }, 'lat')}
            />
            <span className="text-gray-400">"</span>
            <button 
                className="w-8 h-7 bg-gray-700 hover:bg-gray-600 rounded text-xs font-bold transition-colors"
                onClick={() => updateFromDMS({ ...dmsLat, dir: dmsLat.dir === 'N' ? 'S' : 'N' }, 'lat')}
            >
                {dmsLat.dir}
            </button>
        </div>

        {/* Longitude DMS */}
        <div className="flex items-center gap-1">
            <span className="text-xs text-gray-500 w-6">Lon:</span>
            <input 
                type="number" 
                className="w-12 bg-gray-900 border border-gray-600 rounded px-1 py-1 text-sm text-center focus:outline-none focus:border-blue-500" 
                value={dmsLng.d}
                onChange={(e) => updateFromDMS({ ...dmsLng, d: Number(e.target.value) }, 'lng')}
            />
            <span className="text-gray-400">°</span>
            <input 
                type="number" 
                className="w-12 bg-gray-900 border border-gray-600 rounded px-1 py-1 text-sm text-center focus:outline-none focus:border-blue-500" 
                value={dmsLng.m}
                onChange={(e) => updateFromDMS({ ...dmsLng, m: Number(e.target.value) }, 'lng')}
            />
            <span className="text-gray-400">'</span>
            <input 
                type="number" 
                step="0.01"
                className="flex-1 min-w-0 bg-gray-900 border border-gray-600 rounded px-1 py-1 text-sm text-center focus:outline-none focus:border-blue-500" 
                value={dmsLng.s}
                onChange={(e) => updateFromDMS({ ...dmsLng, s: Number(e.target.value) }, 'lng')}
            />
            <span className="text-gray-400">"</span>
            <button 
                className="w-8 h-7 bg-gray-700 hover:bg-gray-600 rounded text-xs font-bold transition-colors"
                onClick={() => updateFromDMS({ ...dmsLng, dir: dmsLng.dir === 'E' ? 'W' : 'E' }, 'lng')}
            >
                {dmsLng.dir}
            </button>
        </div>
      </div>

    </div>
  );
};

export default CoordinateEditor;