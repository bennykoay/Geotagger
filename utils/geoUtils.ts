export interface DMS {
    d: number;
    m: number;
    s: number;
    dir: string; // N, S, E, W
  }
  
  export const toDMS = (deg: number, type: 'lat' | 'lng'): DMS => {
    const abs = Math.abs(deg);
    const d = Math.floor(abs);
    const minFloat = (abs - d) * 60;
    const m = Math.floor(minFloat);
    const s = parseFloat(((minFloat - m) * 60).toFixed(4));
    
    let dir = '';
    if (type === 'lat') dir = deg >= 0 ? 'N' : 'S';
    if (type === 'lng') dir = deg >= 0 ? 'E' : 'W';
  
    return { d, m, s, dir };
  };
  
  export const fromDMS = (d: number, m: number, s: number, dir: string): number => {
    let val = d + m / 60 + s / 3600;
    if (dir === 'S' || dir === 'W') {
      val = -val;
    }
    return parseFloat(val.toFixed(7));
  };
  
  export const parseCoordinateString = (str: string): { lat: number, lng: number } | null => {
      // Basic parser for "lat, lng" string
      const parts = str.split(',').map(s => s.trim());
      if (parts.length === 2) {
          const lat = parseFloat(parts[0]);
          const lng = parseFloat(parts[1]);
          if (!isNaN(lat) && !isNaN(lng)) {
              return { lat, lng };
          }
      }
      return null;
  };