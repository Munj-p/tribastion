import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Menu, Moon, Sun, Bell, LogOut, User as UserIcon } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function TopNavbar({ onMenuClick }) {
  const { user, theme, toggleTheme, logout } = useAuth()
  const [profileOpen, setProfileOpen] = useState(false)
  const [hasNewLogins, setHasNewLogins] = useState(false)
  const navigate = useNavigate()
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (user?.role === 'admin') {
      const checkAudit = async () => {
        try {
          const res = await fetch('https://localhost:8000/audit', {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
          })
          if (res.ok) {
            const data = await res.json()
            // Check if there are any recent logins by other users
            const otherLogins = data.filter(log => log.action === 'login' && log.user_email !== user.email)
            if (otherLogins.length > 0) {
              setHasNewLogins(true)
            }
          }
        } catch (e) { }
      }
      checkAudit()
      const interval = setInterval(checkAudit, 30000)
      return () => clearInterval(interval)
    }
  }, [user])

  const handleBellClick = () => {
    if (user?.role === 'admin') {
      setHasNewLogins(false)
      navigate('/admin/audit')
    }
  }

  const handleLogoutClick = () => {
    setProfileOpen(false)
    logout()
  }

  return (
    <header className="h-16 bg-[#F9F9F9] dark:bg-neutral-900 border-b border-[#E5E5E5] dark:border-neutral-800 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30 transition-colors duration-200">
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 rounded-lg text-[#666666] dark:text-neutral-400 hover:bg-[#E5E5E5] dark:hover:bg-neutral-800 hover:text-[#333333] dark:hover:text-white transition-colors"
      >
        <Menu className="w-6 h-6" />
      </button>

      <div className="flex-1" />

      <div className="flex items-center gap-3">
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-[#666666] dark:text-neutral-400 hover:bg-[#E5E5E5] dark:hover:bg-neutral-800 hover:text-[#333333] dark:hover:text-white transition-colors"
          title="Toggle Dark Mode"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        {/* Notification Bell */}
        {user?.role === 'admin' && (
          <button
            onClick={handleBellClick}
            className="p-2 rounded-lg text-[#666666] dark:text-neutral-400 hover:bg-[#E5E5E5] dark:hover:bg-neutral-800 hover:text-[#333333] dark:hover:text-white relative transition-colors"
            title="Audit Log Notifications"
          >
            <Bell className="w-5 h-5" />
            {hasNewLogins && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-[#E91E63] border-2 border-[#F9F9F9] dark:border-neutral-900 rounded-full animate-pulse" />
            )}
          </button>
        )}

        {/* Profile Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-3 pl-3 border-l border-[#E5E5E5] dark:border-neutral-800 focus:outline-none hover:opacity-80 transition-opacity"
          >
            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${user?.role === 'admin' ? 'bg-[#E91E63]/20 text-[#E91E63] dark:bg-[#E91E63]/30 dark:text-[#F48FB1]' : 'bg-[#4EA3FA]/20 text-[#4EA3FA] dark:bg-[#4EA3FA]/30 dark:text-[#90CAF9]'}`}>
              {user?.name?.[0]?.toUpperCase() || <UserIcon className="w-4 h-4" />}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-sm font-semibold text-[#333333] dark:text-neutral-100 leading-tight">{user?.name || 'User'}</p>
              <p className="text-xs text-[#666666] dark:text-neutral-400 capitalize">{user?.role || 'Guest'}</p>
            </div>
          </button>

          {/* Dropdown Menu */}
          {profileOpen && (
            <div className="absolute right-0 mt-3 w-48 bg-white dark:bg-neutral-800 rounded-xl shadow-lg border border-[#E5E5E5] dark:border-neutral-700 py-1 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-3 border-b border-[#E5E5E5] dark:border-neutral-700 sm:hidden">
                <p className="text-sm font-semibold text-[#333333] dark:text-white truncate">{user?.name}</p>
                <p className="text-xs text-[#666666] dark:text-neutral-400 capitalize truncate">{user?.email}</p>
              </div>
              <button
                onClick={handleLogoutClick}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-[#FF5A5F] hover:bg-[#FF5A5F]/10 dark:hover:bg-neutral-700 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
