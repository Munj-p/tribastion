import { Search, Download } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'

export default function StandardUserDashboard() {
  const { token } = useAuth()
  const [search, setSearch] = useState('')
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchFiles() {
      if (!token) return;
      try {
        const res = await fetch('https://localhost:8000/files', {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (res.ok) {
          const data = await res.json()
          setFiles(data)
        }
      } catch (err) {
        console.error("Failed to fetch files", err)
      } finally {
        setLoading(false)
      }
    }
    fetchFiles()
  }, [token])

  const filtered = files.filter(
    (f) =>
      f.original_name.toLowerCase().includes(search.toLowerCase()) ||
      f.file_type.toLowerCase().includes(search.toLowerCase())
  )

  const handleDownload = (fileId) => {
    window.open(`https://localhost:8000/files/${fileId}/download/sanitized?token=${token}`, '_blank');
  }

  if (loading) return <div>Loading dashboard...</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-semibold text-[#333333]">Sanitized Files</h1>
        <p className="text-[#666666] mt-1">View and download sanitized documents</p>
      </div>

      <div className="relative w-full sm:w-80">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666666]" />
        <input
          type="search"
          placeholder="Search files..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-lg text-[#333333] placeholder-[#666666] focus:border-[#E91E63]/50 focus:outline-none"
        />
      </div>

      <div className="bg-[#F9F9F9] rounded-xl border border-[#E5E5E5] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#E5E5E5]">
                <th className="text-left py-3 px-4 font-mono text-xs text-[#666666] uppercase">File Name</th>
                <th className="text-left py-3 px-4 font-mono text-xs text-[#666666] uppercase">File Type</th>
                <th className="text-left py-3 px-4 font-mono text-xs text-[#666666] uppercase">Processed Date</th>
                <th className="text-left py-3 px-4 font-mono text-xs text-[#666666] uppercase">Download</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((file) => (
                <tr key={file.id} className="border-b border-[#E5E5E5] hover:bg-[#E5E5E5]/30">
                  <td className="py-3 px-4 font-mono text-sm text-[#333333]">{file.sanitized_name || file.original_name}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-1 rounded text-xs bg-[#E5E5E5] text-[#666666]">
                      {file.file_type}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-sm text-[#666666]">{new Date(file.created_at).toLocaleString()}</td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => handleDownload(file.id)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#00C896] text-white text-sm hover:bg-[#00C896]/90"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-[#666666]">No files found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
