import { useState, useEffect } from 'react'
import { FileSearch, ShieldCheck, Activity, UsersRound, Radar, AlertOctagon, CheckCircle2, AlertTriangle, File as FileIcon, Eye, Server, RefreshCcw } from 'lucide-react'
import { FaFilePdf, FaFileWord, FaFileExcel, FaFileArchive, FaFileImage, FaFileCsv, FaFileAlt, FaFileCode } from 'react-icons/fa'
import { motion } from 'framer-motion'
import StatCard from '../components/StatCard'
import ChartPanel from '../components/ChartPanel'
import { useAuth } from '../context/AuthContext'
import { formatIST } from '../utils/timeUtils'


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

const cardHover = {
  scale: 1.02,
  transition: { type: "spring", stiffness: 400, damping: 10 }
}

export default function AdminDashboard() {
  const { token } = useAuth()
  const [data, setData] = useState({
    stats: { totalFiles: 0, totalPii: 0, pendingScans: 0, activeUsers: 0 },
    activityFeed: [],
    piiEntityBreakdown: []
  })
  const [recentFiles, setRecentFiles] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      if (!token) return;
      try {
        const [statsRes, filesRes] = await Promise.all([
          fetch('https://localhost:8000/audit/stats', { headers: { Authorization: `Bearer ${token} ` } }),
          fetch('https://localhost:8000/files/', { headers: { Authorization: `Bearer ${token} ` } })
        ])

        if (statsRes.ok) {
          const statsJson = await statsRes.json()
          setData(statsJson)
        }

        if (filesRes.ok) {
          const filesJson = await filesRes.json()
          filesJson.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          setRecentFiles(filesJson.slice(0, 5))
        }

      } catch (err) {
        console.error("Failed to fetch dashboard data", err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [token])

  if (loading) return (
    <div className="flex flex-col items-center justify-center p-12 text-[#E91E63] dark:text-[#F48FB1] space-y-4">
      <RefreshCcw className="w-8 h-8 animate-spin" />
      <span className="font-mono animate-pulse">Initializing Secure Dashboard...</span>
    </div>
  )

  // Ensure all 5 standard PII entities are displayed, even if 0
  const standardEntities = ['PERSON', 'EMAIL', 'PHONE', 'AADHAAR', 'PAN'];
  const topEntities = standardEntities.map(name => {
    const existing = data.piiEntityBreakdown.find(e => e.name === name);
    if (existing) return existing;

    // Default colors for specific entities if not defined
    const colors = {
      'PERSON': '#E91E63',
      'EMAIL': '#00BCD4',
      'PHONE': '#00C896',
      'AADHAAR': '#FFC107',
      'PAN': '#FF9800'
    };
    return { name, value: 0, color: colors[name] || '#999999' };
  });

  // Sort them so the highest values are on top
  topEntities.sort((a, b) => b.value - a.value);
  const maxEntityValue = topEntities.length > 0 && topEntities[0].value > 0 ? topEntities[0].value : 1;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6 pb-12 overflow-x-hidden"
    >
      {/* Header section with refined intro */}
      <motion.div variants={itemVariants} className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-mono text-3xl font-bold tracking-tight text-[#333333] dark:text-white flex items-center gap-3">
            Admin Hub
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 10, repeat: Infinity, ease: "linear" }}>
              <Server className="w-6 h-6 text-[#E91E63]" />
            </motion.div>
          </h1>
          <p className="text-[#666666] dark:text-neutral-400 mt-1 text-sm">Real-time PII detection overview, security metrics, and access monitoring.</p>
        </div>
      </motion.div>

      {/* Row 1: Upgraded Stat Cards */}
      <motion.div variants={itemVariants} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div whileHover={cardHover}><StatCard icon={FileSearch} label="Files Analyzed" value={data.stats.totalFiles} /></motion.div>
        <motion.div whileHover={cardHover}><StatCard icon={ShieldCheck} label="PII Entities Secured" value={data.stats.totalPii} /></motion.div>
        <motion.div whileHover={cardHover}><StatCard icon={Activity} label="Pending Operations" value={data.stats.pendingScans} /></motion.div>
        <motion.div whileHover={cardHover}><StatCard icon={UsersRound} label="Active Personnels" value={data.stats.activeUsers} /></motion.div>
      </motion.div>

      {/* Row 2: Chart & Files */}
      <motion.div variants={itemVariants} className="grid lg:grid-cols-3 gap-6">
        <motion.div whileHover={cardHover} className="hover:shadow-lg transition-shadow duration-300 rounded-2xl bg-[#FFFFFF] dark:bg-neutral-900 border border-[#E5E5E5] dark:border-neutral-800 overflow-hidden col-span-1">
          <ChartPanel data={data.piiEntityBreakdown} title="Global PII Composition" />
        </motion.div>

        {/* Recent Files Table */}
        <motion.div whileHover={cardHover} className="lg:col-span-2 bg-[#FFFFFF] dark:bg-neutral-900 rounded-2xl border border-[#E5E5E5] dark:border-neutral-800 p-6 shadow-sm hover:shadow-lg transition-shadow duration-300">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-mono font-semibold text-[#333333] dark:text-neutral-100 flex items-center gap-2">
              <FileSearch className="w-5 h-5 text-[#4EA3FA]" />
              Latest Ingested Documents
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="text-xs uppercase text-[#666666] dark:text-neutral-400 bg-[#F9F9F9] dark:bg-neutral-800/80">
                <tr>
                  <th className="px-5 py-3 rounded-l-lg font-semibold tracking-wider">Document Name</th>
                  <th className="px-5 py-3 font-semibold tracking-wider">Sanitization Status</th>
                  <th className="px-5 py-3 rounded-r-lg font-semibold tracking-wider text-right">Processed Time (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E5] dark:divide-neutral-800/50">
                {recentFiles.map((file, i) => {
                  const { icon: TypeIcon, color: iconColor } = getFileIcon(file.original_name);
                  return (
                    <motion.tr
                      key={file.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + (i * 0.1), type: "spring", stiffness: 200 }}
                      whileHover={{ scale: 1.01, backgroundColor: "rgba(233, 30, 99, 0.03)" }}
                      className="transition-colors group"
                    >
                      <td className="px-5 py-4 font-medium text-[#333333] dark:text-neutral-200 flex items-center gap-2.5">
                        <div className="p-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-md group-hover:bg-[#E91E63]/10 transition-colors">
                          <TypeIcon className={`w-4 h-4 ${iconColor} opacity-90 group-hover:opacity-100 transition-opacity`} />
                        </div>
                        {file.original_name || 'Untitled Document'}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm ${file.status === 'Sanitized' ? 'bg-[#00C896]/10 text-[#00C896] dark:bg-[#00C896]/20 border border-[#00C896]/20' :
                          file.status === 'Error' ? 'bg-[#FF5A5F]/10 text-[#FF5A5F] dark:bg-[#FF5A5F]/20 border border-[#FF5A5F]/20' :
                            'bg-orange-500/10 text-orange-500 dark:bg-orange-500/20 border border-orange-500/20'
                          }`}>
                          {file.status === 'Sanitized' ? <CheckCircle2 className="w-3.5 h-3.5" /> :
                            file.status === 'Error' ? <AlertTriangle className="w-3.5 h-3.5" /> :
                              <Activity className="w-3.5 h-3.5 animate-pulse" />}
                          {file.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right text-[#666666] dark:text-neutral-400 font-mono text-xs">
                        <span className="bg-neutral-50 dark:bg-neutral-800/50 px-2 py-1.5 rounded border border-neutral-100 dark:border-neutral-800">
                          {formatIST(file.created_at)}
                        </span>
                      </td>
                    </motion.tr>
                  )
                })}
                {recentFiles.length === 0 && (
                  <tr>
                    <td colSpan="3" className="px-4 py-8 text-center text-[#666666] dark:text-neutral-500 text-sm">No documents scanned yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </motion.div>

      {/* Row 3: Insights & Feed */}
      <motion.div variants={itemVariants} className="grid lg:grid-cols-3 gap-6">

        {/* Real Data Top Entities Insights */}
        <motion.div whileHover={cardHover} className="bg-[#FFFFFF] dark:bg-neutral-900 rounded-2xl border border-[#E5E5E5] dark:border-neutral-800 p-6 shadow-sm flex flex-col hover:shadow-lg transition-shadow duration-300 col-span-1">
          <h3 className="font-mono font-semibold text-[#333333] dark:text-neutral-100 mb-6 flex items-center gap-2">
            <Radar className="w-5 h-5 text-[#E91E63]" />
            Active Detection Insights
          </h3>

          <div className="flex-1 space-y-6">
            {topEntities.length > 0 ? topEntities.map((entity, idx) => (
              <motion.div
                key={entity.name}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 * idx, type: "spring" }}
                className="group"
              >
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-[#666666] dark:text-neutral-300 font-medium flex items-center gap-2">
                    <div className="p-1 rounded-md bg-neutral-100 dark:bg-neutral-800 group-hover:scale-110 transition-transform">
                      <AlertOctagon className="w-3.5 h-3.5" style={{ color: entity.color || '#E91E63' }} />
                    </div>
                    {entity.name} Redactions
                  </span>
                  <span className="font-mono font-bold text-[#333333] dark:text-neutral-200">{entity.value}</span>
                </div>
                <div className="w-full bg-[#F0F2F5] dark:bg-neutral-800 rounded-full h-2 overflow-hidden shadow-inner">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${(entity.value / maxEntityValue) * 100}%` }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3 + (idx * 0.1), duration: 0.8, ease: "easeOut" }}
                    className="h-2 rounded-full relative overflow-hidden"
                    style={{ backgroundColor: entity.color || '#E91E63' }}
                  >
                    <motion.div
                      animate={{ x: ["-100%", "200%"] }}
                      transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                      className="absolute inset-0 bg-white/30 w-1/3 skew-x-12"
                    />
                  </motion.div>
                </div>
              </motion.div>
            )) : (
              <div className="py-8 text-center text-[#666666] dark:text-neutral-500 text-sm italic">
                Not enough detection data yet to form insights.
              </div>
            )}

            <div className="pt-4 border-t border-[#E5E5E5] dark:border-neutral-800 mt-auto">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4EA3FA] bg-[#4EA3FA]/10 px-3 py-1.5 rounded-lg border border-[#4EA3FA]/20 shadow-sm">
                <ShieldCheck className="w-4 h-4" /> Live Protection Active
              </span>
            </div>
          </div>
        </motion.div>

        {/* Audit Log Activity */}
        <motion.div whileHover={cardHover} className="bg-[#FFFFFF] dark:bg-neutral-900 rounded-2xl border border-[#E5E5E5] dark:border-neutral-800 p-6 shadow-sm flex flex-col hover:shadow-lg transition-shadow duration-300 lg:col-span-2">
          <h3 className="font-mono font-semibold text-[#333333] dark:text-neutral-100 mb-5 flex items-center gap-2">
            <Eye className="w-5 h-5 text-[#E91E63]" />
            Recent Security Operations
          </h3>
          <div className="space-y-4 flex-1">
            {data.activityFeed.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 * i, type: "spring", stiffness: 200 }}
                whileHover={{ x: 5, backgroundColor: "rgba(233, 30, 99, 0.03)" }}
                className="flex items-start gap-4 p-3 pr-4 rounded-xl border border-transparent hover:border-[#E91E63]/10 dark:hover:border-[#E91E63]/20 transition-all cursor-crosshair group"
              >
                <div className="relative mt-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#E91E63] shadow-[0_0_8px_rgba(233,30,99,0.5)] group-hover:scale-150 transition-transform" />
                  <motion.div animate={{ scale: [1, 2, 1], opacity: [0.5, 0, 0.5] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute -inset-1 rounded-full border border-[#E91E63] pointer-events-none" />
                </div>
                <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-sm text-[#333333] dark:text-neutral-200 leading-snug">
                    {item.user && <span className="font-semibold text-[#E91E63] dark:text-[#F48FB1]">{item.user}</span>}{' '}
                    <span className="opacity-80">{item.action}</span> <span className="text-[#111111] dark:text-white font-mono bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded text-xs">{item.resource}</span>
                  </p>
                  <p className="text-xs text-[#999999] dark:text-neutral-400 font-mono whitespace-nowrap">
                    {formatIST(item.time)}
                  </p>
                </div>
              </motion.div>
            ))}
            {data.activityFeed.length === 0 && (
              <div className="py-8 flex flex-col items-center justify-center gap-3">
                <ShieldCheck className="w-8 h-8 text-neutral-300 dark:text-neutral-600" />
                <p className="text-sm text-[#666666] dark:text-neutral-500 italic">No recent security operations logged.</p>
              </div>
            )}
          </div>
        </motion.div>

      </motion.div>
    </motion.div>
  )
}
