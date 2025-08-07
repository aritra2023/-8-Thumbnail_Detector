const { detectNSFWRegions } = require('./server/services/gemini.ts');
const path = require('path');

// Test the NSFW detection with a sample image
async function testGeminiAPI() {
  try {
    // Look for any generated thumbnails to test with
    const fs = require('fs');
    const thumbnailsDir = path.join(process.cwd(), "thumbnails");
    
    if (fs.existsSync(thumbnailsDir)) {
      const files = fs.readdirSync(thumbnailsDir);
      console.log("Found thumbnail files:", files);
      
      const originalFile = files.find(f => f.includes('_original.jpg'));
      if (originalFile) {
        const imagePath = path.join(thumbnailsDir, originalFile);
        console.log("Testing with:", imagePath);
        
        const result = await detectNSFWRegions(imagePath);
        console.log("Detection result:", JSON.stringify(result, null, 2));
      } else {
        console.log("No original thumbnail found for testing");
      }
    } else {
      console.log("No thumbnails directory found");
    }
  } catch (error) {
    console.error("Test failed:", error);
  }
}

testGeminiAPI();