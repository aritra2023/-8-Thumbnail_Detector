import { useQuery } from "@tanstack/react-query";
import { CheckCircle, Download, Plus, Shield } from "lucide-react";

interface ProcessingResultsProps {
  jobId: string;
  onReset: () => void;
}

interface JobStatus {
  id: string;
  status: string;
  originalFilename: string;
  nsfwDetectionResults?: {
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
  };
  processingTime?: string;
}

export function ProcessingResults({ jobId, onReset }: ProcessingResultsProps) {
  const { data: jobStatus } = useQuery<JobStatus>({
    queryKey: ["/api/videos", jobId, "status"],
    refetchInterval: false,
  });

  const handleDownload = async () => {
    try {
      const response = await fetch(`/api/videos/${jobId}/thumbnail`);
      if (!response.ok) {
        throw new Error("Download failed");
      }
      
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${jobStatus?.originalFilename?.replace(/\.[^/.]+$/, "") || "thumbnail"}_safe_thumbnail.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);
    }
  };

  const nsfwResults = jobStatus?.nsfwDetectionResults;
  const regionsDetected = nsfwResults?.regions?.length || 0;
  const processingTimeMs = jobStatus?.processingTime ? 
    parseFloat(jobStatus.processingTime.replace("ms", "")) : 0;
  const processingTimeSeconds = processingTimeMs > 0 ? (processingTimeMs / 1000).toFixed(1) : "N/A";

  return (
    <div className="bg-material-surface rounded-lg shadow-sm border border-gray-200 p-6" data-testid="results-section">
      <div className="text-center mb-6">
        <div className="mx-auto w-16 h-16 bg-material-success bg-opacity-10 rounded-full flex items-center justify-center mb-4">
          <CheckCircle className="text-material-success text-2xl w-8 h-8" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Processing Complete!</h3>
        <p className="text-sm text-material-grey-light">Your thumbnail has been processed and is ready for download</p>
      </div>

      {/* Before/After Comparison */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Original Thumbnail */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-gray-900 text-center">Original Thumbnail</h4>
          <div className="aspect-video bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center overflow-hidden">
            <img
              src={`/api/videos/${jobId}/preview/original`}
              alt="Original thumbnail"
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
                target.nextElementSibling?.classList.remove("hidden");
              }}
            />
            <div className="text-center text-gray-400 hidden">
              <Shield className="w-8 h-8 mx-auto mb-2" />
              <p className="text-sm">Original thumbnail</p>
            </div>
          </div>
        </div>
        
        {/* Processed Thumbnail */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-gray-900 text-center">Safe Thumbnail</h4>
          <div className="aspect-video bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center relative overflow-hidden">
            <img
              src={`/api/videos/${jobId}/preview/processed`}
              alt="Processed thumbnail"
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
                target.nextElementSibling?.classList.remove("hidden");
              }}
            />
            <div className="text-center text-gray-400 hidden">
              <Shield className="w-8 h-8 mx-auto mb-2" />
              <p className="text-sm">NSFW regions blurred</p>
            </div>
            {/* Safe Badge */}
            <div className="absolute top-2 right-2 bg-material-success text-white px-2 py-1 rounded-full text-xs font-medium">
              <CheckCircle className="w-3 h-3 mr-1 inline" />
              Safe
            </div>
          </div>
        </div>
      </div>

      {/* Processing Summary */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6">
        <div className="grid sm:grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-material-blue" data-testid="regions-detected">
              {regionsDetected}
            </p>
            <p className="text-xs text-material-grey-light">NSFW Regions Detected</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-material-success" data-testid="safety-status">
              {nsfwResults?.isNSFW ? "100%" : "Safe"}
            </p>
            <p className="text-xs text-material-grey-light">
              {nsfwResults?.isNSFW ? "Content Made Safe" : "Already Safe"}
            </p>
          </div>
          <div>
            <p className="text-2xl font-bold text-material-grey" data-testid="processing-time">
              {processingTimeSeconds}s
            </p>
            <p className="text-xs text-material-grey-light">Processing Time</p>
          </div>
        </div>
      </div>

      {/* Detection Details */}
      {nsfwResults && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h5 className="text-sm font-medium text-blue-900 mb-2">Detection Results</h5>
          <p className="text-sm text-blue-800">{nsfwResults.description}</p>
          {nsfwResults.confidence && (
            <p className="text-xs text-blue-700 mt-1">
              Confidence: {Math.round(nsfwResults.confidence * 100)}%
            </p>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button 
          className="bg-material-blue hover:bg-material-blue-dark text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
          onClick={handleDownload}
          data-testid="button-download"
        >
          <Download className="w-4 h-4" />
          <span>Download Safe Thumbnail</span>
        </button>
        
        <button 
          className="bg-gray-100 hover:bg-gray-200 text-material-grey px-6 py-3 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
          onClick={onReset}
          data-testid="button-process-another"
        >
          <Plus className="w-4 h-4" />
          <span>Process Another Video</span>
        </button>
      </div>
    </div>
  );
}
