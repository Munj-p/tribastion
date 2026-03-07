import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Users, UserPlus, Shield, Mail, Lock, X, RefreshCcw, AlertCircle, CheckCircle2, Trash2 } from 'lucide-react'
import UserTable from '../components/UserTable'
import { useAuth } from '../context/AuthContext'

// Animation Variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
}

const modalVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 20 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 25 } },
  exit: { opacity: 0, scale: 0.95, y: 20, transition: { duration: 0.2 } }
}

export default function UserManagement() {
  const { token, user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [showModal, setShowModal] = useState(false)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null) // null or user object

  // Form state
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('Standard')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const fetchUsers = async () => {
    if (!isAdmin || !token) return;
    try {
      const res = await fetch('https://localhost:8000/users', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setUsers(data)
      }
    } catch (err) {
      console.error("Failed to fetch users", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [isAdmin, token])

  const handleCreateUser = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const res = await fetch('https://localhost:8000/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name, email, role, password })
      })
      if (res.ok) {
        setShowModal(false)
        setName('')
        setEmail('')
        setRole('Standard')
        setPassword('')
        fetchUsers() // Refresh list
      } else {
        const data = await res.json()
        setError(data.detail || 'Failed to create user')
      }
    } catch (err) {
      setError('An error occurred. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteUser = (userToDelete) => {
    if (userToDelete.id === user.id) {
      alert("Self-termination is restricted. Contact another administrator.");
      return;
    }
    setShowDeleteConfirm(userToDelete);
  }

  const executeDeleteUser = async () => {
    if (!showDeleteConfirm || !token) return;
    setSaving(true);
    try {
      const res = await fetch(`https://localhost:8000/users/${showDeleteConfirm.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setUsers(prev => prev.filter(u => u.id !== showDeleteConfirm.id));
        setShowDeleteConfirm(null);
      } else {
        const data = await res.json().catch(() => ({ detail: 'Termination failed' }));
        alert(`Error: ${data.detail}`);
      }
    } catch (err) {
      alert('Network error during user termination.');
    } finally {
      setSaving(false);
    }
  }

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Shield className="w-16 h-16 text-[#FF5A5F] mx-auto opacity-20" />
          <h2 className="text-xl font-bold text-[#333333] dark:text-white">Access Restricted</h2>
          <p className="text-[#666666] dark:text-neutral-400">User management is reserved for system administrators.</p>
        </div>
      </div>
    );
  }

  if (loading) return (
    <div className="flex flex-col items-center justify-center p-12 text-[#E91E63] space-y-4">
      <RefreshCcw className="w-8 h-8 animate-spin" />
      <span className="font-mono animate-pulse">Retrieving User Directory...</span>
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
            Identity Control
            <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ duration: 4, repeat: Infinity }}>
              <Users className="w-6 h-6 text-[#E91E63]" />
            </motion.div>
          </h1>
          <p className="text-[#666666] dark:text-neutral-400 mt-1 text-sm">Designate system roles and maintain administrative oversight.</p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2.5 px-6 py-3 bg-[#E91E63] text-white rounded-2xl font-bold text-sm hover:bg-[#E91E63]/90 transition-all shadow-lg shadow-[#E91E63]/20 hover:scale-105 active:scale-95"
        >
          <UserPlus className="w-4 h-4" />
          Onboard New Operator
        </button>
      </motion.div>

      {/* User Table Component */}
      <motion.div variants={itemVariants}>
        <UserTable users={users} fetchUsers={fetchUsers} onDeleteUser={handleDeleteUser} />
      </motion.div>

      {/* Modern Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="absolute inset-0 bg-[#000000]/40 backdrop-blur-md"
            />

            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="relative w-full max-w-lg bg-white dark:bg-neutral-900 rounded-[2.5rem] border border-[#E5E5E5] dark:border-neutral-800 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] overflow-hidden"
            >
              <div className="px-8 pt-8 pb-4 flex items-center justify-between border-b border-[#E5E5E5] dark:border-neutral-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#E91E63]/10 flex items-center justify-center">
                    <UserPlus className="w-5 h-5 text-[#E91E63]" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-[#333333] dark:text-white">Operator Onboarding</h3>
                    <p className="text-[#999999] text-xs">Register a new system participant</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 rounded-xl text-[#999999] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="p-8 space-y-6">
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-[#FF5A5F]/10 border border-[#FF5A5F]/20 rounded-2xl flex items-center gap-3 text-[#FF5A5F] text-sm font-medium"
                  >
                    <AlertCircle className="w-4 h-4" />
                    {error}
                  </motion.div>
                )}

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-[#999999] ml-1">Full Legal Name</label>
                    <div className="relative group">
                      <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#CCCCCC] group-focus-within:text-[#E91E63] transition-colors" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={e => setName(e.target.value)}
                        className="w-full pl-11 pr-4 py-3.5 bg-neutral-50 dark:bg-neutral-800/50 border border-[#E5E5E5] dark:border-neutral-700/50 rounded-2xl outline-none focus:ring-4 focus:ring-[#E91E63]/5 focus:border-[#E91E63] transition-all dark:text-white"
                        placeholder="e.g. Alexander Pierce"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-[#999999] ml-1">Work Email</label>
                      <div className="relative group">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#CCCCCC] group-focus-within:text-[#E91E63] transition-colors" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          className="w-full pl-11 pr-4 py-3.5 bg-neutral-50 dark:bg-neutral-800/50 border border-[#E5E5E5] dark:border-neutral-700/50 rounded-2xl outline-none focus:ring-4 focus:ring-[#E91E63]/5 focus:border-[#E91E63] transition-all dark:text-white"
                          placeholder="name@company.com"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-[#999999] ml-1">Access Tier</label>
                      <div className="relative group">
                        <Shield className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#CCCCCC] group-focus-within:text-[#E91E63] transition-colors" />
                        <select
                          value={role}
                          onChange={e => setRole(e.target.value)}
                          className="w-full pl-11 pr-4 py-3.5 bg-neutral-50 dark:bg-neutral-800/50 border border-[#E5E5E5] dark:border-neutral-700/50 rounded-2xl outline-none focus:ring-4 focus:ring-[#E91E63]/5 focus:border-[#E91E63] transition-all dark:text-white appearance-none cursor-pointer"
                        >
                          <option value="Standard">Standard Operator</option>
                          <option value="Admin">System Administrator</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-[#999999] ml-1">Security Credential</label>
                    <div className="relative group">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#CCCCCC] group-focus-within:text-[#E91E63] transition-colors" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full pl-11 pr-4 py-3.5 bg-neutral-50 dark:bg-neutral-800/50 border border-[#E5E5E5] dark:border-neutral-700/50 rounded-2xl outline-none focus:ring-4 focus:ring-[#E91E63]/5 focus:border-[#E91E63] transition-all dark:text-white"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 py-4 px-6 rounded-2xl border border-[#E5E5E5] dark:border-neutral-700 text-[#666666] dark:text-neutral-400 font-bold text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all"
                  >
                    Abort
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-4 px-6 rounded-2xl bg-[#E91E63] text-white font-bold text-sm hover:bg-[#E91E63]/90 transition-all shadow-lg shadow-[#E91E63]/20 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {saving ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    Confirm Registration
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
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
              onClick={() => !saving && setShowDeleteConfirm(null)}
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
                  Confirm Revocation
                </h2>
                <p className="text-[#666666] dark:text-neutral-400 text-sm mb-8 leading-relaxed">
                  Permanently revoke access for <span className="font-bold text-[#333333] dark:text-white text-xs font-mono">"{showDeleteConfirm.name}"</span>?
                  <br />
                  <span className="mt-2 block text-[10px] font-mono uppercase tracking-widest text-[#FF5A5F]">This action is irreversible.</span>
                </p>

                <div className="flex w-full gap-4">
                  <button
                    disabled={saving}
                    onClick={() => setShowDeleteConfirm(null)}
                    className="flex-1 py-3.5 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-[#666666] dark:text-neutral-400 font-bold text-xs hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={saving}
                    onClick={executeDeleteUser}
                    className="flex-1 py-3.5 rounded-2xl bg-[#FF5A5F] text-white font-bold text-xs hover:bg-[#D81B60] hover:shadow-lg hover:shadow-[#FF5A5F]/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {saving ? (
                      <RefreshCcw className="w-4 h-4 animate-spin" />
                    ) : (
                      'Revoke Now'
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>    </motion.div>
  )
}
