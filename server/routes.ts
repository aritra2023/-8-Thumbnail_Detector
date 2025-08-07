import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import { storage } from "./storage";
import { videoProcessor } from "./services/videoProcessor";
import { videoUploadSchema, insertVideoProcessingJobSchema } from "@shared/schema";
import { z } from "zod";

// Configure multer for video uploads
const upload = multer({
  dest: path.join(process.cwd(), "uploads"),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
  fileFilter: (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    if (file.mimetype.startsWith("video/")) {
      cb(null, true);
    } else {
      cb(new Error("Only video files are allowed"));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Upload video and start processing
  app.post("/api/videos/upload", upload.single("video"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No video file provided" });
      }

      // Validate file
      const validation = videoUploadSchema.safeParse({
        filename: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
      });

      if (!validation.success) {
        return res.status(400).json({ 
          message: "Invalid video file", 
          errors: validation.error.issues 
        });
      }

      // Create processing job
      const job = await storage.createVideoProcessingJob({
        originalFilename: req.file.originalname,
      });

      // Start processing asynchronously
      processVideoAsync(job.id, req.file.path, req.file.originalname);

      res.json({
        jobId: job.id,
        message: "Video uploaded successfully, processing started",
        filename: req.file.originalname,
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Upload failed" 
      });
    }
  });

  // Get processing status
  app.get("/api/videos/:jobId/status", async (req, res) => {
    try {
      const job = await storage.getVideoProcessingJob(req.params.jobId);
      
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      res.json({
        id: job.id,
        status: job.status,
        originalFilename: job.originalFilename,
        nsfwDetectionResults: job.nsfwDetectionResults,
        processingTime: job.processingTime,
        errorMessage: job.errorMessage,
        createdAt: job.createdAt,
        updatedAt: job.updatedAt,
      });
    } catch (error) {
      console.error("Status check error:", error);
      res.status(500).json({ 
        message: "Failed to get job status" 
      });
    }
  });

  // Download processed thumbnail
  app.get("/api/videos/:jobId/thumbnail", async (req, res) => {
    try {
      const job = await storage.getVideoProcessingJob(req.params.jobId);
      
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      if (job.status !== "completed") {
        return res.status(400).json({ message: "Processing not completed" });
      }

      if (!job.processedThumbnailPath) {
        return res.status(404).json({ message: "Processed thumbnail not found" });
      }

      const filename = `${job.originalFilename.replace(/\.[^/.]+$/, "")}_safe_thumbnail.jpg`;
      
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Content-Type", "image/jpeg");
      res.sendFile(path.resolve(job.processedThumbnailPath));
    } catch (error) {
      console.error("Download error:", error);
      res.status(500).json({ 
        message: "Failed to download thumbnail" 
      });
    }
  });

  // Get thumbnail preview (for display)
  app.get("/api/videos/:jobId/preview/:type", async (req, res) => {
    try {
      const { jobId, type } = req.params;
      
      if (!["original", "processed"].includes(type)) {
        return res.status(400).json({ message: "Invalid thumbnail type" });
      }

      const job = await storage.getVideoProcessingJob(jobId);
      
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      const thumbnailPath = type === "original" ? job.originalThumbnailPath : job.processedThumbnailPath;
      
      if (!thumbnailPath) {
        return res.status(404).json({ message: "Thumbnail not found" });
      }

      res.setHeader("Content-Type", "image/jpeg");
      res.sendFile(path.resolve(thumbnailPath));
    } catch (error) {
      console.error("Preview error:", error);
      res.status(500).json({ 
        message: "Failed to get thumbnail preview" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Process video asynchronously
async function processVideoAsync(jobId: string, videoPath: string, originalFilename: string) {
  try {
    // Update status to processing
    await storage.updateVideoProcessingJob(jobId, { status: "processing" });

    // Process the video
    const result = await videoProcessor.processVideo(videoPath, jobId);

    if (result.success) {
      // Update job with success
      await storage.updateVideoProcessingJob(jobId, {
        status: "completed",
        originalThumbnailPath: result.originalThumbnailPath,
        processedThumbnailPath: result.processedThumbnailPath,
        nsfwDetectionResults: result.nsfwDetectionResults,
        processingTime: result.processingTime,
      });
    } else {
      // Update job with failure
      await storage.updateVideoProcessingJob(jobId, {
        status: "failed",
        errorMessage: result.error,
        processingTime: result.processingTime,
      });
    }

    // Clean up original video file
    videoProcessor.cleanup([videoPath]);
  } catch (error) {
    console.error("Processing error:", error);
    
    // Update job with failure
    await storage.updateVideoProcessingJob(jobId, {
      status: "failed",
      errorMessage: error instanceof Error ? error.message : "Unknown processing error",
    });

    // Clean up original video file
    videoProcessor.cleanup([videoPath]);
  }
}
