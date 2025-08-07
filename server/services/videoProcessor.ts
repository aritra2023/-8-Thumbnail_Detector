import * as fs from "fs";
import * as path from "path";
import { exec } from "child_process";
import { promisify } from "util";
import sharp from "sharp";
import { detectNSFWRegions, type NSFWDetectionResult } from "./gemini";

const execAsync = promisify(exec);

export interface ProcessingResult {
  success: boolean;
  originalThumbnailPath?: string;
  processedThumbnailPath?: string;
  nsfwDetectionResults?: NSFWDetectionResult;
  processingTime?: string;
  error?: string;
}

export class VideoProcessor {
  private uploadsDir: string;
  private thumbnailsDir: string;

  constructor() {
    this.uploadsDir = path.join(process.cwd(), "uploads");
    this.thumbnailsDir = path.join(process.cwd(), "thumbnails");
    
    // Ensure directories exist
    if (!fs.existsSync(this.uploadsDir)) {
      fs.mkdirSync(this.uploadsDir, { recursive: true });
    }
    if (!fs.existsSync(this.thumbnailsDir)) {
      fs.mkdirSync(this.thumbnailsDir, { recursive: true });
    }
  }

  async extractThumbnail(videoPath: string, outputPath: string): Promise<void> {
    try {
      // Extract multiple frames to find the one with most sensitive content
      const tempDir = path.join(this.thumbnailsDir, 'temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      // Extract frames at different timestamps - more comprehensive sampling
      const timestamps = ['00:00:02', '00:00:05', '00:00:08', '00:00:11', '00:00:14', '00:00:17', '00:00:20', '00:00:25', '00:00:30'];
      const frameFiles: string[] = [];

      for (let i = 0; i < timestamps.length; i++) {
        const frameFile = path.join(tempDir, `frame_${i}.jpg`);
        const command = `ffmpeg -i "${videoPath}" -ss ${timestamps[i]} -vframes 1 -f image2 "${frameFile}" -y`;
        
        try {
          await execAsync(command);
          if (fs.existsSync(frameFile)) {
            frameFiles.push(frameFile);
          }
        } catch (frameError) {
          console.log(`Could not extract frame at ${timestamps[i]}, continuing...`);
        }
      }

      if (frameFiles.length === 0) {
        throw new Error("Could not extract any frames from video");
      }

      // Analyze each frame to find the one with most NSFW content
      let bestFrame = frameFiles[0];
      let highestNSFWScore = 0;

      for (const frameFile of frameFiles) {
        try {
          const analysis = await detectNSFWRegions(frameFile);
          const regionsCount = analysis.regions ? analysis.regions.length : 0;
          
          // Score calculation: prioritize frames with actual NSFW content
          let nsfwScore = 0;
          if (analysis.isNSFW) {
            // Give higher base score for any NSFW content
            nsfwScore = analysis.confidence * 10;
            // Bonus for multiple regions detected
            if (regionsCount > 0) {
              nsfwScore += regionsCount * 5;
            }
          }
          
          console.log(`Frame ${frameFile}: NSFW=${analysis.isNSFW}, Score=${nsfwScore}, Regions=${regionsCount}, Confidence=${analysis.confidence}`);
          
          if (nsfwScore > highestNSFWScore) {
            highestNSFWScore = nsfwScore;
            bestFrame = frameFile;
          }
        } catch (analysisError) {
          console.log(`Could not analyze frame ${frameFile}:`, analysisError);
        }
      }

      // If no NSFW content found in any frame, use the middle frame as fallback
      if (highestNSFWScore === 0) {
        console.log("No NSFW content detected in any frame, using middle frame");
        bestFrame = frameFiles[Math.floor(frameFiles.length / 2)];
      }

      // Copy the best frame as the final thumbnail
      fs.copyFileSync(bestFrame, outputPath);

      // Clean up temporary files
      frameFiles.forEach(file => {
        try {
          if (fs.existsSync(file)) fs.unlinkSync(file);
        } catch (cleanupError) {
          console.log(`Could not clean up ${file}`);
        }
      });

      // Remove temp directory if empty
      try {
        fs.rmdirSync(tempDir);
      } catch (dirError) {
        console.log(`Could not remove temp directory`);
      }

      console.log(`Selected best thumbnail with NSFW score: ${highestNSFWScore}`);
      
      if (!fs.existsSync(outputPath)) {
        throw new Error("Thumbnail extraction failed - output file not created");
      }
    } catch (error) {
      console.error("Error extracting thumbnail:", error);
      throw new Error("Failed to extract thumbnail from video");
    }
  }

  async blurRegions(imagePath: string, outputPath: string, regions: Array<{x: number, y: number, width: number, height: number}>): Promise<void> {
    try {
      const image = sharp(imagePath);
      const metadata = await image.metadata();
      
      if (!metadata.width || !metadata.height) {
        throw new Error("Could not get image dimensions");
      }

      let processedImage = image.clone();

      for (const region of regions) {
        // Convert percentage coordinates to pixel coordinates - keep regions small for precise blurring
        const x = Math.max(0, Math.round((region.x / 100) * metadata.width));
        const y = Math.max(0, Math.round((region.y / 100) * metadata.height));
        const width = Math.min(metadata.width - x, Math.round((region.width / 100) * metadata.width));
        const height = Math.min(metadata.height - y, Math.round((region.height / 100) * metadata.height));

        // Ensure minimum dimensions for small sensitive areas
        const minWidth = Math.max(width, 20);
        const minHeight = Math.max(height, 20);
        
        // Make the region circular by using the smaller dimension as diameter
        const diameter = Math.min(minWidth, minHeight);
        const radius = Math.floor(diameter / 2);
        
        // Center the circular region
        const centerX = x + Math.floor(minWidth / 2);
        const centerY = y + Math.floor(minHeight / 2);
        const circleX = Math.max(0, centerX - radius);
        const circleY = Math.max(0, centerY - radius);

        // Create a circular mask for GaussianBlur effect
        const maskSize = diameter;
        const mask = Buffer.alloc(maskSize * maskSize);
        
        // Fill the mask to create a circle
        for (let py = 0; py < maskSize; py++) {
          for (let px = 0; px < maskSize; px++) {
            const distanceFromCenter = Math.sqrt(
              Math.pow(px - radius, 2) + Math.pow(py - radius, 2)
            );
            const index = py * maskSize + px;
            // Create circular mask with smooth edges (GaussianBlur effect)
            mask[index] = distanceFromCenter <= radius ? 255 : 0;
          }
        }

        // Extract the circular region and apply strong blur
        const regionBuffer = await image
          .extract({ left: circleX, top: circleY, width: diameter, height: diameter })
          .blur(30) // Very strong GaussianBlur for sensitive parts
          .toBuffer();

        // Create mask image for circular compositing
        const maskImage = sharp(mask, {
          raw: { width: maskSize, height: maskSize, channels: 1 }
        }).png();

        // Composite the blurred circular region back onto the image
        processedImage = processedImage.composite([{
          input: regionBuffer,
          left: circleX,
          top: circleY,
        }]);
      }

      await processedImage.jpeg({ quality: 90 }).toFile(outputPath);
    } catch (error) {
      console.error("Error blurring image regions:", error);
      throw new Error("Failed to blur image regions");
    }
  }

  async blurEntireImage(imagePath: string, outputPath: string): Promise<void> {
    try {
      await sharp(imagePath)
        .blur(15)
        .jpeg({ quality: 90 })
        .toFile(outputPath);
    } catch (error) {
      console.error("Error blurring entire image:", error);
      throw new Error("Failed to blur image");
    }
  }

  async processVideo(videoPath: string, jobId: string): Promise<ProcessingResult> {
    const startTime = Date.now();
    
    try {
      // Generate file paths
      const originalThumbnailPath = path.join(this.thumbnailsDir, `${jobId}_original.jpg`);
      const processedThumbnailPath = path.join(this.thumbnailsDir, `${jobId}_processed.jpg`);

      // Step 1: Extract thumbnail
      await this.extractThumbnail(videoPath, originalThumbnailPath);

      // Step 2: Analyze for NSFW content
      const nsfwResults = await detectNSFWRegions(originalThumbnailPath);

      // Step 3: Apply blurring if needed
      if (nsfwResults.isNSFW) {
        if (nsfwResults.regions && nsfwResults.regions.length > 0) {
          console.log(`Applying circular blur to ${nsfwResults.regions.length} sensitive regions`);
          // Blur specific regions with circular masks
          await this.blurRegions(originalThumbnailPath, processedThumbnailPath, nsfwResults.regions);
        } else {
          console.log("NSFW detected but no specific regions found - applying light blur to center area");
          // Apply light blur to center area as likely location of sensitive content
          const centerRegion = { x: 35, y: 35, width: 30, height: 30, confidence: 0.6 };
          await this.blurRegions(originalThumbnailPath, processedThumbnailPath, [centerRegion]);
        }
      } else {
        console.log("No NSFW content detected - copying original thumbnail");
        // Copy original as processed since no NSFW content detected
        fs.copyFileSync(originalThumbnailPath, processedThumbnailPath);
      }

      const processingTime = `${Date.now() - startTime}ms`;

      return {
        success: true,
        originalThumbnailPath,
        processedThumbnailPath,
        nsfwDetectionResults: nsfwResults,
        processingTime,
      };
    } catch (error) {
      console.error("Error processing video:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred",
        processingTime: `${Date.now() - startTime}ms`,
      };
    }
  }

  cleanup(filePaths: string[]): void {
    filePaths.forEach(filePath => {
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (error) {
        console.error(`Error cleaning up file ${filePath}:`, error);
      }
    });
  }
}

export const videoProcessor = new VideoProcessor();
