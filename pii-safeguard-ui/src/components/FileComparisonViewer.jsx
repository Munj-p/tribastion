const PII_COLORS = {
  PERSON: 'bg-[#E91E63]/30 text-[#E91E63]',
  EMAIL_ADDRESS: 'bg-[#000000]/30 text-[#000000]',
  PHONE_NUMBER: 'bg-[#00C896]/30 text-[#00C896]',
  AADHAAR: 'bg-[#FFB347]/30 text-[#FFB347]',
  PAN: 'bg-[#FF5A5F]/30 text-[#FF5A5F]',
  IP_ADDRESS: 'bg-[#9B59B6]/30 text-[#9B59B6]'
}

export default function FileComparisonViewer({ original, sanitized }) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <div className="bg-[#F9F9F9] rounded-xl border border-[#E5E5E5] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E5E5] bg-[#E5E5E5]/50">
          <span className="font-mono text-sm font-medium text-[#333333]">Original</span>
        </div>
        <pre className="p-4 font-mono text-sm text-[#666666] overflow-x-auto max-h-[400px] overflow-y-auto whitespace-pre-wrap">
          {original}
        </pre>
      </div>
      <div className="bg-[#F9F9F9] rounded-xl border border-[#00C896]/40 overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E5E5] bg-[#00C896]/10">
          <span className="font-mono text-sm font-medium text-[#00C896]">Sanitized</span>
        </div>
        <pre className="p-4 font-mono text-sm text-[#666666] overflow-x-auto max-h-[400px] overflow-y-auto whitespace-pre-wrap">
          {sanitized.split(/<(\w+)>/g).map((part, i) => {
            if (i % 2 === 1) {
              const tag = part
              const colorClass = PII_COLORS[tag] || 'bg-[#E91E63]/30 text-[#E91E63]'
              return (
                <span key={i} className={`px-1 rounded ${colorClass}`}>
                  &lt;{tag}&gt;
                </span>
              )
            }
            return part
          })}
        </pre>
      </div>
    </div>
  )
}
