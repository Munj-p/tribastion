import { useParams, Link, useLocation } from 'react-router-dom'
import { ArrowLeft, Download } from 'lucide-react'
import FileComparisonViewer from '../components/FileComparisonViewer'

export default function ScanResults() {
  const { id } = useParams()
  const location = useLocation()
  const scanData = location.state?.scanData;

  const originalText = scanData?.original_text || "No original text available. Did you arrive here without uploading a file?";
  const sanitizedText = scanData?.sanitized_text || "No sanitized text available";
  const downloadUrl = scanData?.sanitized_filename ? `https://localhost:8000/download/${scanData.sanitized_filename}` : '#';

  const handleDownloadSanitized = () => {
    if (downloadUrl !== '#') {
      window.open(downloadUrl, '_blank');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            to="/admin/files"
            className="p-2 rounded-lg border border-[#E5E5E5] text-[#666666] hover:bg-[#E5E5E5] hover:text-[#333333]"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="font-mono text-2xl font-semibold text-[#333333]">
              Scan Results — File #{id}
            </h1>
            <p className="text-[#666666] text-sm mt-1">Original vs Sanitized comparison</p>
            {scanData?.filename && <p className="text-[#666666] text-xs mt-1">Original File: {scanData.filename}</p>}
          </div>
        </div>
        <div className="flex gap-2">
          {/* Mock download for original as we only saved the text right now */}
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E5E5E5] text-[#666666] hover:bg-[#E5E5E5] hover:text-[#333333] opacity-50 cursor-not-allowed">
            <Download className="w-4 h-4" />
            Download Original
          </button>
          <button
            onClick={handleDownloadSanitized}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#00C896] text-white hover:bg-[#00C896]/90 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download Sanitized
          </button>
        </div>
      </div>

      <FileComparisonViewer original={originalText} sanitized={sanitizedText} />
    </div>
  )
}

