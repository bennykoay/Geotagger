import piexif from 'piexifjs';

// Convert decimal degrees to DMS (Degrees, Minutes, Seconds) format required by EXIF
const toDMS = (deg: number): [[number, number], [number, number], [number, number]] => {
  const absolute = Math.abs(deg);
  const degrees = Math.floor(absolute);
  const minutes = Math.floor((absolute - degrees) * 60);
  const seconds = (absolute - degrees - minutes / 60) * 3600;

  // Use large denominators to preserve precision
  return [
    [degrees, 1],
    [minutes, 1],
    [Math.round(seconds * 10000), 10000],
  ];
};

export const getExifFromDataUrl = (dataUrl: string): any => {
  try {
    return piexif.load(dataUrl);
  } catch (e) {
    console.warn('No EXIF data found or invalid format', e);
    return null;
  }
};

export const addGeoTagToDataUrl = (dataUrl: string, lat: number, lng: number): string => {
  let exifObj;
  try {
    exifObj = piexif.load(dataUrl);
  } catch (e) {
    // If load fails (e.g. no existing EXIF segment), create a fresh structure
    exifObj = { "0th": {}, "Exif": {}, "GPS": {}, "1st": {}, "thumbnail": null };
  }

  // Ensure GPS IFD object exists before trying to assign properties to it
  if (!exifObj['GPS']) {
    exifObj['GPS'] = {};
  }

  const latDMS = toDMS(lat);
  const lngDMS = toDMS(lng);
  const latRef = lat >= 0 ? 'N' : 'S';
  const lngRef = lng >= 0 ? 'E' : 'W';

  exifObj['GPS'][piexif.GPSIFD.GPSLatitude] = latDMS;
  exifObj['GPS'][piexif.GPSIFD.GPSLatitudeRef] = latRef;
  exifObj['GPS'][piexif.GPSIFD.GPSLongitude] = lngDMS;
  exifObj['GPS'][piexif.GPSIFD.GPSLongitudeRef] = lngRef;
  
  // Version is required for valid GPS IFD
  exifObj['GPS'][piexif.GPSIFD.GPSVersionID] = [2, 2, 0, 0];

  const exifBytes = piexif.dump(exifObj);
  return piexif.insert(exifBytes, dataUrl);
};

export const parseGeoFromExif = (exifObj: any): { lat: number, lng: number } | null => {
  try {
    const gps = exifObj['GPS'];
    if (!gps || !gps[piexif.GPSIFD.GPSLatitude] || !gps[piexif.GPSIFD.GPSLongitude]) {
      return null;
    }

    const convertDMSToDD = (dms: number[][], ref: string) => {
      const degrees = dms[0][0] / dms[0][1];
      const minutes = dms[1][0] / dms[1][1];
      const seconds = dms[2][0] / dms[2][1];
      let dd = degrees + minutes / 60 + seconds / 3600;
      if (ref === 'S' || ref === 'W') {
        dd = dd * -1;
      }
      return dd;
    };

    const lat = convertDMSToDD(gps[piexif.GPSIFD.GPSLatitude], gps[piexif.GPSIFD.GPSLatitudeRef]);
    const lng = convertDMSToDD(gps[piexif.GPSIFD.GPSLongitude], gps[piexif.GPSIFD.GPSLongitudeRef]);

    return { lat, lng };
  } catch (e) {
    return null;
  }
};