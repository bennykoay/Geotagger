import React, { useState, useRef, useEffect } from 'react';
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react';

interface ZoomableImageProps {
  src: string;
  alt?: string;
  className?: string;
}

const ZoomableImage: React.FC<ZoomableImageProps> = ({ src, alt, className }) => {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Reset zoom when image changes
  useEffect(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, [src]);

  const handleWheel = (e: React.WheelEvent) => {
    // Prevent default scroll behavior of the page only if we are zoomed in or zooming in
    if (scale > 1 || e.deltaY < 0) {
        // We can't strictly preventDefault on React synthetic passive events easily, 
        // but since this is an overflow-hidden container, page scroll usually isn't triggered 
        // unless we hit boundaries. 
    }
    
    const delta = e.deltaY * -0.002;
    const newScale = Math.min(Math.max(1, scale + delta), 8);
    
    setScale(newScale);
    
    // If zoomed out completely, center image
    if (newScale === 1) {
        setPosition({ x: 0, y: 0 });
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    if (scale > 1) {
        setIsDragging(true);
        setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging && scale > 1) {
        e.preventDefault();
        setPosition({
            x: e.clientX - dragStart.x,
            y: e.clientY - dragStart.y
        });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };
  
  const zoomIn = () => setScale(s => Math.min(s + 0.5, 8));
  const zoomOut = () => {
      setScale(s => {
          const newS = Math.max(1, s - 0.5);
          if (newS === 1) setPosition({ x: 0, y: 0 });
          return newS;
      });
  };
  const resetZoom = () => {
      setScale(1);
      setPosition({ x: 0, y: 0 });
  };

  return (
    <div 
        ref={containerRef}
        className={`relative overflow-hidden bg-black flex items-center justify-center select-none ${className}`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
    >
      <img 
        src={src} 
        alt={alt} 
        style={{ 
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transition: isDragging ? 'none' : 'transform 0.1s ease-out',
            cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default'
        }}
        className="max-w-full max-h-full object-contain pointer-events-none" 
        draggable={false}
      />
      
      {/* Zoom Controls */}
      <div className="absolute bottom-4 right-4 flex gap-2 z-10">
          <button onClick={zoomOut} className="p-2 bg-gray-800/80 text-white rounded-full hover:bg-gray-700 backdrop-blur-sm border border-gray-600 shadow-lg">
              <ZoomOut size={16} />
          </button>
           <button onClick={resetZoom} className="p-2 bg-gray-800/80 text-white rounded-full hover:bg-gray-700 backdrop-blur-sm border border-gray-600 shadow-lg">
              <Maximize size={16} />
          </button>
          <button onClick={zoomIn} className="p-2 bg-gray-800/80 text-white rounded-full hover:bg-gray-700 backdrop-blur-sm border border-gray-600 shadow-lg">
              <ZoomIn size={16} />
          </button>
      </div>
      
      {/* Hint */}
      {scale === 1 && (
          <div className="absolute top-4 left-4 text-xs text-gray-500 bg-black/50 px-2 py-1 rounded backdrop-blur-sm pointer-events-none">
              Scroll to zoom • Drag to pan
          </div>
      )}
    </div>
  );
};

export default ZoomableImage;