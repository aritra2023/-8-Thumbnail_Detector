import { useState, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, Video, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface VideoUploadProps {
  onUploadSuccess: (jobId: string) => void;
  onError: (error: string) => void;
}

export function VideoUpload({ onUploadSuccess, onError }: VideoUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();

  const uploadVideo = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append("video", file);

      const xhr = new XMLHttpRequest();
      
      // Track upload progress
      xhr.upload.addEventListener("progress", (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(progress);
        }
      });

      // Handle response
      xhr.addEventListener("load", () => {
        if (xhr.status === 200) {
          const response = JSON.parse(xhr.responseText);
          toast({
            title: "Upload successful",
            description: "Your video is now being processed",
          });
          onUploadSuccess(response.jobId);
        } else {
          const errorResponse = JSON.parse(xhr.responseText);
          onError(errorResponse.message || "Upload failed");
        }
        setIsUploading(false);
      });

      xhr.addEventListener("error", () => {
        onError("Network error during upload");
        setIsUploading(false);
      });

      xhr.open("POST", "/api/videos/upload");
      xhr.send(formData);
      
    } catch (error) {
      console.error("Upload error:", error);
      onError("Failed to upload video");
      setIsUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    accept: {
      "video/*": [".mp4", ".avi", ".mov", ".mkv", ".webm"]
    },
    multiple: false,
    maxSize: 100 * 1024 * 1024, // 100MB
    onDrop: (acceptedFiles, rejectedFiles) => {
      if (rejectedFiles.length > 0) {
        const rejection = rejectedFiles[0];
        if (rejection.errors.some(e => e.code === "file-too-large")) {
          onError("File size must be under 100MB");
        } else if (rejection.errors.some(e => e.code === "file-invalid-type")) {
          onError("Please select a valid video file (MP4, AVI, MOV, etc.)");
        } else {
          onError("Invalid file selected");
        }
        return;
      }

      if (acceptedFiles.length > 0) {
        uploadVideo(acceptedFiles[0]);
      }
    }
  });

  const getDropzoneClasses = () => {
    let classes = "border-2 border-dashed rounded-lg p-8 transition-colors cursor-pointer ";
    
    if (isDragReject) {
      classes += "border-red-300 bg-red-50";
    } else if (isDragActive) {
      classes += "border-material-blue bg-blue-50";
    } else {
      classes += "border-gray-300 hover:border-material-blue";
    }
    
    return classes;
  };

  return (
    <div className="bg-material-surface rounded-lg shadow-sm border border-gray-200 p-6" data-testid="upload-section">
      <div className="text-center">
        <div className="mx-auto w-16 h-16 bg-material-blue bg-opacity-10 rounded-full flex items-center justify-center mb-4">
          <Video className="text-material-blue text-2xl w-8 h-8" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Upload Your Video</h3>
        <p className="text-sm text-material-grey-light mb-6">Drag and drop your video file or click to browse</p>
        
        {/* Drag and Drop Zone */}
        <div 
          {...getRootProps()}
          className={getDropzoneClasses()}
          data-testid="drop-zone"
        >
          <input {...getInputProps()} data-testid="file-input" />
          
          <div className="flex flex-col items-center space-y-4">
            <div className="bg-gray-50 rounded-full p-4">
              {isDragReject ? (
                <AlertCircle className="text-red-400 text-3xl w-8 h-8" />
              ) : (
                <Upload className="text-gray-400 text-3xl w-8 h-8" />
              )}
            </div>
            <div className="text-center">
              {isDragReject ? (
                <>
                  <p className="text-base font-medium text-red-900">Invalid file type</p>
                  <p className="text-sm text-red-700">Please select a valid video file</p>
                </>
              ) : isDragActive ? (
                <>
                  <p className="text-base font-medium text-material-blue">Drop your video here</p>
                  <p className="text-sm text-material-blue">Release to upload</p>
                </>
              ) : (
                <>
                  <p className="text-base font-medium text-gray-900">Drop your video here</p>
                  <p className="text-sm text-material-grey-light">
                    or <span className="text-material-blue font-medium">browse files</span>
                  </p>
                </>
              )}
            </div>
            <div className="text-xs text-material-grey-light">
              Supports MP4, AVI, MOV • Max size: 100MB
            </div>
          </div>
        </div>

        {/* Upload Progress */}
        {isUploading && (
          <div className="mt-6" data-testid="upload-progress">
            <div className="bg-gray-100 rounded-full h-2 mb-2">
              <div 
                className="bg-material-blue h-2 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
                data-testid="progress-bar"
              />
            </div>
            <p className="text-sm text-material-grey-light" data-testid="progress-text">
              Uploading... {uploadProgress}%
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
