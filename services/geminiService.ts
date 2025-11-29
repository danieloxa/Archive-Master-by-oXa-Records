import { SunoSong } from "../types";

// Optimized parser for direct JSON arrays (Suno exports)
const processRawData = (data: any[]): SunoSong[] => {
    return data.map((item: any, index) => ({
        id: item.id || `json-${index}-${Date.now()}`,
        title: item.title || item.display_name || item.name || `Untitled ${index + 1}`,
        audioUrl: item.audio_url || item.audioUrl || item.link || "",
        imageUrl: item.image_large_url || item.image_url || item.imageUrl || item.metadata?.image_url || "",
        metadata: item.metadata?.tags || item.tags || "",
        createdAt: item.created_at || new Date().toISOString(),
    })).filter(s => s.audioUrl && s.audioUrl.startsWith('http'));
};

export const parseSunoData = async (inputText: string): Promise<SunoSong[]> => {
  // 1. FAST PATH: Try to parse as pure JSON.
  try {
    const jsonAttempt = JSON.parse(inputText);
    
    if (Array.isArray(jsonAttempt)) {
      console.log("Direct JSON array detected.");
      return processRawData(jsonAttempt);
    } 
    // Sometimes the export might be wrapped in an object
    if (jsonAttempt.songs && Array.isArray(jsonAttempt.songs)) {
        return processRawData(jsonAttempt.songs);
    }
    
    // If we parsed JSON but couldn't find an array
    throw new Error("Valid JSON found, but it didn't contain a list of songs.");

  } catch (e) {
    // 2. ERROR PATH: If it's not JSON, we reject it.
    // Since we removed the AI, we cannot parse raw text copy-pastes anymore.
    console.error("Parsing error", e);
    throw new Error("Invalid Data Format. Please use the 'Get Script (V9)' button to generate a clean JSON export, or upload a .json file.");
  }
};