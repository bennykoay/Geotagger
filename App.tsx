import React, { useState, useEffect } from 'react';
import { MapPin, Download, Trash2, Wand2, Search, Loader2, XCircle, ChevronLeft, Copy, CheckCircle2, Archive, Rocket } from 'lucide-react';
import JSZip from 'jszip';
import ImageUploader from './components/ImageUploader';
import MapComponent from './components/MapComponent';
import ZoomableImage from './components/ZoomableImage';
import CoordinateEditor from './components/CoordinateEditor';
import { getExifFromDataUrl, addGeoTagToDataUrl, parseGeoFromExif } from './utils/exifHelper';
import { suggestLocationFromImage, findLocationByText } from './services/geminiService';
import { PhotoData, GeoLocation } from './types';
import { PhysicsEngine } from './utils/PhysicsEngine';

const MAX_PHOTOS = 20;

function App() {
  const [photos, setPhotos] = useState<PhotoData[]>([]);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [antigravityMode, setAntigravityMode] = useState(false);

  const sidebarRef = React.useRef<HTMLDivElement>(null);
  const photoRefs = React.useRef<Map<string, HTMLDivElement>>(new Map());
  const engineRef = React.useRef<PhysicsEngine | null>(null);

  useEffect(() => {
    let animId: number;

    if (antigravityMode && sidebarRef.current) {
      const container = sidebarRef.current;
      const { clientWidth, clientHeight } = container;

      // Initialize Engine
      const engine = new PhysicsEngine(container, clientWidth, clientHeight);
      engine.addBoundaries(clientWidth, clientHeight);

      // Measure and Init Items
      const initialPositions = new Map<string, { top: number, left: number, width: number, height: number }>();

      // 1. Measure
      photos.forEach(photo => {
        const el = photoRefs.current.get(photo.id);
        if (el) {
          // We need to measure relative to the container.
          // Since container is relative/fixed in flow, we use offset relative to viewport or offsetParent.
          // simpler: getBoundingClientRect delta.
          const rect = el.getBoundingClientRect();
          const containerRect = container.getBoundingClientRect();
          const top = rect.top - containerRect.top + container.scrollTop; // Include scroll if any
          const left = rect.left - containerRect.left;

          initialPositions.set(photo.id, { top, left, width: rect.width, height: rect.height });
        }
      });

      // 2. Setup
      initialPositions.forEach((pos, id) => {
        const el = photoRefs.current.get(id);
        if (el) {
          el.style.position = 'absolute';
          el.style.top = '0px';
          el.style.left = '0px';
          el.style.width = `${pos.width}px`;
          // el.style.height = `${pos.height}px`; // Let content define height or lock it? Lock it to be safe.
          el.style.margin = '0';
          el.style.zIndex = '50';

          // Center for physics body
          const centerX = pos.left + pos.width / 2;
          const centerY = pos.top + pos.height / 2;
          engine.addItem(id, centerX, centerY, pos.width, pos.height);
        }
      });

      engine.start();
      engineRef.current = engine;

      // 3. Sync Loop
      const loop = () => {
        photos.forEach(photo => {
          const body = engine.getBody(photo.id);
          const el = photoRefs.current.get(photo.id);
          if (body && el) {
            const w = initialPositions.get(photo.id)?.width || 0;
            const h = initialPositions.get(photo.id)?.height || 0;
            const x = body.position.x - w / 2;
            const y = body.position.y - h / 2;
            el.style.transform = `translate(${x}px, ${y}px) rotate(${body.angle}rad)`;
          }
        });
        animId = requestAnimationFrame(loop);
      };
      loop();

    }

    return () => {
      if (animId) cancelAnimationFrame(animId);
      if (engineRef.current) {
        engineRef.current.stop();
        engineRef.current = null;
      }
      // Restore styles
      photoRefs.current.forEach(el => {
        el.style.position = '';
        el.style.top = '';
        el.style.left = '';
        el.style.width = '';
        // el.style.height = '';
        el.style.margin = '';
        el.style.zIndex = '';
        el.style.transform = '';
      });
    };
  }, [antigravityMode]); // We intentionally ignore photos changes during physics mode to avoid resets

  // Derived state for the currently selected photo
  const selectedPhoto = photos.find(p => p.id === selectedPhotoId);
  const taggedCount = photos.filter(p => p.geo).length;

  const handleFilesSelected = async (files: FileList) => {
    if (photos.length + files.length > MAX_PHOTOS) {
      alert(`You can only upload up to ${MAX_PHOTOS} photos at a time.`);
      return;
    }

    const newPhotos: PhotoData[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.type !== 'image/jpeg' && file.type !== 'image/jpg') {
        alert(`${file.name} is not a JPEG. Only JPEGs support this EXIF editing method.`);
        continue;
      }

      const reader = new FileReader();
      await new Promise<void>((resolve) => {
        reader.onload = (e) => {
          if (e.target?.result) {
            const dataUrl = e.target.result as string;
            const exif = getExifFromDataUrl(dataUrl);
            const geo = parseGeoFromExif(exif);

            newPhotos.push({
              id: Math.random().toString(36).substr(2, 9),
              file,
              previewUrl: dataUrl,
              originalExif: exif,
              geo: geo ? { ...geo, locationName: 'Existing Geotag' } : null,
              status: 'pending'
            });
          }
          resolve();
        };
        reader.readAsDataURL(file);
      });
    }

    setPhotos(prev => [...prev, ...newPhotos]);
    if (newPhotos.length > 0 && !selectedPhotoId) {
      setSelectedPhotoId(newPhotos[0].id);
    }
  };

  const handleManualMapSelect = (loc: GeoLocation) => {
    if (!selectedPhotoId) return;
    updatePhotoGeo(selectedPhotoId, loc);
  };

  const updatePhotoGeo = (id: string, geo: GeoLocation | null) => {
    setPhotos(prev => prev.map(p =>
      p.id === id ? { ...p, geo, status: geo ? 'tagged' : 'pending' } : p
    ));
  };

  const handleApplyToAll = () => {
    const sourcePhoto = photos.find(p => p.id === selectedPhotoId);

    if (!sourcePhoto || !sourcePhoto.geo) {
      alert("Please set a location on the current photo first.");
      return;
    }

    const count = photos.length;
    const locName = sourcePhoto.geo.locationName || 'Selected Location';

    if (window.confirm(`Apply location "${locName}" to all ${count} photos? This will overwrite existing tags.`)) {
      const geoToCopy = { ...sourcePhoto.geo };

      setPhotos(prevPhotos => prevPhotos.map(p => ({
        ...p,
        geo: { ...geoToCopy },
        status: 'tagged'
      })));

      // Give UI a moment to update then alert
      setTimeout(() => {
        alert(`Success! Location applied to all ${count} photos. You can now Download All.`);
      }, 100);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || !selectedPhotoId) return;

    setIsSearching(true);
    try {
      const result = await findLocationByText(searchQuery);
      if (result) {
        updatePhotoGeo(selectedPhotoId, result);
      } else {
        alert("Could not find location.");
      }
    } catch (err) {
      console.error(err);
      alert("Search failed.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleAIGuess = async () => {
    if (!selectedPhotoId || !selectedPhoto) return;
    setIsProcessingAI(true);
    try {
      const result = await suggestLocationFromImage(selectedPhoto.previewUrl);
      if (result) {
        updatePhotoGeo(selectedPhotoId, result);
      } else {
        alert("AI could not determine the location confidently.");
      }
    } catch (err) {
      console.error(err);
      alert("AI processing failed.");
    } finally {
      setIsProcessingAI(false);
    }
  };

  const downloadPhoto = (photo: PhotoData) => {
    if (!photo.geo) return;
    try {
      const newDataUrl = addGeoTagToDataUrl(photo.previewUrl, photo.geo.lat, photo.geo.lng);

      const link = document.createElement('a');
      link.href = newDataUrl;
      link.download = `geotagged-${photo.file.name}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error(e);
      alert("Failed to write EXIF data.");
    }
  };

  const handleDownloadAll = async () => {
    const photosToDownload = photos.filter(p => p.geo);
    if (photosToDownload.length === 0) {
      alert("No tagged photos to download.");
      return;
    }

    setIsZipping(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder("geotagged_photos");

      if (!folder) throw new Error("Could not create zip folder");

      // Process photos
      await Promise.all(photosToDownload.map(async (photo) => {
        if (!photo.geo) return;
        const taggedDataUrl = addGeoTagToDataUrl(photo.previewUrl, photo.geo.lat, photo.geo.lng);
        const base64Data = taggedDataUrl.split(',')[1];
        folder.file(photo.file.name, base64Data, { base64: true });
      }));

      const content = await zip.generateAsync({ type: "blob" });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = "geotagged_photos.zip";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

    } catch (e) {
      console.error("Zip Error", e);
      alert("Failed to create zip file.");
    } finally {
      setIsZipping(false);
    }
  };

  const removePhoto = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPhotos(prev => {
      const remaining = prev.filter(p => p.id !== id);
      if (selectedPhotoId === id && remaining.length > 0) {
        setSelectedPhotoId(remaining[0].id);
      } else if (remaining.length === 0) {
        setSelectedPhotoId(null);
      }
      return remaining;
    });
  };

  const clearGeotag = () => {
    if (selectedPhotoId) {
      updatePhotoGeo(selectedPhotoId, null);
    }
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    navigator.geolocation.getCurrentPosition((position) => {
      if (selectedPhotoId) {
        updatePhotoGeo(selectedPhotoId, {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          locationName: "Current Device Location"
        });
      }
    }, () => {
      alert("Unable to retrieve your location");
    });
  };

  const onCoordinateEditorChange = (lat: number, lng: number) => {
    if (selectedPhotoId) {
      const currentName = selectedPhoto?.geo?.locationName || 'Manual Location';
      updatePhotoGeo(selectedPhotoId, { lat, lng, locationName: currentName });
    }
  };

  return (
    <div className={`flex flex-col md:flex-row h-screen bg-gray-900 overflow-hidden ${antigravityMode ? 'antigravity-active' : ''}`}>
      <style>{`
        .physics-mode * {
            transition: none !important;
        }
      `}</style>

      {/* Sidebar - Photo List */}
      <div
        ref={sidebarRef}
        className={`${selectedPhotoId ? 'hidden md:flex' : 'flex'} ${antigravityMode ? 'physics-mode' : ''} w-full md:w-80 bg-gray-800 border-r border-gray-700 flex-col z-20 h-full relative overflow-hidden`}
      >
        <div className="p-4 border-b border-gray-700 bg-gray-800 z-10 shadow-md">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <MapPin className="text-blue-500" />
            GeoTagger AI
          </h1>
          <p className="text-xs text-gray-400 mt-1">Limit: {photos.length}/{MAX_PHOTOS} photos</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {photos.length === 0 && (
            <div className="text-center text-gray-500 py-10">
              <p className="text-sm">No photos added yet.</p>
            </div>
          )}

          {photos.map(photo => (
            <div
              key={photo.id}
              ref={(el) => {
                if (el) photoRefs.current.set(photo.id, el);
                else photoRefs.current.delete(photo.id);
              }}
              onClick={() => setSelectedPhotoId(photo.id)}
              className={`relative group flex gap-3 p-3 rounded-lg cursor-pointer transition-all border shrink-0 ${selectedPhotoId === photo.id
                ? 'bg-blue-900/30 border-blue-500'
                : 'bg-gray-750 border-transparent hover:bg-gray-700'
                }`}
            >
              <img
                src={photo.previewUrl}
                className="w-16 h-16 object-cover rounded bg-gray-900"
                alt="Thumbnail"
              />
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                <p className="text-sm font-medium text-gray-200 truncate">{photo.file.name}</p>
                <div className="flex items-center gap-1.5">
                  {photo.geo ? (
                    <>
                      <CheckCircle2 size={12} className="text-green-500" />
                      <span className="text-xs text-green-400 font-medium">Tagged</span>
                    </>
                  ) : (
                    <span className="text-xs text-gray-500">No Location</span>
                  )}
                </div>
              </div>
              <button
                onClick={(e) => removePhoto(photo.id, e)}
                className="opacity-0 group-hover:opacity-100 absolute top-2 right-2 p-1 text-gray-400 hover:text-red-400 transition-opacity"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-gray-700 bg-gray-800 space-y-2">
          <ImageUploader onFilesSelected={handleFilesSelected} />
          <div className="flex justify-between items-center pt-2">
            <button
              onClick={() => setAntigravityMode(!antigravityMode)}
              className={`text-[10px] flex items-center gap-1 px-2 py-1 rounded ${antigravityMode ? 'text-yellow-400 bg-yellow-400/10' : 'text-gray-500 hover:text-gray-300'}`}
            >
              <Rocket size={10} /> {antigravityMode ? 'Gravity OFF' : 'Antigravity'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className={`${!selectedPhotoId ? 'hidden md:flex' : 'flex'} flex-1 flex-col min-w-0 bg-gray-900 relative h-full`}>
        {!selectedPhoto ? (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-500 p-8">
            <MapPin size={64} className="mb-4 opacity-20" />
            <p className="text-lg font-medium">Select or upload a photo to begin tagging</p>
          </div>
        ) : (
          <div className="flex-1 flex flex-col h-full">

            {/* Toolbar */}
            <div className="h-16 bg-gray-800 border-b border-gray-700 flex items-center px-4 md:px-6 justify-between gap-4 shrink-0 z-30">
              <div className="flex items-center gap-2 md:gap-3 flex-1 min-w-0">
                <button
                  onClick={() => setSelectedPhotoId(null)}
                  className="md:hidden p-2 -ml-2 text-gray-400 hover:text-white"
                >
                  <ChevronLeft size={24} />
                </button>

                <button
                  onClick={handleAIGuess}
                  disabled={isProcessingAI}
                  className="flex items-center gap-2 px-2 md:px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-xs md:text-sm font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {isProcessingAI ? <Loader2 className="animate-spin w-4 h-4" /> : <Wand2 className="w-4 h-4" />}
                  <span className="hidden sm:inline">AI Detect</span>
                  <span className="sm:hidden">AI</span>
                </button>

                <form onSubmit={handleSearch} className="relative flex-1 max-w-md min-w-0">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search address..."
                    className="w-full bg-gray-900 border border-gray-600 rounded-md py-1.5 pl-9 pr-4 text-sm text-white focus:outline-none focus:border-blue-500"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {isSearching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin" />}
                </form>
              </div>

              <div className="flex items-center gap-2">
                {/* Download All Button - Always visible, disabled if no tags */}
                <button
                  onClick={handleDownloadAll}
                  disabled={taggedCount === 0 || isZipping}
                  className={`flex items-center gap-2 px-3 md:px-4 py-2 border rounded-md text-sm font-medium shadow-sm transition-colors whitespace-nowrap ${taggedCount > 0
                    ? 'bg-gray-700 hover:bg-gray-600 border-gray-600 text-gray-100'
                    : 'bg-gray-800 border-gray-700 text-gray-500 cursor-not-allowed'
                    }`}
                  title={taggedCount > 0 ? "Download all tagged photos as a Zip file" : "Tag photos first to download"}
                >
                  {isZipping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Archive className="w-4 h-4" />}
                  <span className="hidden lg:inline">Download All ({taggedCount})</span>
                  <span className="lg:hidden">Zip</span>
                </button>

                {selectedPhoto.geo && (
                  <button
                    onClick={() => downloadPhoto(selectedPhoto)}
                    className="flex items-center gap-2 px-3 md:px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-md text-sm font-medium shadow-sm transition-colors whitespace-nowrap"
                    title="Download current photo"
                  >
                    <Download className="w-4 h-4" />
                    <span className="hidden sm:inline">Save</span>
                  </button>
                )}
              </div>
            </div>

            {/* Editor Workspace */}
            <div className="flex-1 flex flex-col md:flex-row min-h-0">
              {/* Image Preview */}
              <div className="w-full md:w-1/2 h-1/2 md:h-full bg-black relative shrink-0">
                <ZoomableImage
                  src={selectedPhoto.previewUrl}
                  className="w-full h-full"
                />

                {/* Interactive Info Overlay */}
                <div className="absolute bottom-4 left-4 right-4 bg-gray-900/95 backdrop-blur-md border border-gray-700 p-4 rounded-xl shadow-2xl max-w-md mx-auto z-20 max-h-[85%] overflow-y-auto">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-white font-semibold flex items-center gap-2 text-sm md:text-base">
                      <MapPin className="w-4 h-4 text-blue-400" />
                      Location
                    </h3>
                    <div className="flex gap-2">
                      {selectedPhoto.geo ? (
                        <>
                          <span className="text-[10px] uppercase tracking-wider bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full border border-blue-500/30 flex items-center gap-1">
                            <CheckCircle2 size={10} /> Tagged
                          </span>
                          <button onClick={clearGeotag} className="text-gray-400 hover:text-red-400 transition-colors" title="Remove Geotag">
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <span className="text-[10px] uppercase tracking-wider bg-gray-700 text-gray-400 px-2 py-0.5 rounded-full border border-gray-600">
                          No Tag
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Coordinate Editor */}
                  <CoordinateEditor
                    location={selectedPhoto.geo}
                    onLocationChange={onCoordinateEditorChange}
                    onUseCurrentLocation={useCurrentLocation}
                    className="mb-4"
                  />

                  {/* Location Name Field */}
                  <div className="mt-2">
                    <label className="text-xs text-gray-400 block mb-1 font-semibold">Location Name</label>
                    <input
                      type="text"
                      value={selectedPhoto.geo?.locationName || ''}
                      onChange={(e) => {
                        const newGeo = selectedPhoto.geo ? { ...selectedPhoto.geo } : { lat: 0, lng: 0 };
                        updatePhotoGeo(selectedPhotoId, { ...newGeo, locationName: e.target.value });
                      }}
                      placeholder="e.g. Paris, France"
                      className="w-full bg-gray-800 border border-gray-600 rounded px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none transition-colors"
                    />
                    {selectedPhoto.geo?.address && (
                      <p className="text-xs text-gray-400 mt-1 pl-1 truncate" title={selectedPhoto.geo.address}>
                        {selectedPhoto.geo.address}
                      </p>
                    )}
                  </div>

                  {/* Apply to All Button */}
                  {selectedPhoto.geo && (
                    <button
                      onClick={handleApplyToAll}
                      className="mt-4 w-full flex items-center justify-center gap-2 bg-blue-900/30 border border-blue-500/50 hover:bg-blue-900/50 text-blue-200 py-2 rounded-md text-sm font-medium transition-colors"
                    >
                      <Copy size={14} />
                      Apply location to all {photos.length} photos
                    </button>
                  )}

                  {!selectedPhoto.geo && (
                    <p className="text-xs text-gray-500 mt-3 text-center italic">
                      Use the form above or click the map to add a tag.
                    </p>
                  )}
                </div>
              </div>

              {/* Map */}
              <div className="w-full md:w-1/2 h-1/2 md:h-full relative bg-gray-800 border-t md:border-t-0 md:border-l border-gray-700 shrink-0">
                <MapComponent
                  location={selectedPhoto.geo}
                  onLocationSelect={handleManualMapSelect}
                  className="z-0"
                />
                <div className="absolute top-4 right-4 z-[400] bg-white/90 text-black px-3 py-1 rounded shadow text-xs font-semibold backdrop-blur-sm pointer-events-none hidden md:block">
                  Click map to set location
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}

export default App;