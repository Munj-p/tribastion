import { Plus, MoreVertical, ShieldCheck, Shield, Trash2, User, Key, Mail, Calendar, Hash } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'

export default function UserTable({ users, fetchUsers, onDeleteUser }) {
  const { token } = useAuth()
  const [menuOpen, setMenuOpen] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const menuRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(null)
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])

  const handleDeleteUser = (e, user) => {
    e.stopPropagation();
    if (onDeleteUser) onDeleteUser(user);
  }

  return (
    <div className="bg-white dark:bg-neutral-900 border border-[#E5E5E5] dark:border-neutral-800 rounded-[2rem] overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F9F9F9] dark:bg-neutral-800/50">
              <th className="py-5 px-8 text-[11px] font-bold uppercase tracking-widest text-[#999999] border-b border-[#E5E5E5] dark:border-neutral-800">Operator Identity</th>
              <th className="py-5 px-6 text-[11px] font-bold uppercase tracking-widest text-[#999999] border-b border-[#E5E5E5] dark:border-neutral-800">Communication Path</th>
              <th className="py-5 px-6 text-[11px] font-bold uppercase tracking-widest text-[#999999] border-b border-[#E5E5E5] dark:border-neutral-800">Access Tier</th>
              <th className="py-5 px-6 text-[11px] font-bold uppercase tracking-widest text-[#999999] border-b border-[#E5E5E5] dark:border-neutral-800">Onboarded</th>
              <th className="py-5 px-8 text-right text-[11px] font-bold uppercase tracking-widest text-[#999999] border-b border-[#E5E5E5] dark:border-neutral-800">Control</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E5] dark:divide-neutral-800/50">
            <AnimatePresence mode='popLayout'>
              {users.map((user, i) => (
                <motion.tr
                  key={user.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.03 }}
                  className="group hover:bg-neutral-50 dark:hover:bg-neutral-800/30 transition-all"
                >
                  <td className="py-4 px-8">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${user.role === 'Admin' ? 'bg-[#E91E63]/10 text-[#E91E63]' : 'bg-[#00C896]/10 text-[#00C896]'}`}>
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-[#333333] dark:text-neutral-200">{user.name}</div>
                        <div className="text-[10px] text-[#999999] dark:text-neutral-500 font-mono">UID: {String(user.id).padStart(4, '0')}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-sm text-[#333333] dark:text-neutral-400 font-mono">
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 opacity-40" />
                      {user.email}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-tight ${user.role === 'Admin'
                      ? 'bg-[#E91E63]/10 text-[#E91E63] border border-[#E91E63]/20'
                      : 'bg-[#00C896]/10 text-[#00C896] border border-[#00C896]/20'
                      }`}>
                      {user.role === 'Admin' ? <ShieldCheck className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                      {user.role}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-xs text-[#666666] dark:text-neutral-500 font-mono">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 opacity-40" />
                      {new Date(user.created_at).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="py-4 px-8 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {user.role === 'Standard' && (
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={(e) => handleDeleteUser(e, user)}
                          className="p-2 rounded-xl bg-white dark:bg-neutral-800 border border-[#E5E5E5] dark:border-neutral-700 text-[#999999] hover:text-[#FF5A5F] hover:border-[#FF5A5F]/30 transition-all shadow-sm"
                          title="Revoke Access"
                          type="button"
                        >
                          <Trash2 className="w-4 h-4" />
                        </motion.button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </div>
  )
}
