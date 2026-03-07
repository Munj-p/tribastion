import { useState } from 'react'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'

export default function AuditLogTable({ data }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const perPage = 5

  const filtered = data.filter(
    (row) =>
      row.user?.toLowerCase().includes(search.toLowerCase()) ||
      row.event?.toLowerCase().includes(search.toLowerCase()) ||
      row.resource?.toLowerCase().includes(search.toLowerCase())
  )
  const totalPages = Math.ceil(filtered.length / perPage)
  const rows = filtered.slice((page - 1) * perPage, page * perPage)

  return (
    <div className="bg-[#F9F9F9] rounded-xl border border-[#E5E5E5] overflow-hidden">
      <div className="p-4 border-b border-[#E5E5E5] flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666666]" />
          <input
            type="search"
            placeholder="Search logs..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="w-full pl-10 pr-4 py-2 bg-[#FFFFFF] border border-[#E5E5E5] rounded-lg text-[#333333] placeholder-[#666666] focus:border-[#E91E63]/50 focus:outline-none"
          />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#E5E5E5]">
              <th className="text-left py-3 px-4 font-mono text-xs text-[#666666] uppercase">Timestamp</th>
              <th className="text-left py-3 px-4 font-mono text-xs text-[#666666] uppercase">User</th>
              <th className="text-left py-3 px-4 font-mono text-xs text-[#666666] uppercase">Event</th>
              <th className="text-left py-3 px-4 font-mono text-xs text-[#666666] uppercase">Resource</th>
              <th className="text-left py-3 px-4 font-mono text-xs text-[#666666] uppercase">IP Address</th>
              <th className="text-left py-3 px-4 font-mono text-xs text-[#666666] uppercase">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-[#E5E5E5] hover:bg-[#E5E5E5]/30">
                <td className="py-3 px-4 font-mono text-sm text-[#666666]">{row.timestamp}</td>
                <td className="py-3 px-4 text-sm text-[#333333]">{row.user}</td>
                <td className="py-3 px-4 text-sm text-[#333333]">{row.event}</td>
                <td className="py-3 px-4 font-mono text-sm text-[#000000]">{row.resource}</td>
                <td className="py-3 px-4 font-mono text-sm text-[#666666]">{row.ip}</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-1 rounded text-xs font-medium bg-[#00C896]/20 text-[#00C896]">
                    {row.result}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="p-4 border-t border-[#E5E5E5] flex items-center justify-between">
          <p className="text-sm text-[#666666]">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 rounded-lg border border-[#E5E5E5] text-[#666666] hover:bg-[#E5E5E5] disabled:opacity-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 rounded-lg border border-[#E5E5E5] text-[#666666] hover:bg-[#E5E5E5] disabled:opacity-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
