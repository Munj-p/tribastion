import { Loader2, Shield } from 'lucide-react'

export default function ProcessingAnimation({ message = 'Scanning file for sensitive data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="relative">
        <div className="w-24 h-24 rounded-full border-2 border-[#E91E63]/30 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-[#E91E63] border-t-transparent animate-spin" />
          <Shield className="w-10 h-10 text-[#E91E63] relative z-10" />
        </div>
      </div>
      <p className="mt-6 font-mono text-[#333333] text-lg">{message}</p>
      <div className="mt-4 w-64 h-1 bg-[#E5E5E5] rounded-full overflow-hidden">
        <div className="h-full w-2/3 bg-gradient-to-r from-[#E91E63] to-[#000000] rounded-full animate-pulse" />
      </div>
    </div>
  )
}
