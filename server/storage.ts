import { type User, type InsertUser, type VideoProcessingJob, type InsertVideoProcessingJob } from "@shared/schema";
import { randomUUID } from "crypto";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Video processing job methods
  createVideoProcessingJob(job: InsertVideoProcessingJob): Promise<VideoProcessingJob>;
  getVideoProcessingJob(id: string): Promise<VideoProcessingJob | undefined>;
  updateVideoProcessingJob(id: string, updates: Partial<VideoProcessingJob>): Promise<VideoProcessingJob | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private videoJobs: Map<string, VideoProcessingJob>;

  constructor() {
    this.users = new Map();
    this.videoJobs = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createVideoProcessingJob(insertJob: InsertVideoProcessingJob): Promise<VideoProcessingJob> {
    const id = randomUUID();
    const now = new Date();
    const job: VideoProcessingJob = {
      id,
      ...insertJob,
      status: "pending",
      originalThumbnailPath: null,
      processedThumbnailPath: null,
      nsfwDetectionResults: null,
      processingTime: null,
      errorMessage: null,
      createdAt: now,
      updatedAt: now,
    };
    this.videoJobs.set(id, job);
    return job;
  }

  async getVideoProcessingJob(id: string): Promise<VideoProcessingJob | undefined> {
    return this.videoJobs.get(id);
  }

  async updateVideoProcessingJob(id: string, updates: Partial<VideoProcessingJob>): Promise<VideoProcessingJob | undefined> {
    const job = this.videoJobs.get(id);
    if (!job) return undefined;

    const updatedJob: VideoProcessingJob = {
      ...job,
      ...updates,
      updatedAt: new Date(),
    };
    this.videoJobs.set(id, updatedJob);
    return updatedJob;
  }
}

export const storage = new MemStorage();
