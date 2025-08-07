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
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          inlineData: {
            data: imageBytes.toString("base64"),
            mimeType: "image/jpeg",
          },
        },
        { 
          text: `Look at this image carefully. I need you to identify ONLY the exact sensitive body parts that need blurring.

IMPORTANT: Only mark tiny specific areas, NOT large body regions:

TARGET AREAS (mark these if visible):
- Nipples (male or female)
- Penis or testicles
- Vulva or vagina
- Exposed buttocks/anus
- Any clearly visible intimate body parts

MARK AS NSFW if you see:
- Sexual acts or positions
- Touching of genitals
- Oral contact with genitals
- Clear nudity with visible private parts
- Any intimate sexual activity

For each tiny sensitive spot you find, give me SMALL coordinates (like 3-8% width/height maximum).

Format:
ANALYSIS: [what specific parts you see]
NSFW: [YES only if actual nipples/genitals are visible]
REGIONS: [tiny areas only - example "45,35,4,6" for a small nipple area]

If no actual nipples/genitals are clearly visible, respond with NSFW: NO` 
        },
      ],
    });

    let result: NSFWDetectionResult;
    
    if (response.text) {
      console.log("Gemini Response:", response.text);
      
      const text = response.text.toLowerCase();
      const isNSFW = text.includes('nsfw: yes');
      
      // Extract regions if found
      let regions: Array<{x: number, y: number, width: number, height: number, confidence: number}> = [];
      
      if (isNSFW) {
        const regionsMatch = response.text.match(/regions:\s*(.+?)(?:\n|$)/i);
        if (regionsMatch) {
          const regionsText = regionsMatch[1];
          // Parse comma-separated coordinates like "25,30,10,15"
          const coordinates = regionsText.match(/\d+,\d+,\d+,\d+/g);
          if (coordinates) {
            regions = coordinates.map(coord => {
              const [x, y, width, height] = coord.split(',').map(Number);
              // Limit region size to max 8% to ensure only tiny sensitive areas are blurred
              const maxSize = 8;
              const limitedWidth = Math.min(width, maxSize);
              const limitedHeight = Math.min(height, maxSize);
              return { x, y, width: limitedWidth, height: limitedHeight, confidence: 0.8 };
            });
          }
        }
      }
      
      result = {
        isNSFW,
        confidence: isNSFW ? 0.8 : 0.2,
        regions,
        description: response.text.substring(0, 300),
      };
    } else {
      console.error("Empty response from Gemini API");
      // For empty responses, return a more permissive result to avoid blocking processing
      result = {
        isNSFW: true, // Mark as NSFW when uncertain to ensure content gets analyzed
        confidence: 0.5,
        regions: [],
        description: "Empty response from API - marked for processing",
      };
    }
    
    console.log("NSFW Detection Result:", JSON.stringify(result, null, 2));
    return result;
    
  } catch (error) {
    console.error("Error detecting NSFW regions:", error);
    
    // Return safe result on error - no blur applied
    return {
      isNSFW: false,
      confidence: 0.0,
      regions: [],
      description: `Error during analysis: ${error instanceof Error ? error.message : 'Unknown error'} - processing without blur`,
    };
  }
}
