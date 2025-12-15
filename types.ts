export interface GeoLocation {
  lat: number;
  lng: number;
  locationName?: string;
  placeId?: string;
  address?: string;
}

export interface PhotoData {
  id: string;
  file: File;
  previewUrl: string;
  originalExif: any; // Raw EXIF data object
  geo: GeoLocation | null;
  status: 'pending' | 'processing' | 'tagged' | 'error';
  statusMessage?: string;
}

export enum MapMode {
  VIEW = 'VIEW',
  PICK = 'PICK'
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
    placeAnswerSources?: {
      reviewSnippets?: {
        snippet?: string;
      }[]
    }
  };
}