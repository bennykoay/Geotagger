# GeoTagger AI - Application Runbook & Future Development

## Overview
GeoTagger AI is a client-side React application that allows users to view, edit, and add EXIF GPS metadata to JPEG images. It leverages Google Gemini AI for visual location estimation and Google Maps Grounding for address search.

## Features
*   **Photo Management**: Upload up to 20 JPEG images.
*   **Exif Editing**: Reads and writes standard GPS tags using `piexifjs`.
*   **AI Location**: Uses Gemini Vision (Flash model) to guess location from image pixels.
*   **Search**: Uses Google Search/Maps Grounding to find coordinates for addresses.
*   **Batch Operations**: Apply one location to all uploaded photos.
*   **Bulk Download**: ZIP all tagged photos for easy export.
*   **Antigravity Mode**: A playful UI toggle for fun.

## User Guide
1.  **Upload**: Drag & drop up to 20 JPEGs.
2.  **Select**: Click a photo in the sidebar.
3.  **Tag**:
    *   *Manual*: Click the map or enter coordinates.
    *   *AI*: Click "AI Detect" to let Gemini guess.
    *   *Search*: Type an address in the top bar.
    *   *Current Location*: Click "My current location" in the editor panel.
4.  **Apply All**: If all photos are from the same spot, tag one, then click "Apply location to all" in the bottom of the editor panel.
5.  **Download**: Click "Download All" in the top right to get a ZIP file.

## Technical Stack
*   **Frontend**: React, Tailwind CSS, Lucide Icons.
*   **Mapping**: Leaflet + OpenStreetMap + Google Hybrid Tiles.
*   **AI**: `@google/genai` SDK.
*   **EXIF**: `piexifjs` library.
*   **Zip**: `jszip` library.

## Future Development (Google Integrations)

### 1. Google Drive & Photos Integration
To allow direct picking from Google Photos (as requested), the app needs to become a registered Google Cloud Project.
*   **Why it's not here yet**: Requires `Client ID`, `API Key`, and enabled "Google Picker API" and "Google Photos Library API" in GCP Console, which cannot be simulated in a sandbox.
*   **Implementation Steps**:
    1.  Create GCP Project.
    2.  Enable "Google Photos Library API".
    3.  Implement OAuth2 flow to get a user token.
    4.  Use the `gapi.picker` library to render the Google Photos selector.
    5.  Fetch the image blob directly from the selection URL.

### 2. Google Antigravity (Easter Egg)
The current "Antigravity" mode is a simple CSS transform effect.
*   **Enhanced Version**: Integrate `matter.js` physics engine.
*   **Behavior**: Make the photos in the sidebar fall and bounce off the bottom of the screen when the toggle is active.
*   **GenAI Twist**: Ask Gemini to generate a "Gravity config" based on the image content (e.g., heavy industrial photos fall faster).

### 3. Advanced Map Grounding
Currently, we search for text.
*   **Future**: Use "Place Id" from the Gemini response to get rich data (reviews, photos) and display a "Did you mean?" card if the location is ambiguous.

## Troubleshooting
*   **"Apply to All" didn't work**: Ensure the source photo has a green "Tagged" status before clicking apply. The confirmation alert will tell you how many photos were updated.
*   **Download fails**: Ensure all photos are actually JPEGs. PNGs cannot store EXIF GPS data in the same way.
*   **Map not loading**: Check internet connection; Leaflet tiles require network access.
