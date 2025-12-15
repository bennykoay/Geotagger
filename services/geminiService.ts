import { GoogleGenAI, Type } from "@google/genai";
import { GeoLocation } from "../types";

const getClient = () => {
  // We create a new client each time to ensure we pick up the latest API key from env if it changes (rare but safe)
  // In a real app with user input key, this is critical.
  const apiKey = process.env.API_KEY || '';
  if (!apiKey) {
    throw new Error("API Key not found");
  }
  return new GoogleGenAI({ apiKey });
};

// Use Vision capabilities to guess location
export const suggestLocationFromImage = async (base64Image: string): Promise<GeoLocation | null> => {
  try {
    const ai = getClient();
    // Using flash for speed/vision analysis
    const modelId = "gemini-2.5-flash";

    // Extract the raw base64 data without the data:image/jpeg;base64, prefix if present
    const cleanBase64 = base64Image.split(',')[1] || base64Image;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: cleanBase64
            }
          },
          {
            text: "Analyze this image. Identify the location where it was taken as precisely as possible. Return a JSON object with 'lat', 'lng' (numbers) and a 'locationName' (string). If you cannot determine the location confidently, return null."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            lat: { type: Type.NUMBER },
            lng: { type: Type.NUMBER },
            locationName: { type: Type.STRING }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return null;

    const result = JSON.parse(text);
    if (result && typeof result.lat === 'number' && typeof result.lng === 'number') {
      return result as GeoLocation;
    }
    return null;

  } catch (error) {
    console.error("Error suggesting location:", error);
    return null;
  }
};

// Use Google Maps Grounding to find coordinates from text
export const findLocationByText = async (query: string, userLat?: number, userLng?: number): Promise<GeoLocation | null> => {
  try {
    const ai = getClient();
    const modelId = "gemini-2.5-flash";

    // We use tools to get grounding, then ask the model to extract coordinates from the grounding or its knowledge
    // We explicitly ask for placeId and address now.
    const response = await ai.models.generateContent({
      model: modelId,
      contents: `Find the precise coordinates for: "${query}". Return the result in JSON format with "lat", "lng", "locationName", "placeId" (Google Maps Place ID if available), and "address" (formatted address).`,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: userLat && userLng ? {
          retrievalConfig: {
            latLng: {
              latitude: userLat,
              longitude: userLng
            }
          }
        } : undefined,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            lat: { type: Type.NUMBER },
            lng: { type: Type.NUMBER },
            locationName: { type: Type.STRING },
            placeId: { type: Type.STRING },
            address: { type: Type.STRING }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return null;
    const result = JSON.parse(text);

    if (result && typeof result.lat === 'number' && typeof result.lng === 'number') {
      return result as GeoLocation;
    }

    return null;
  } catch (error) {
    console.error("Error finding location by text:", error);
    return null;
  }
};