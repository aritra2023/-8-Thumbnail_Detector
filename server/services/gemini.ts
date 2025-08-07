import * as fs from "fs";
import { GoogleGenAI } from "@google/genai";

// This API key is from Gemini Developer API Key, not vertex AI API Key
const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || "AIzaSyD_9TW_aYeAlhWZGtNOQHM5SvISzX49CVw"
});

export interface NSFWDetectionResult {
  isNSFW: boolean;
  confidence: number;
  regions?: Array<{
    x: number;
    y: number;
    width: number;
    height: number;
    confidence: number;
  }>;
  description: string;
}

export async function analyzeImageForNSFW(imagePath: string): Promise<NSFWDetectionResult> {
  try {
    const imageBytes = fs.readFileSync(imagePath);
    
    const prompt = `Analyze this image for NSFW (Not Safe For Work) content. Look for:
    - Nudity or sexual content
    - Violence or gore
    - Inappropriate or adult content
    
    Respond with a JSON object containing:
    - isNSFW: boolean (true if any NSFW content is detected)
    - confidence: number (0-1, confidence in the detection)
    - description: string (brief description of what was detected or why it's safe)
    
    Be conservative in your assessment - when in doubt, mark as NSFW to err on the side of safety.`;

    const contents = [
      {
        inlineData: {
          data: imageBytes.toString("base64"),
          mimeType: "image/jpeg",
        },
      },
      prompt,
    ];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            isNSFW: { type: "boolean" },
            confidence: { type: "number" },
            description: { type: "string" },
          },
          required: ["isNSFW", "confidence", "description"],
        },
      },
      contents: contents,
    });

    const rawJson = response.text;
    
    if (rawJson) {
      const result: NSFWDetectionResult = JSON.parse(rawJson);
      return result;
    } else {
      throw new Error("Empty response from Gemini API");
    }
  } catch (error) {
    console.error("Error analyzing image for NSFW content:", error);
    // Return conservative result on error
    return {
      isNSFW: true,
      confidence: 0.8,
      description: "Error during analysis - marked as NSFW for safety",
    };
  }
}

export async function detectNSFWRegions(imagePath: string): Promise<NSFWDetectionResult> {
  try {
    const imageBytes = fs.readFileSync(imagePath);
    
    const prompt = `Analyze this image for NSFW content and identify specific regions that contain inappropriate content.

    Look for:
    - Nudity or sexual content
    - Violence or gore  
    - Inappropriate or adult content

    If NSFW content is found, try to identify the approximate regions (bounding boxes) where the inappropriate content is located.

    Respond with a JSON object containing:
    - isNSFW: boolean (true if any NSFW content is detected)
    - confidence: number (0-1, confidence in the detection)
    - regions: array of objects with x, y, width, height (as percentages 0-100 of image dimensions) and confidence for each inappropriate region
    - description: string (brief description of what was detected)

    Be conservative - when in doubt, mark as NSFW and blur larger regions to ensure safety.`;

    const contents = [
      {
        inlineData: {
          data: imageBytes.toString("base64"),
          mimeType: "image/jpeg",
        },
      },
      prompt,
    ];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            isNSFW: { type: "boolean" },
            confidence: { type: "number" },
            regions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  x: { type: "number" },
                  y: { type: "number" },
                  width: { type: "number" },
                  height: { type: "number" },
                  confidence: { type: "number" },
                },
                required: ["x", "y", "width", "height", "confidence"],
              },
            },
            description: { type: "string" },
          },
          required: ["isNSFW", "confidence", "description"],
        },
      },
      contents: contents,
    });

    const rawJson = response.text;
    
    if (rawJson) {
      const result: NSFWDetectionResult = JSON.parse(rawJson);
      return result;
    } else {
      throw new Error("Empty response from Gemini API");
    }
  } catch (error) {
    console.error("Error detecting NSFW regions:", error);
    // Return conservative result on error - blur entire image
    return {
      isNSFW: true,
      confidence: 0.8,
      regions: [{ x: 0, y: 0, width: 100, height: 100, confidence: 0.8 }],
      description: "Error during analysis - entire image marked for blurring for safety",
    };
  }
}
