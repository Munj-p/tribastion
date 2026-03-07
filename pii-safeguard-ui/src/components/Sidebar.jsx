import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Upload,
  FileText,
  Shield,
  Users,
  ClipboardList,
  LogOut
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const adminNav = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/upload', icon: Upload, label: 'Upload' },
  { to: '/admin/files', icon: FileText, label: 'Files' },
  { to: '/admin/audit', icon: ClipboardList, label: 'Audit Log' },
  { to: '/admin/users', icon: Users, label: 'Users' }
]

const userNav = [
  { to: '/user/upload', icon: Upload, label: 'Upload' },
  { to: '/user/files', icon: FileText, label: 'Files' }
]

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth()
  const navItems = user?.role === 'admin' ? adminNav : userNav

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-[260px] bg-[#F9F9F9] dark:bg-neutral-900 border-r border-[#E5E5E5] dark:border-neutral-800 flex flex-col transition-transform duration-300 ease-out lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="p-6 border-b border-[#E5E5E5] dark:border-neutral-800 flex items-center justify-center">
          <div className="flex items-center gap-3">
            <div className="relative w-9 h-9 flex items-center justify-center">
              <div className="absolute inset-0 bg-gradient-to-tr from-[#E91E63] to-[#FF8A65] rounded-xl transform -rotate-6 opacity-90 shadow-lg shadow-[#E91E63]/30"></div>
              <div className="absolute inset-0 bg-white/20 dark:bg-black/20 rounded-xl backdrop-blur-sm border border-white/30 dark:border-white/10"></div>
              <Shield className="w-5 h-5 text-white relative z-10 drop-shadow-md" strokeWidth={2.5} />
            </div>
            <span className="font-mono font-bold text-xl tracking-tight text-[#333333] dark:text-white">
              SafeGuard
            </span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => onClose?.()}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium ${isActive
                  ? 'bg-[#E91E63]/10 dark:bg-[#E91E63]/20 text-[#E91E63] dark:text-[#F48FB1] border border-[#E91E63]/20 dark:border-[#E91E63]/30 shadow-sm'
                  : 'text-[#666666] dark:text-neutral-400 hover:bg-[#E5E5E5] dark:hover:bg-neutral-800 hover:text-[#333333] dark:hover:text-white border border-transparent'
                }`
              }
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Keeping logout at the bottom as secondary fallback or removing it? Let's keep it for mobile convenience */}
        <div className="p-4 border-t border-[#E5E5E5] dark:border-neutral-800">
          <button
            onClick={logout}
            className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl text-[#666666] dark:text-neutral-400 hover:bg-[#FF5A5F]/10 dark:hover:bg-[#FF5A5F]/20 hover:text-[#FF5A5F] dark:hover:text-[#FF8A8F] transition-colors font-medium"
          >
            <LogOut className="w-5 h-5" />
            <span>Secure Logout</span>
          </button>
        </div>
      </aside>
    </>
  )
}
