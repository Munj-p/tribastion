import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, AlertCircle, Loader2, File as FileIcon } from 'lucide-react'
import { FaFilePdf, FaFileWord, FaFileExcel, FaFileArchive, FaFileImage, FaFileCsv, FaFileAlt, FaFileCode } from 'react-icons/fa'

const statusConfig = {
  Queued: { color: 'text-[#666666]', bgColor: 'bg-neutral-100 dark:bg-neutral-800', icon: FileIcon },
  Scanning: { color: 'text-[#E91E63]', bgColor: 'bg-[#E91E63]/10', icon: Loader2 },
  Sanitized: { color: 'text-[#00C896]', bgColor: 'bg-[#00C896]/10', icon: CheckCircle },
  Error: { color: 'text-[#FF5A5F]', bgColor: 'bg-[#FF5A5F]/10', icon: AlertCircle }
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

const getFileIcon = (fileName) => {
  if (!fileName) return { icon: FileIcon, color: "text-[#999999]" };
  const ext = fileName.split('.').pop().toLowerCase();

  if (ext === 'pdf') return { icon: FaFilePdf, color: "text-red-500 dark:text-red-400" };
  if (['doc', 'docx', 'rtf'].includes(ext)) return { icon: FaFileWord, color: "text-blue-600 dark:text-blue-400" };
  if (['xls', 'xlsx'].includes(ext)) return { icon: FaFileExcel, color: "text-green-600 dark:text-green-400" };
  if (ext === 'csv') return { icon: FaFileCsv, color: "text-green-500 dark:text-green-400" };
  if (['zip', 'rar', 'tar', 'gz', '7z'].includes(ext)) return { icon: FaFileArchive, color: "text-orange-500 dark:text-orange-400" };
  if (['png', 'jpg', 'jpeg', 'svg', 'gif'].includes(ext)) return { icon: FaFileImage, color: "text-purple-500 dark:text-purple-400" };
  if (['txt', 'md'].includes(ext)) return { icon: FaFileAlt, color: "text-gray-500 dark:text-gray-400" };
  if (['js', 'jsx', 'ts', 'tsx', 'py', 'json', 'html', 'css'].includes(ext)) return { icon: FaFileCode, color: "text-yellow-500 dark:text-yellow-400" };

  return { icon: FileIcon, color: "text-[#999999]" };
}

export default function FileQueueList({ items }) {
  return (
    <div className="space-y-4 mt-12">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-mono font-bold text-[#333333] dark:text-white uppercase tracking-widest text-xs opacity-60">
          Operation Queue
        </h3>
        <span className="text-[10px] font-mono bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded text-[#666666]">
          {items.length} Active Jobs
        </span>
      </div>

      <AnimatePresence mode="popLayout">
        {items.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12 border border-dashed border-[#E5E5E5] dark:border-neutral-800 rounded-2xl"
          >
            <p className="text-[#999999] text-sm">No files in ingestion pipeline</p>
          </motion.div>
        ) : (
          <div className="grid gap-3">
            {items.map((file, idx) => {
              const config = statusConfig[file.status] || statusConfig.Queued
              const StatusIcon = config.icon
              const { icon: TypeIcon, color: iconColor } = getFileIcon(file.name)

              return (
                <motion.div
                  key={file.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  whileHover={{ scale: 1.01 }}
                  className="flex items-center gap-4 p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-[#E5E5E5] dark:border-neutral-800 shadow-sm hover:shadow-md transition-shadow group"
                >
                  <div className={`w-12 h-12 rounded-xl ${config.bgColor} flex items-center justify-center transition-colors`}>
                    <TypeIcon className={`w-6 h-6 ${iconColor}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="font-mono text-sm font-bold text-[#333333] dark:text-white truncate">
                        {file.name}
                      </p>
                      <span className={`text-[10px] font-bold uppercase tracking-tighter px-2 py-0.5 rounded-md ${config.bgColor} ${config.color}`}>
                        {file.status}
                      </span>
                    </div>

                    <p className="text-xs text-[#666666] dark:text-neutral-500 font-medium">
                      {formatBytes(file.size || 0)} • Secure Pipeline V1
                    </p>

                    {file.status === 'Scanning' && (
                      <div className="mt-3 relative h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${file.progress}%` }}
                          className="absolute inset-y-0 left-0 bg-[#E91E63] rounded-full"
                        />
                        <motion.div
                          animate={{ x: ["-100%", "200%"] }}
                          transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                          className="absolute inset-0 bg-white/30 dark:bg-white/10 w-1/2 skew-x-12"
                        />
                      </div>
                    )}
                  </div>

                  <div className={`${config.color} p-2`}>
                    {file.status === 'Scanning' ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <StatusIcon className="w-5 h-5" />
                    )}
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
