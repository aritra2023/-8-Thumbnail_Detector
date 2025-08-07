import { useState } from "react";
import { VideoUpload } from "@/components/video-upload";
import { ProcessingStatus } from "@/components/processing-status";
import { ProcessingResults } from "@/components/processing-results";
import { Shield, CheckCircle } from "lucide-react";

export default function Home() {
  const [currentStep, setCurrentStep] = useState<"upload" | "processing" | "results" | "error">("upload");
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUploadSuccess = (newJobId: string) => {
    setJobId(newJobId);
    setCurrentStep("processing");
    setError(null);
  };

  const handleProcessingComplete = () => {
    setCurrentStep("results");
  };

  const handleError = (errorMessage: string) => {
    setError(errorMessage);
    setCurrentStep("error");
  };

  const handleReset = () => {
    setCurrentStep("upload");
    setJobId(null);
    setError(null);
  };

  const getStepStatus = (step: string) => {
    switch (step) {
      case "upload":
        return currentStep === "upload" ? "active" : 
               ["processing", "results"].includes(currentStep) ? "completed" : "inactive";
      case "process":
        return currentStep === "processing" ? "active" :
               currentStep === "results" ? "completed" : "inactive";
      case "download":
        return currentStep === "results" ? "active" : "inactive";
      default:
        return "inactive";
    }
  };

  const getStepClasses = (status: string) => {
    switch (status) {
      case "active":
        return "w-8 h-8 bg-material-blue rounded-full flex items-center justify-center text-white text-sm font-medium";
      case "completed":
        return "w-8 h-8 bg-material-success rounded-full flex items-center justify-center text-white text-sm font-medium";
      case "inactive":
      default:
        return "w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-gray-400 text-sm font-medium";
    }
  };

  const getConnectorClasses = (fromStep: string, toStep: string) => {
    const fromStatus = getStepStatus(fromStep);
    const toStatus = getStepStatus(toStep);
    
    if (fromStatus === "completed") {
      return "w-8 h-0.5 bg-material-success";
    } else if (fromStatus === "active" && toStatus !== "inactive") {
      return "w-8 h-0.5 bg-material-blue";
    }
    return "w-8 h-0.5 bg-gray-200";
  };

  return (
    <div className="min-h-screen bg-material-background">
      {/* Header */}
      <header className="bg-material-surface shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-material-blue rounded-lg p-2">
                <Shield className="text-white text-xl w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-medium text-gray-900">SafeThumbnail</h1>
                <p className="text-sm text-material-grey-light">NSFW Content Detection & Blurring</p>
              </div>
            </div>
            <div className="hidden sm:block">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-material-success bg-opacity-10 text-material-success">
                <CheckCircle className="w-3 h-3 mr-1" />
                AI Powered
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 sm:px-6">
        <div className="space-y-8">
          
          {/* Step Indicator */}
          <div className="bg-material-surface rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-medium text-gray-900">Processing Workflow</h2>
            </div>
            <div className="flex items-center justify-between">
              {/* Step 1: Upload */}
              <div className="flex items-center space-x-3">
                <div className={getStepClasses(getStepStatus("upload"))} data-testid="step-upload">
                  {getStepStatus("upload") === "completed" ? <CheckCircle className="w-4 h-4" /> : "1"}
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-medium text-gray-900">Upload Video</p>
                  <p className="text-xs text-material-grey-light">Select your video file</p>
                </div>
              </div>
              <div className={getConnectorClasses("upload", "process")} />
              
              {/* Step 2: Process */}
              <div className="flex items-center space-x-3">
                <div className={getStepClasses(getStepStatus("process"))} data-testid="step-process">
                  {getStepStatus("process") === "completed" ? <CheckCircle className="w-4 h-4" /> : "2"}
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-medium text-gray-400">AI Processing</p>
                  <p className="text-xs text-material-grey-light">Detect & blur NSFW content</p>
                </div>
              </div>
              <div className={getConnectorClasses("process", "download")} />
              
              {/* Step 3: Download */}
              <div className="flex items-center space-x-3">
                <div className={getStepClasses(getStepStatus("download"))} data-testid="step-download">
                  {getStepStatus("download") === "completed" ? <CheckCircle className="w-4 h-4" /> : "3"}
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-medium text-gray-400">Download</p>
                  <p className="text-xs text-material-grey-light">Get safe thumbnail</p>
                </div>
              </div>
            </div>
          </div>

          {/* Upload Section */}
          {currentStep === "upload" && (
            <VideoUpload 
              onUploadSuccess={handleUploadSuccess}
              onError={handleError}
            />
          )}

          {/* Processing Section */}
          {currentStep === "processing" && jobId && (
            <ProcessingStatus 
              jobId={jobId}
              onComplete={handleProcessingComplete}
              onError={handleError}
            />
          )}

          {/* Results Section */}
          {currentStep === "results" && jobId && (
            <ProcessingResults 
              jobId={jobId}
              onReset={handleReset}
            />
          )}

          {/* Error Section */}
          {currentStep === "error" && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6" data-testid="error-section">
              <div className="text-center">
                <div className="mx-auto w-16 h-16 bg-material-error bg-opacity-10 rounded-full flex items-center justify-center mb-4">
                  <Shield className="text-material-error text-2xl w-8 h-8" />
                </div>
                <h3 className="text-lg font-medium text-red-900 mb-2">Processing Failed</h3>
                <p className="text-sm text-red-700 mb-4">{error}</p>
                
                <div className="bg-red-100 border border-red-200 rounded-lg p-4 mb-4 text-left">
                  <h4 className="text-sm font-medium text-red-900 mb-2">Common solutions:</h4>
                  <ul className="text-sm text-red-800 space-y-1">
                    <li>• Ensure file is in MP4, AVI, or MOV format</li>
                    <li>• Check that file size is under 100MB</li>
                    <li>• Verify video is not corrupted</li>
                    <li>• Try refreshing the page and uploading again</li>
                  </ul>
                </div>
                
                <button 
                  className="bg-material-blue hover:bg-material-blue-dark text-white px-6 py-3 rounded-lg font-medium transition-colors"
                  onClick={handleReset}
                  data-testid="button-retry"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}

          {/* Help & Information */}
          <div className="bg-material-surface rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-start space-x-4">
              <div className="bg-blue-50 rounded-lg p-3 flex-shrink-0">
                <Shield className="text-material-blue text-xl w-6 h-6" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-medium text-gray-900 mb-2">How It Works</h4>
                <div className="text-sm text-material-grey-light space-y-2">
                  <p>1. <strong>Upload:</strong> Select a video file (MP4, AVI, MOV) up to 100MB</p>
                  <p>2. <strong>AI Analysis:</strong> Our AI extracts a thumbnail and detects NSFW content</p>
                  <p>3. <strong>Auto-Blur:</strong> Detected inappropriate regions are automatically blurred</p>
                  <p>4. <strong>Download:</strong> Get your safe, family-friendly thumbnail</p>
                </div>
                
                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-center space-x-2 text-sm text-yellow-800">
                    <Shield className="w-4 h-4" />
                    <span><strong>Privacy:</strong> Videos are processed securely and not stored on our servers</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-material-surface border-t border-gray-200 mt-16">
        <div className="max-w-4xl mx-auto px-4 py-6 sm:px-6">
          <div className="flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0">
            <div className="flex items-center space-x-4 text-sm text-material-grey-light">
              <span>&copy; 2024 SafeThumbnail</span>
              <span>•</span>
              <a href="#" className="hover:text-material-blue transition-colors">Privacy Policy</a>
              <span>•</span>
              <a href="#" className="hover:text-material-blue transition-colors">Terms of Service</a>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-material-grey-light">Powered by</span>
              <div className="flex items-center space-x-1 text-sm font-medium text-gray-900">
                <span>🤖</span>
                <span>Gemini AI</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
