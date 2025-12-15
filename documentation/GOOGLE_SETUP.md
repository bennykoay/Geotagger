# Google Cloud Setup Guide for GeoTagger AI

You are seeing the "Not configured" screen because your application needs a **Client ID** to identify itself to Google.

## Step 1: Create Project
1.  Go to [Google Cloud Console](https://console.cloud.google.com/).
2.  Click **Create Project** (or select an existing one).
3.  Name it `GeoTagger AI` and click **Create**.

## Step 2: Enable APIs
1.  Go to **APIs & Services > Library**.
2.  Search for and ENABLE these two APIs:
    *   **Google Photos Library API**
    *   **Google Picker API**

## Step 3: Configure Consent Screen
1.  Go to **APIs & Services > OAuth consent screen**.
2.  Select **External** and click **Create**.
3.  Fill in required fields (App name: Geotagger, User support email: yours).
4.  **Important**: In "Authorized domains", you don't need to add anything for localhost testing usually, or add `localhost`.
5.  Click **Save and Continue**.
6.  **Scopes**: Click "Add or Remove Scopes".
    *   Add `.../auth/photoslibrary.readonly`.
7.  **Test Users**: Add your own Google email address so you can log in during testing.

## Step 4: Create Credentials (The Key Part)
1.  Go to **APIs & Services > Credentials**.
2.  Click **+ CREATE CREDENTIALS** > **OAuth client ID**.
3.  Application type: **Web application**.
4.  Name: `Geotagger Base`.
5.  **Authorized Javascript Origins**:
    *   Add `http://localhost:3000` (since your app runs on port 3000).
6.  Click **Create**.
7.  **COPY YOUR CLIENT ID**.

## Step 5: Create API Key
1.  Still in **Credentials**, click **+ CREATE CREDENTIALS** > **API Key**.
2.  **COPY YOUR API KEY**.

## Step 6: Update Code
1.  Open the file `.env.local` (or rename `.env.example` to `.env.local`).
2.  Paste your values:
    ```env
    VITE_GOOGLE_CLIENT_ID=your_client_id_from_step_4
    VITE_GOOGLE_API_KEY=your_api_key_from_step_5
    ```
3.  **Restart** your app in the terminal (`Ctrl+C`, then `npm run dev`) to load the new env vars.
