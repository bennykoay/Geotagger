import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { GeoLocation } from '../types';

// Use CDN URLs for Leaflet markers to avoid bundler import issues with image files
const iconUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const iconRetinaUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png';
const shadowUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: iconUrl,
  iconRetinaUrl: iconRetinaUrl,
  shadowUrl: shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

interface MapComponentProps {
  location: GeoLocation | null;
  onLocationSelect?: (loc: GeoLocation) => void;
  className?: string;
  isInteractive?: boolean;
}

const MapComponent: React.FC<MapComponentProps> = ({ location, onLocationSelect, className, isInteractive = true }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current).setView([0, 0], 2);

      // Base layers
      const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      });

      const googleHybrid = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
        attribution: '&copy; Google'
      });

      // Add default layer (Google Hybrid as requested by user preference "especially satellite view")
      googleHybrid.addTo(mapInstanceRef.current);

      // Layer Control
      const baseMaps = {
        "Google Satellite": googleHybrid,
        "OpenStreetMap": osm
      };
      L.control.layers(baseMaps).addTo(mapInstanceRef.current);

      mapInstanceRef.current.on('click', (e: L.LeafletMouseEvent) => {
        if (isInteractive && onLocationSelect) {
          onLocationSelect({
            lat: e.latlng.lat,
            lng: e.latlng.lng,
            locationName: `Selected (${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)})`
          });
        }
      });
    }

    return () => {
      // Cleanup if needed
    };
  }, [isInteractive, onLocationSelect]);

  // Update marker and view when location changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (location) {
      if (markerRef.current) {
        markerRef.current.setLatLng([location.lat, location.lng]);
      } else {
        markerRef.current = L.marker([location.lat, location.lng]).addTo(map);
      }

      // Only fly to if considerable distance or first load? 
      // For editor, setView is snappier.
      map.setView([location.lat, location.lng], 16); // Zoom level 16 for satellite detail

      const popupContent = `
        <div class="text-sm">
            <strong class="block mb-1 text-base">${location.locationName || 'Location'}</strong>
            ${location.address ? `<div class="text-gray-600 mb-1">${location.address}</div>` : ''}
            <div class="text-xs text-gray-500 mb-2">${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}</div>
            ${location.placeId ? `
                <a href="https://www.google.com/maps/place/?q=place_id:${location.placeId}" target="_blank" class="text-blue-600 hover:underline flex items-center gap-1">
                    View on Google Maps &rarr;
                </a>
            ` : ''}
        </div>
      `;

      markerRef.current.bindPopup(popupContent).openPopup();
    }
  }, [location]);

  return <div ref={mapContainerRef} className={`w-full h-full ${className}`} />;
};

export default MapComponent;