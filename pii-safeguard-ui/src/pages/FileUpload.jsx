import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { UploadCloud } from 'lucide-react'
import FileUploadZone from '../components/FileUploadZone'
import FileQueueList from '../components/FileQueueList'
import { useAuth } from '../context/AuthContext'

// Animation Variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
}

let id = 0
function createFileEntry(file) {
  return {
    id: String(++id),
    name: file.name,
    size: file.size,
    status: 'Queued',
    progress: 0
  }
}

export default function FileUpload() {
  const { token } = useAuth()
  const [queue, setQueue] = useState([])
  const navigate = useNavigate()

  const handleFilesSelected = async (files) => {
    const newEntries = Array.from(files).map((f) => createFileEntry(f))
    setQueue((q) => [...q, ...newEntries])

    for (const file of Array.from(files)) {
      const entryId = newEntries.find(e => e.name === file.name).id;
      setQueue(q => q.map(f => f.id === entryId ? { ...f, status: 'Scanning', progress: 50 } : f));

      const formData = new FormData();
      formData.append('file', file);

      try {
        const response = await fetch('https://localhost:8000/files/upload', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData,
        });

        if (!response.ok) {
          throw new Error('Upload failed');
        }

        const data = await response.json();

        setQueue(q => q.map(f => f.id === entryId ? { ...f, status: 'Sanitized', progress: 100 } : f));

        // Navigate to the scan results page, passing the real data through state
        const basePath = token && JSON.parse(atob(token.split('.')[1])).role.toLowerCase() === 'admin' ? '/admin' : '/user';
        navigate(`${basePath}/files/${data.id || entryId}`, { state: { scanData: data } });
      } catch (err) {
        setQueue(q => q.map(f => f.id === entryId ? { ...f, status: 'Error', progress: 0 } : f));
        console.error("Upload failed:", err);
      }
    }
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-12"
    >
      <motion.div variants={itemVariants} className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-mono text-3xl font-bold tracking-tight text-[#333333] dark:text-white flex items-center gap-3">
            Secure Ingestion
            <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}>
              <UploadCloud className="w-6 h-6 text-[#E91E63]" />
            </motion.div>
          </h1>
          <p className="text-[#666666] dark:text-neutral-400 mt-1 text-sm">
            Drag & drop files for high-precision PII detection and automated data sanitization.
          </p>
        </div>
      </motion.div>

      <motion.div variants={itemVariants}>
        <FileUploadZone onFilesSelected={handleFilesSelected} />
      </motion.div>

      <motion.div variants={itemVariants}>
        <FileQueueList items={queue} />
      </motion.div>
    </motion.div>
  )
}

