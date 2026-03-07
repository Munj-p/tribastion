import { useState, useEffect } from 'react'
import { Filter, Search, Shield, Activity, Calendar, User as UserIcon, CheckCircle2, AlertTriangle, RefreshCcw, Download, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { formatIST } from '../utils/timeUtils'

// Components
import StatCard from '../components/StatCard'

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

export default function AuditLog() {
  const { token, user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)

  // Filtering States
  const [showFilters, setShowFilters] = useState(false)
  const [actionFilter, setActionFilter] = useState('')
  const [userSearch, setUserSearch] = useState('')

  const fetchLogs = async () => {
    if (!isAdmin || !token) return;
    setSearching(true);
    try {
      const queryParams = new URLSearchParams();
      if (actionFilter) queryParams.append('action', actionFilter);
      // For now we'll filter on the client for userSearch if backend only supports user_id, 
      // but let's assume we can add keyword search to backend if needed later.

      const response = await fetch(`https://localhost:8000/audit/?${queryParams.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setLogs(data);
      }
    } catch (err) {
      console.error("Failed to fetch logs", err);
    } finally {
      setLoading(false);
      setSearching(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [isAdmin, token, actionFilter]);

  const filteredLogs = logs.filter(log =>
    userSearch === '' || log.user_name?.toLowerCase().includes(userSearch.toLowerCase())
  );

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Shield className="w-16 h-16 text-[#FF5A5F] mx-auto opacity-20" />
          <h2 className="text-xl font-bold text-[#333333] dark:text-white">Security Access Denied</h2>
          <p className="text-[#666666] dark:text-neutral-400">This sector is restricted to administrators only.</p>
        </div>
      </div>
    );
  }

  if (loading) return (
    <div className="flex flex-col items-center justify-center p-12 text-[#E91E63] space-y-4">
      <RefreshCcw className="w-8 h-8 animate-spin" />
      <span className="font-mono animate-pulse">Decrypting Security Logs...</span>
    </div>
  )

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-20"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="font-mono text-3xl font-bold tracking-tight text-[#333333] dark:text-white flex items-center gap-3">
            Audit Ledger
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 15, repeat: Infinity, ease: "linear" }}>
              <Activity className="w-6 h-6 text-[#E91E63]" />
            </motion.div>
          </h1>
          <p className="text-[#666666] dark:text-neutral-400 mt-1 text-sm">Comprehensive Immutable record of system interactions and security responses.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#999999] group-focus-within:text-[#E91E63] transition-colors" />
            <input
              type="text"
              placeholder="Filter by user..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className="pl-11 pr-4 py-2.5 bg-white dark:bg-neutral-900 border border-[#E5E5E5] dark:border-neutral-800 rounded-xl text-sm focus:ring-2 focus:ring-[#E91E63]/20 transition-all outline-none"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2.5 rounded-xl border transition-all ${showFilters ? 'bg-[#E91E63] border-[#E91E63] text-white' : 'bg-white dark:bg-neutral-900 border-[#E5E5E5] dark:border-neutral-800 text-[#666666]'}`}
          >
            <Filter className="w-5 h-5" />
          </button>
        </div>
      </motion.div>

      {/* Filter Row */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-6 bg-neutral-50 dark:bg-neutral-900/50 rounded-2xl border border-[#E5E5E5] dark:border-neutral-800 flex flex-wrap gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#999999]">Action Type</label>
                <select
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                  className="block w-48 px-3 py-2 bg-white dark:bg-neutral-900 border border-[#E5E5E5] dark:border-neutral-800 rounded-lg text-sm outline-none focus:ring-2 focus:ring-[#E91E63]/20"
                >
                  <option value="">All Actions</option>
                  <option value="File Upload">File Upload</option>
                  <option value="File Delete">File Delete</option>
                  <option value="Bulk File Delete">Bulk Delete</option>
                  <option value="PII Scan">PII Scan</option>
                  <option value="Email Share">Email Share</option>
                  <option value="Login">User Login</option>
                </select>
              </div>
              <button
                onClick={() => { setActionFilter(''); setUserSearch(''); }}
                className="mt-auto px-4 py-2 text-xs font-bold text-[#FF5A5F] hover:bg-[#FF5A5F]/10 rounded-lg transition-all"
              >
                Reset All
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Summary */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard icon={Activity} label="Events Logged" value={logs.length} />
        <StatCard icon={Shield} label="Security Check" value="100%" />
        <StatCard icon={Calendar} label="Last sync (IST)" value={logs[0] ? formatIST(logs[0].timestamp).split(',')[1] : '--'} />
      </motion.div>

      {/* Logs Table */}
      <motion.div variants={itemVariants} className="bg-white dark:bg-neutral-900 border border-[#E5E5E5] dark:border-neutral-800 rounded-[2rem] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F9F9F9] dark:bg-neutral-800/50">
                <th className="py-5 px-8 text-[11px] font-bold uppercase tracking-widest text-[#999999] border-b border-[#E5E5E5] dark:border-neutral-800">Timestamp (IST)</th>
                <th className="py-5 px-6 text-[11px] font-bold uppercase tracking-widest text-[#999999] border-b border-[#E5E5E5] dark:border-neutral-800">Operator</th>
                <th className="py-5 px-6 text-[11px] font-bold uppercase tracking-widest text-[#999999] border-b border-[#E5E5E5] dark:border-neutral-800">Action</th>
                <th className="py-5 px-6 text-[11px] font-bold uppercase tracking-widest text-[#999999] border-b border-[#E5E5E5] dark:border-neutral-800">Resource</th>
                <th className="py-5 px-8 text-right text-[11px] font-bold uppercase tracking-widest text-[#999999] border-b border-[#E5E5E5] dark:border-neutral-800">Security Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5] dark:divide-neutral-800/50">
              <AnimatePresence mode='popLayout'>
                {filteredLogs.map((log, i) => (
                  <motion.tr
                    key={log.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: i * 0.03 }}
                    className="group hover:bg-neutral-50 dark:hover:bg-neutral-800/30 transition-all"
                  >
                    <td className="py-4 px-8 font-mono text-xs text-[#666666] dark:text-neutral-400">
                      {formatIST(log.timestamp)}
                    </td>
                    <td className="py-4 px-6 text-sm text-[#333333] dark:text-neutral-200">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center">
                          <UserIcon className="w-3 h-3 text-[#E91E63]" />
                        </div>
                        {log.user_name || 'System Auto'}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-sm font-medium text-[#333333] dark:text-neutral-200">{log.action}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="font-mono text-[11px] px-2 py-1 bg-neutral-50 dark:bg-neutral-800 rounded border border-neutral-100 dark:border-neutral-700 text-[#666666] dark:text-neutral-400">
                        {log.target_resource || '-'}
                      </span>
                    </td>
                    <td className="py-4 px-8 text-right">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-tight ${log.result === 'Success'
                          ? 'bg-[#00C896]/10 text-[#00C896] border border-[#00C896]/20'
                          : 'bg-[#FF5A5F]/10 text-[#FF5A5F] border border-[#FF5A5F]/20'
                        }`}>
                        {log.result === 'Success' ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                        {log.result}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
              {filteredLogs.length === 0 && !searching && (
                <tr>
                  <td colSpan={5} className="py-20 text-center">
                    <div className="flex flex-col items-center gap-2 opacity-30">
                      <Filter className="w-10 h-10" />
                      <p className="text-sm font-mono italic">No matches found in security perimeter.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  )
}
