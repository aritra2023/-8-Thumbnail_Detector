import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bot, Check, Loader2, Clock } from "lucide-react";

interface ProcessingStatusProps {
  jobId: string;
  onComplete: () => void;
  onError: (error: string) => void;
}

interface JobStatus {
  id: string;
  status: "pending" | "processing" | "completed" | "failed";
  originalFilename: string;
  nsfwDetectionResults?: any;
  processingTime?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export function ProcessingStatus({ jobId, onComplete, onError }: ProcessingStatusProps) {
  const [startTime] = useState(Date.now());
  const [estimatedTimeRemaining, setEstimatedTimeRemaining] = useState(30);

  const { data: jobStatus, error } = useQuery<JobStatus>({
    queryKey: ["/api/videos", jobId, "status"],
    refetchInterval: (query) => {
      // Stop polling when job is completed or failed
      const status = query.state.data?.status;
      return status === "completed" || status === "failed" ? false : 2000;
    },
    retry: false,
  });

  useEffect(() => {
    if (jobStatus) {
      if (jobStatus.status === "completed") {
        onComplete();
      } else if (jobStatus.status === "failed") {
        onError(jobStatus.errorMessage || "Processing failed");
      }
    }
  }, [jobStatus, onComplete, onError]);

  useEffect(() => {
    if (error) {
      onError("Failed to get processing status");
    }
  }, [error, onError]);

  // Update estimated time remaining
  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000;
      const remaining = Math.max(0, 30 - elapsed);
      setEstimatedTimeRemaining(Math.ceil(remaining));
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime]);

  const getStepStatus = (step: "extract" | "detect" | "blur") => {
    if (!jobStatus) return "waiting";
    
    switch (jobStatus.status) {
      case "pending":
        return "waiting";
      case "processing":
        // Simulate step progression
        return step === "extract" ? "complete" : 
               step === "detect" ? "active" : "waiting";
      case "completed":
        return "complete";
      case "failed":
        return "error";
      default:
        return "waiting";
    }
  };

  const getStepIcon = (status: string) => {
    switch (status) {
      case "complete":
        return <Check className="text-white text-xs w-3 h-3" />;
      case "active":
        return <Loader2 className="text-white text-xs w-3 h-3 animate-spin" />;
      case "error":
        return <span className="text-white text-xs font-bold">!</span>;
      default:
        return <span className="text-white text-xs font-bold">•</span>;
    }
  };

  const getStepClasses = (status: string) => {
    switch (status) {
      case "complete":
        return "w-6 h-6 bg-material-success rounded-full flex items-center justify-center";
      case "active":
        return "w-6 h-6 bg-material-blue rounded-full flex items-center justify-center";
      case "error":
        return "w-6 h-6 bg-material-error rounded-full flex items-center justify-center";
      default:
        return "w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center";
    }
  };

  const getStepContainerClasses = (status: string) => {
    switch (status) {
      case "active":
        return "flex items-center justify-between p-3 bg-material-blue bg-opacity-5 rounded-lg border border-material-blue border-opacity-20";
      case "complete":
        return "flex items-center justify-between p-3 bg-gray-50 rounded-lg";
      default:
        return "flex items-center justify-between p-3 bg-gray-50 rounded-lg opacity-50";
    }
  };

  const getStepStatusText = (status: string) => {
    switch (status) {
      case "complete":
        return <span className="text-xs text-material-success font-medium">Complete</span>;
      case "active":
        return <span className="text-xs text-material-blue font-medium">In Progress</span>;
      case "error":
        return <span className="text-xs text-material-error font-medium">Error</span>;
      default:
        return <span className="text-xs text-gray-400 font-medium">Waiting</span>;
    }
  };

  return (
    <div className="bg-material-surface rounded-lg shadow-sm border border-gray-200 p-6" data-testid="processing-section">
      <div className="text-center">
        <div className="mx-auto w-16 h-16 bg-material-warning bg-opacity-10 rounded-full flex items-center justify-center mb-4">
          <Bot className="text-material-warning text-2xl w-8 h-8" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">AI Processing Your Video</h3>
        <p className="text-sm text-material-grey-light mb-6">
          Our AI is analyzing your video for NSFW content...
        </p>
        
        {/* Processing Steps */}
        <div className="space-y-4 mb-6">
          <div className={getStepContainerClasses(getStepStatus("extract"))}>
            <div className="flex items-center space-x-3">
              <div className={getStepClasses(getStepStatus("extract"))}>
                {getStepIcon(getStepStatus("extract"))}
              </div>
              <span className="text-sm font-medium text-gray-900">Extracting thumbnail</span>
            </div>
            {getStepStatusText(getStepStatus("extract"))}
          </div>
          
          <div className={getStepContainerClasses(getStepStatus("detect"))}>
            <div className="flex items-center space-x-3">
              <div className={getStepClasses(getStepStatus("detect"))}>
                {getStepIcon(getStepStatus("detect"))}
              </div>
              <span className="text-sm font-medium text-gray-900">Detecting NSFW content</span>
            </div>
            {getStepStatusText(getStepStatus("detect"))}
          </div>
          
          <div className={getStepContainerClasses(getStepStatus("blur"))}>
            <div className="flex items-center space-x-3">
              <div className={getStepClasses(getStepStatus("blur"))}>
                {getStepIcon(getStepStatus("blur"))}
              </div>
              <span className="text-sm font-medium text-gray-900">Applying blur effects</span>
            </div>
            {getStepStatusText(getStepStatus("blur"))}
          </div>
        </div>
        
        {/* Processing Time Estimate */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center space-x-2 text-sm text-blue-800">
            <Clock className="w-4 h-4" />
            <span data-testid="time-remaining">
              {estimatedTimeRemaining > 0 
                ? `Estimated time remaining: ${estimatedTimeRemaining} seconds`
                : "Almost done..."
              }
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
