# Video Processing Application

## Overview

This is a full-stack video processing application that allows users to upload videos, extract thumbnails, and perform NSFW (Not Safe For Work) content detection using Google's Gemini AI. The application features a React frontend with shadcn/ui components and an Express.js backend with PostgreSQL database integration.

## User Preferences

Preferred communication style: Simple, everyday language.
NSFW Detection Preference: Selective blurring - only blur specific sensitive body parts (genitals, nipples) rather than entire thumbnails.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for client-side routing
- **File Upload**: React Dropzone for drag-and-drop video uploads with progress tracking

The frontend follows a component-based architecture with three main processing stages: upload, processing status, and results display. Components are organized with a clear separation between UI components and business logic.

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **File Processing**: Multer for multipart file uploads with video file filtering
- **Video Processing**: FFmpeg integration for thumbnail extraction from uploaded videos
- **API Design**: RESTful endpoints for video upload, status checking, and thumbnail download
- **Error Handling**: Centralized error middleware with structured error responses

The backend uses a service-oriented architecture with separate services for video processing and AI analysis.

### Database Schema
- **ORM**: Drizzle ORM with PostgreSQL
- **Tables**:
  - `users`: User management with username/password authentication
  - `video_processing_jobs`: Tracks video processing workflow with status, file paths, and results
- **Database Provider**: Neon Database (serverless PostgreSQL)

The schema supports job tracking with statuses (pending, processing, completed, failed) and stores NSFW detection results as JSON.

### Authentication & Security
- Session-based authentication preparation (storage interface defined)
- File upload security with size limits (100MB) and MIME type validation
- NSFW content detection for safety compliance

### AI Integration
- **Service**: Google Gemini AI (gemini-2.5-pro model)
- **Purpose**: Selective NSFW content detection - only identifies specific sensitive body parts
- **Target Detection**: Male/female genitals, nipples, exposed breasts, exposed buttocks
- **Output**: Precise bounding boxes for selective blurring, confidence scores, and descriptive analysis
- **Configuration**: Precision-focused approach - only blurs actual sensitive parts, not entire regions

### File Management
- Organized file storage with separate directories for uploads and thumbnails
- Thumbnail generation at 3-second mark from uploaded videos
- Processed thumbnail downloads with sanitized filenames

### Development Environment
- Hot module replacement with Vite
- TypeScript compilation with strict mode enabled
- Replit integration with development banner and error overlay
- Path aliases for clean imports (@/, @shared/, @assets/)

## External Dependencies

### Core Dependencies
- **@google/genai**: Google Gemini AI SDK for NSFW content detection
- **@neondatabase/serverless**: Serverless PostgreSQL database driver
- **drizzle-orm & drizzle-kit**: Modern TypeSQL ORM for database operations
- **express**: Web framework for the backend API
- **multer**: File upload middleware for handling multipart/form-data
- **sharp**: Image processing library for thumbnail manipulation

### Frontend Dependencies
- **@tanstack/react-query**: Server state management and caching
- **wouter**: Lightweight client-side routing
- **react-dropzone**: File upload with drag-and-drop interface
- **@radix-ui/***: Headless UI components for accessibility
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Utility for creating variant-based component APIs

### Development Dependencies
- **vite**: Fast build tool and development server
- **tsx**: TypeScript execution for development
- **esbuild**: Fast JavaScript bundler for production builds
- **@replit/vite-plugin-***: Replit-specific development tools

### System Dependencies
- **FFmpeg**: Required for video thumbnail extraction (system-level dependency)
- **PostgreSQL**: Database server (provided by Neon serverless)

The application is designed to be deployed on Replit with environment variables for database connection and Gemini API key configuration.