import { useCallback, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FaCloudUploadAlt } from 'react-icons/fa'

const ACCEPTED = '.csv,.json,.sql,.pdf,.docx,.txt,.xlsx,.png,.jpg,.jpeg'
const FORMATS = 'CSV • JSON • SQL • PDF • DOCX • TXT • XLSX • PNG • JPG'

export default function FileUploadZone({ onFilesSelected }) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault()
      setIsDragging(false)
      const files = Array.from(e.dataTransfer.files)
      if (files.length) onFilesSelected(files)
    },
    [onFilesSelected]
  )

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => setIsDragging(false)

  const handleChange = (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length) onFilesSelected(files)
    e.target.value = ''
  }

  return (
    <motion.div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      whileHover={{ scale: 1.005 }}
      whileTap={{ scale: 0.995 }}
      className={`relative rounded-2xl border-2 border-dashed p-16 transition-all duration-500 overflow-hidden ${isDragging
          ? 'border-[#E91E63] bg-[#E91E63]/5 ring-4 ring-[#E91E63]/10'
          : 'border-[#E5E5E5] dark:border-neutral-800 bg-[#FFFFFF] dark:bg-neutral-900/50 hover:border-[#E91E63]/40'
        }`}
    >
      {/* Background Decorative Gradient */}
      <div className="absolute inset-0 bg-gradient-to-tr from-[#E91E63]/5 via-transparent to-transparent pointer-events-none" />

      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#E91E63]/10 dark:bg-[#E91E63]/20 flex items-center justify-center z-10 backdrop-blur-[2px]"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="px-6 py-3 bg-[#E91E63] text-white rounded-full font-mono text-sm shadow-xl"
            >
              Release to Analyze
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <label className="relative flex flex-col items-center justify-center gap-6 cursor-pointer z-0">
        <motion.div
          animate={isDragging ? { y: -10 } : { y: 0 }}
          className="w-20 h-20 rounded-2xl bg-[#E91E63]/10 dark:bg-[#E91E63]/20 flex items-center justify-center text-[#E91E63] shadow-inner"
        >
          <FaCloudUploadAlt className="w-10 h-10" />
        </motion.div>

        <div className="text-center">
          <p className="font-mono font-bold text-[#333333] dark:text-white text-xl tracking-tight">
            Drop Secure Documents
          </p>
          <p className="text-[#666666] dark:text-neutral-400 mt-2 text-sm max-w-xs mx-auto">
            Your data is processed locally using enterprise-grade PII detection filters.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mt-2">
          {FORMATS.split(' • ').map(f => (
            <span key={f} className="px-2 py-1 bg-neutral-100 dark:bg-neutral-800 text-[10px] font-bold text-neutral-500 dark:text-neutral-500 rounded border border-neutral-200 dark:border-neutral-700 uppercase tracking-tighter">
              {f}
            </span>
          ))}
        </div>

        <div className="mt-4 px-6 py-2 bg-[#111111] dark:bg-white text-white dark:text-[#111111] rounded-full text-xs font-mono font-bold hover:bg-[#E91E63] hover:text-white transition-colors duration-300">
          Browse Workflow Files
        </div>

        <input
          type="file"
          multiple
          accept={ACCEPTED}
          onChange={handleChange}
          className="hidden"
        />
      </label>
    </motion.div>
  )
}
