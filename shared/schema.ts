import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const videoProcessingJobs = pgTable("video_processing_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  originalFilename: text("original_filename").notNull(),
  status: text("status").notNull().default("pending"), // pending, processing, completed, failed
  originalThumbnailPath: text("original_thumbnail_path"),
  processedThumbnailPath: text("processed_thumbnail_path"),
  nsfwDetectionResults: json("nsfw_detection_results"),
  processingTime: text("processing_time"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertVideoProcessingJobSchema = createInsertSchema(videoProcessingJobs).pick({
  originalFilename: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type VideoProcessingJob = typeof videoProcessingJobs.$inferSelect;
export type InsertVideoProcessingJob = z.infer<typeof insertVideoProcessingJobSchema>;

export const videoUploadSchema = z.object({
  filename: z.string().min(1, "Filename is required"),
  size: z.number().max(100 * 1024 * 1024, "File size must be under 100MB"),
  mimetype: z.string().refine(
    (type) => type.startsWith("video/"),
    "File must be a video"
  ),
});

export type VideoUpload = z.infer<typeof videoUploadSchema>;
