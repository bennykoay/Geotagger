# Setup Guide for GeoTagger AI

## Prerequisites
This project is built with **React** and **Vite**, which run on the **Node.js** runtime.

### 1. Install Node.js
**Recommended Method (Windows Terminal):**
Run this command to install automatically:
```powershell
winget install -e --id OpenJS.NodeJS.LTS
```

**Manual Method:**
1.  Go to [nodejs.org](https://nodejs.org/).
2.  Download the **LTS (Long Term Support)** version for Windows.
3.  Run the installer. **Important**: Ensure the option "Add to PATH" is checked.
4.  Restart your terminal (PowerShell/Command Prompt) or VS Code to pick up the new path.

### 2. Verify Installation
Run the following in your terminal:
```powershell
node -v
npm -v
```
You should see version numbers (e.g., `v20.x.x` and `10.x.x`).

## Installation
Once Node.js is ready:

1.  **Install Dependencies**:
    ```bash
    npm install
    ```
    This downloads libraries like React, Leaflet, and the new `matter-js` physics engine.

2.  **Start Development Server**:
    ```bash
    npm run dev
    ```
    This will give you a local URL (e.g., `http://localhost:5173`) to open in your browser.

## Troubleshooting
*   **"npm not recognized"**: Restart your computer if restarting the terminal didn't work.
*   **"EADDRINUSE"**: Another app is using the port. Vite will usually pick the next one automatically.
