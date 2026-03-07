import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Search, Download, Mail, FileText, CheckCircle2, AlertTriangle, ShieldCheck, RefreshCcw, ExternalLink, Trash2, Send } from 'lucide-react'
import { FaFilePdf, FaFileWord, FaFileExcel, FaFileArchive, FaFileImage, FaFileCsv, FaFileAlt, FaFileCode } from 'react-icons/fa'
import { motion, AnimatePresence } from 'framer-motion'
import { formatIST } from '../utils/timeUtils'
import { useAuth } from '../context/AuthContext'

// Animation Variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
}

const getFileIcon = (fileName) => {
  if (!fileName) return { icon: FileText, color: "text-[#999999]" };
  const ext = fileName.split('.').pop().toLowerCase();

  if (ext === 'pdf') return { icon: FaFilePdf, color: "text-red-500" };
  if (['doc', 'docx', 'rtf'].includes(ext)) return { icon: FaFileWord, color: "text-blue-600" };
  if (['xls', 'xlsx'].includes(ext)) return { icon: FaFileExcel, color: "text-green-600" };
  if (ext === 'csv') return { icon: FaFileCsv, color: "text-green-500" };
  if (['zip', 'rar', 'tar', 'gz', '7z'].includes(ext)) return { icon: FaFileArchive, color: "text-orange-500" };
  if (['png', 'jpg', 'jpeg', 'svg', 'gif'].includes(ext)) return { icon: FaFileImage, color: "text-purple-500" };
  if (['txt', 'md'].includes(ext)) return { icon: FaFileAlt, color: "text-gray-500" };
  if (['js', 'jsx', 'ts', 'tsx', 'py', 'json', 'html', 'css'].includes(ext)) return { icon: FaFileCode, color: "text-yellow-500" };

  return { icon: FileText, color: "text-[#999999]" };
}

export default function FileManager() {
  const { token, user } = useAuth()
  const isAdmin = user?.role?.toLowerCase() === 'admin'
  const [tab, setTab] = useState(isAdmin ? 'original' : 'sanitized')
  const [search, setSearch] = useState('')
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [isSharing, setIsSharing] = useState(false)
  const [shareFeedback, setShareFeedback] = useState(null)
  const [searching, setSearching] = useState(false)
  const [downloadingId, setDownloadingId] = useState(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null) // { type: 'single', file: file_obj } or { type: 'bulk' } or null

  const fetchFiles = async () => {
    if (!token) return;
    setSearching(true);
    try {
      const queryParams = new URLSearchParams();
      if (search) queryParams.append('search', search);

      const res = await fetch(`https://localhost:8000/files/?${queryParams.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setFiles(data);
      }
    } catch (err) {
      console.error("Failed to fetch files", err);
    } finally {
      setLoading(false);
      setSearching(false);
    }
  };

  useEffect(() => {
    // Debounce: wait 300ms after user stops typing before hitting the server
    const timeoutId = setTimeout(fetchFiles, search ? 300 : 0);
    return () => clearTimeout(timeoutId);
  }, [token, search]);

  const filtered = files.filter(f => tab === 'original' ? true : f.status === 'Sanitized')

  const handleDownload = async (fileId, fileName) => {
    const url = `https://localhost:8000/files/${fileId}/download/${tab}?token=${token}`;
    setDownloadingId(fileId);
    try {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({ detail: 'Unknown error' }));
        throw new Error(err.detail || 'Download failed');
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;

      // Get filename from header, fall back to known filename
      const disposition = response.headers.get('content-disposition');
      let name = fileName || 'download';
      if (disposition) {
        const match = disposition.match(/filename="?([^"]+)"?/);
        if (match) name = match[1];
      }

      link.setAttribute('download', name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error("Download error", err);
      alert(`Download failed: ${err.message}`);
    } finally {
      setDownloadingId(null);
    }
  }

  const handleEmailShare = async (ids) => {
    if (!isAdmin) return;
    setIsSharing(true);
    try {
      const res = await fetch('https://localhost:8000/files/share/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          file_ids: ids,
          recipient: 'munjparmar@gmail.com'
        })
      });
      if (res.ok) {
        const data = await res.json();
        setShareFeedback(`✉ S/MIME signed — ${ids.length} file(s) sent to munjparmar@gmail.com`);
        setSelectedIds(new Set());
        setTimeout(() => setShareFeedback(null), 4000);
      } else {
        const err = await res.json().catch(() => ({ detail: 'Unknown error' }));
        setShareFeedback(`⚠ Failed: ${err.detail}`);
        setTimeout(() => setShareFeedback(null), 4000);
      }
    } catch (err) {
      console.error("Share failed", err);
    } finally {
      setIsSharing(false);
    }
  }

  const toggleSelect = (id) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map(f => f.id)));
    }
  }

  const [deletingId, setDeletingId] = useState(null);
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);

  const handleDelete = async (file) => {
    if (!isAdmin) return;
    if (!file || !file.id) return;
    setShowDeleteConfirm({ type: 'single', file });
  };

  const executeDelete = async () => {
    if (!showDeleteConfirm || !isAdmin) return;

    if (showDeleteConfirm.type === 'single') {
      const { file } = showDeleteConfirm;
      setDeletingId(file.id);
      try {
        const res = await fetch(`https://localhost:8000/files/${file.id}/`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });

        if (res.status === 204 || res.ok) {
          setFiles(prev => prev.filter(f => f.id !== file.id));
          setSelectedIds(prev => {
            const s = new Set(prev);
            s.delete(file.id);
            return s;
          });
          setShowDeleteConfirm(null);
        } else {
          const err = await res.json().catch(() => ({ detail: 'Unknown error' }));
          alert(`Delete failed: ${err.detail}`);
        }
      } catch (err) {
        console.error('Delete error', err);
        alert(`Network error during delete`);
      } finally {
        setDeletingId(null);
      }
    } else {
      await executeBulkDelete();
    }
  }

  const handleBulkDelete = async () => {
    if (!isAdmin || selectedIds.size === 0) return;
    setShowDeleteConfirm({ type: 'bulk' });
  };

  const executeBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    setIsDeletingBulk(true);
    try {
      const res = await fetch('https://localhost:8000/files/bulk-delete/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ file_ids: ids })
      });
      if (res.status === 204 || res.ok) {
        setFiles(prev => prev.filter(f => !ids.includes(f.id)));
        setSelectedIds(new Set());
        setShowDeleteConfirm(null);
      } else {
        const err = await res.json().catch(() => ({ detail: 'Unknown error' }));
        alert(`Bulk delete failed: ${err.detail}`);
      }
    } catch (err) {
      console.error('Bulk delete error', err);
      alert(`Network error during bulk delete`);
    } finally {
      setIsDeletingBulk(false);
    }
  }

  if (loading) return (
    <div className="flex flex-col items-center justify-center p-12 text-[#E91E63] dark:text-[#F48FB1] space-y-4">
      <RefreshCcw className="w-8 h-8 animate-spin" />
      <span className="font-mono animate-pulse">Synchronizing Data Vault...</span>
    </div>
  )

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-32"
    >
      <motion.div variants={itemVariants} className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="font-mono text-3xl font-bold tracking-tight text-[#333333] dark:text-white flex items-center gap-3">
            Security Repository
            <motion.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 4, repeat: Infinity }}>
              <ShieldCheck className="w-6 h-6 text-[#E91E63]" />
            </motion.div>
          </h1>
          <p className="text-[#666666] dark:text-neutral-400 mt-1 text-sm">
            Comprehensive audit of all {tab} documents and PII scan histories.
          </p>
        </div>

        <div className="relative w-full md:w-80 group">
          {searching
            ? <RefreshCcw className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#E91E63] animate-spin" />
            : <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#999999] group-focus-within:text-[#E91E63] transition-colors" />
          }
          <input
            type="search"
            placeholder="Search by name, type, or user..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-white dark:bg-neutral-900 border border-[#E5E5E5] dark:border-neutral-800 rounded-2xl text-sm text-[#333333] dark:text-white placeholder-[#999999] focus:outline-none focus:ring-4 focus:ring-[#E91E63]/10 focus:border-[#E91E63]/50 transition-all shadow-sm"
          />
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="flex gap-4 border-b border-[#E5E5E5] dark:border-neutral-800 relative">
        {isAdmin && (
          <button
            onClick={() => setTab('original')}
            className={`px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest transition-all relative ${tab === 'original'
              ? 'text-[#E91E63]'
              : 'text-[#666666] dark:text-neutral-500 hover:text-[#333333] dark:hover:text-white'
              }`}
          >
            Raw Documents
            {tab === 'original' && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#E91E63]" />
            )}
          </button>
        )}
        <button
          onClick={() => setTab('sanitized')}
          className={`px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest transition-all relative ${tab === 'sanitized'
            ? 'text-[#00C896]'
            : 'text-[#666666] dark:text-neutral-500 hover:text-[#333333] dark:hover:text-white'
            }`}
        >
          Protective Storage
          {tab === 'sanitized' && (
            <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#00C896]" />
          )}
        </button>

        <AnimatePresence>
          {shareFeedback && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, x: 20 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.9, x: 20 }}
              className="absolute right-0 top-1/2 -translate-y-1/2 px-4 py-2 bg-[#00C896] text-white text-[10px] font-mono rounded-xl shadow-xl uppercase font-bold flex items-center gap-2"
            >
              <Send className="w-3 h-3" />
              {shareFeedback}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <motion.div variants={itemVariants} className="bg-white dark:bg-neutral-900 rounded-3xl border border-[#E5E5E5] dark:border-neutral-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-neutral-50/50 dark:bg-neutral-800/50 border-b border-[#E5E5E5] dark:border-neutral-800">
                <th className="py-4 px-6 w-12">
                  <div
                    onClick={toggleSelectAll}
                    className={`w-5 h-5 rounded-md border-2 flex items-center justify-center cursor-pointer transition-all ${selectedIds.size === filtered.length && filtered.length > 0
                      ? 'bg-[#E91E63] border-[#E91E63]'
                      : 'border-[#E5E5E5] dark:border-neutral-700 hover:border-[#E91E63]'
                      }`}
                  >
                    {selectedIds.size === filtered.length && filtered.length > 0 && <CheckCircle2 className="w-3 h-3 text-white" />}
                  </div>
                </th>
                <th className="py-4 px-6 font-mono text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Document</th>
                <th className="py-4 px-6 font-mono text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Type</th>
                <th className="py-4 px-6 font-mono text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Owner</th>
                <th className="py-4 px-6 font-mono text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Timestamp</th>
                <th className="py-4 px-6 font-mono text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Security Status</th>
                {isAdmin && <th className="py-4 px-6 font-mono text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Threat Analysis</th>}
                <th className="py-4 px-6 font-mono text-[10px] font-bold text-neutral-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5] dark:divide-neutral-800">
              <AnimatePresence mode="popLayout">
                {filtered.map((file, i) => {
                  const { icon: TypeIcon, color: iconColor } = getFileIcon(file.original_name);
                  const isSelected = selectedIds.has(file.id);
                  return (
                    <motion.tr
                      key={file.id}
                      layout
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className={`group transition-all cursor-default ${isSelected
                        ? 'bg-[#E91E63]/5 dark:bg-[#E91E63]/10'
                        : 'hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30'
                        }`}
                    >
                      <td className="py-4 px-6">
                        <div
                          onClick={() => toggleSelect(file.id)}
                          className={`w-5 h-5 rounded-md border-2 flex items-center justify-center cursor-pointer transition-all ${isSelected
                            ? 'bg-[#E91E63] border-[#E91E63]'
                            : 'border-[#E5E5E5] dark:border-neutral-700 hover:border-[#E91E63]'
                            }`}
                        >
                          {isSelected && <CheckCircle2 className="w-3 h-3 text-white" />}
                        </div>
                      </td>
                      <td className="py-4 px-6 font-mono text-sm">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl group-hover:scale-110 transition-transform">
                            <TypeIcon className={`w-4 h-4 ${iconColor}`} />
                          </div>
                          <span className="text-[#333333] dark:text-neutral-200 truncate max-w-[200px]" title={tab === 'original' ? file.original_name : file.sanitized_name}>
                            {tab === 'original' ? file.original_name : (file.sanitized_name || 'In Process...')}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="px-2 py-1 rounded-md text-[10px] font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-500 uppercase">
                          {file.file_type}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-sm text-[#666666] dark:text-neutral-400">{file.uploader_name || 'System Auto'}</td>
                      <td className="py-4 px-6 font-mono text-xs text-[#999999]">{formatIST(file.created_at)}</td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold tracking-tight shadow-sm border ${file.status === 'Sanitized'
                          ? 'bg-[#00C896]/10 text-[#00C896] border-[#00C896]/20'
                          : 'bg-orange-500/10 text-orange-500 border-orange-500/20'}`}>
                          {file.status === 'Sanitized' ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3 animate-pulse" />}
                          {file.status}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="py-4 px-6 text-sm">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold border ${file.vt_score && file.vt_score > 0
                            ? 'bg-[#FF5A5F]/10 text-[#FF5A5F] border-[#FF5A5F]/20'
                            : 'bg-[#00C896]/10 text-[#00C896] border-[#00C896]/20'}`}>
                            {file.vt_score !== null ? `${(file.vt_score * 100).toFixed(0)}% Vulnerability` : 'Security Integrity ✓'}
                          </span>
                        </td>
                      )}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2 isolate">
                          {isAdmin && (
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => handleEmailShare([file.id])}
                              className="p-2 rounded-xl bg-white dark:bg-neutral-800 border border-[#E5E5E5] dark:border-neutral-700 text-[#666666] hover:text-[#4EA3FA] hover:border-[#4EA3FA]/30 transition-all shadow-sm"
                              title="Share via Email"
                            >
                              <Mail className="w-4 h-4" />
                            </motion.button>
                          )}
                          <motion.button
                            whileHover={{ scale: downloadingId === file.id ? 1 : 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => handleDownload(file.id, tab === 'original' ? file.original_name : file.sanitized_name)}
                            disabled={(tab === 'sanitized' && !file.sanitized_name) || downloadingId === file.id}
                            className="p-2 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-[#111111] hover:bg-[#E91E63] hover:text-white transition-all shadow-sm disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Download"
                          >
                            {downloadingId === file.id
                              ? <RefreshCcw className="w-4 h-4 animate-spin" />
                              : <Download className="w-4 h-4" />}
                          </motion.button>
                          {isAdmin && (
                            <motion.button
                              whileHover={{ scale: deletingId === file.id ? 1 : 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleDelete(file);
                              }}
                              disabled={deletingId === file.id}
                              className="p-2 rounded-xl bg-white dark:bg-neutral-800 border border-[#E5E5E5] dark:border-neutral-700 text-[#999999] hover:text-[#FF5A5F] hover:border-[#FF5A5F]/30 transition-all shadow-sm disabled:opacity-30 disabled:cursor-not-allowed"
                              title="Delete Permanently"
                              type="button"
                            >
                              {deletingId === file.id
                                ? <RefreshCcw className="w-4 h-4 animate-spin text-[#FF5A5F]" />
                                : <Trash2 className="w-4 h-4" />}
                            </motion.button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  )
                })}
              </AnimatePresence>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="py-12 text-center text-[#999999] font-mono text-sm italic">
                    <div className="flex flex-col items-center gap-2 opacity-50">
                      <Search className="w-8 h-8" />
                      No assets found matching the query criteria.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Bulk Action Panel */}
      <AnimatePresence>
        {isAdmin && selectedIds.size > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 px-8 py-4 bg-[#333333] dark:bg-neutral-800 rounded-2xl shadow-2xl shadow-[#E91E63]/20 flex items-center gap-10 border border-white/10 backdrop-blur-md"
          >
            <div className="flex flex-col">
              <span className="text-[#E91E63] font-mono text-[10px] font-bold uppercase tracking-widest">Master Selection</span>
              <span className="text-white text-sm font-bold">{selectedIds.size} Assets Selected</span>
            </div>

            <div className="h-8 w-px bg-white/10" />

            <div className="flex items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleEmailShare(Array.from(selectedIds))}
                disabled={isSharing}
                className="flex items-center gap-2 px-6 py-3 bg-[#E91E63] text-white rounded-2xl text-xs font-bold transition-all hover:shadow-[0_0_20px_rgba(233,30,99,0.3)] disabled:opacity-50"
              >
                {isSharing ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Send to Admin
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleBulkDelete}
                disabled={isDeletingBulk}
                className="p-3 bg-white/5 text-neutral-400 hover:text-[#FF5A5F] hover:bg-[#FF5A5F]/10 rounded-2xl transition-all disabled:opacity-50"
                title="Delete Selected Files"
              >
                {isDeletingBulk ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !deletingId && !isDeletingBulk && setShowDeleteConfirm(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-[#E5E5E5] dark:border-neutral-800 p-8 overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-[#FF5A5F]" />

              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-2xl bg-[#FF5A5F]/10 flex items-center justify-center mb-6">
                  <Trash2 className="w-8 h-8 text-[#FF5A5F]" />
                </div>

                <h2 className="text-xl font-bold text-[#333333] dark:text-white mb-2">
                  Confirm Deletion
                </h2>
                <p className="text-[#666666] dark:text-neutral-400 text-sm mb-8 leading-relaxed">
                  {showDeleteConfirm.type === 'single'
                    ? <>Permanently delete <span className="font-bold text-[#333333] dark:text-white text-xs font-mono">"{showDeleteConfirm.file.original_name}"</span>?</>
                    : <>Permanently delete <span className="font-bold text-[#333333] dark:text-white">{selectedIds.size}</span> selected security assets?</>
                  }
                  <br />
                  <span className="mt-2 block text-[10px] font-mono uppercase tracking-widest text-[#FF5A5F]">This action is irreversible.</span>
                </p>

                <div className="flex w-full gap-4">
                  <button
                    disabled={deletingId || isDeletingBulk}
                    onClick={() => setShowDeleteConfirm(null)}
                    className="flex-1 py-3.5 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-[#666666] dark:text-neutral-400 font-bold text-xs hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={deletingId || isDeletingBulk}
                    onClick={executeDelete}
                    className="flex-1 py-3.5 rounded-2xl bg-[#FF5A5F] text-white font-bold text-xs hover:bg-[#D81B60] hover:shadow-lg hover:shadow-[#FF5A5F]/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {deletingId || isDeletingBulk ? (
                      <RefreshCcw className="w-4 h-4 animate-spin" />
                    ) : (
                      'Delete Asset'
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
