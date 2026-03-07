import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const { login, user } = useAuth()
  const navigate = useNavigate()

  const handleMouseMove = (e) => {
    setMousePos({ x: e.clientX, y: e.clientY })
  }

  // Auto-redirect if already logged in or after successful login hook fires
  useEffect(() => {
    if (user) {
      if (user.role === 'admin') navigate('/admin/dashboard')
      else navigate('/user/upload')
    }
  }, [user, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    const result = await login(email, password)
    if (!result || !result.success) {
      setError('Invalid credentials. Please try again.')
    }
    setIsLoading(false)
  }

  return (
    <div
      className="min-h-screen bg-[#F0F2F5] flex items-center justify-center relative overflow-hidden"
      onMouseMove={handleMouseMove}
    >
      {/* Subtle Animated Background Elements */}
      <div className="absolute inset-0 w-full h-full opacity-60">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-[#E91E63]/20 rounded-full blur-[100px] mix-blend-multiply animate-pulse" style={{ animationDuration: '6s' }} />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-[#4EA3FA]/20 rounded-full blur-[120px] mix-blend-multiply animate-pulse" style={{ animationDuration: '8s' }} />
      </div>

      {/* Base Grid Pattern Overlay */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0,0,0,1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,0,0,1) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px'
        }}
      />

      {/* Interactive Hover Grid Overlay */}
      <div
        className="absolute inset-0 opacity-30 pointer-events-none transition-opacity duration-300"
        style={{
          backgroundImage: `
            linear-gradient(rgba(233,30,99,1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(233,30,99,1) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
          maskImage: `radial-gradient(250px circle at ${mousePos.x}px ${mousePos.y}px, black 0%, transparent 100%)`,
          WebkitMaskImage: `radial-gradient(250px circle at ${mousePos.x}px ${mousePos.y}px, black 0%, transparent 100%)`
        }}
      />

      {/* Clean Glassmorphic Login Container */}
      <div className="relative z-10 w-full max-w-md mx-4 drop-shadow-2xl">
        <div className="bg-white/70 backdrop-blur-xl border border-white/50 rounded-2xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300">

          {/* Header */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 rounded-xl bg-white shadow-sm border border-[#E5E5E5] flex items-center justify-center mb-4 relative overflow-hidden group">
              <div className="absolute inset-0 bg-[#E91E63]/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
              <Shield className="w-8 h-8 text-[#E91E63] relative z-10" />
            </div>
            <h1 className="font-mono font-bold text-2xl text-[#1A1A1A] tracking-tight">PII SafeGuard</h1>
            <p className="text-[#666666] text-sm mt-2 text-center">
              Automated Identity Detection & Secure Sanitization
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#666666] uppercase tracking-wider">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
                className="w-full px-4 py-3 bg-white/80 border border-[#E5E5E5] rounded-xl text-[#333333] placeholder-[#999999] focus:border-[#E91E63] focus:outline-none focus:ring-2 focus:ring-[#E91E63]/20 transition-all duration-200 shadow-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#666666] uppercase tracking-wider">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-4 py-3 bg-white/80 border border-[#E5E5E5] rounded-xl text-[#333333] placeholder-[#999999] focus:border-[#E91E63] focus:outline-none focus:ring-2 focus:ring-[#E91E63]/20 transition-all duration-200 shadow-sm"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-[#FF5A5F]/10 border border-[#FF5A5F]/20 text-[#D81B60] text-sm font-medium animate-in slide-in-from-top-2 duration-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-3.5 rounded-xl font-semibold flex items-center justify-center transition-all duration-200 relative overflow-hidden
                ${isLoading
                  ? 'bg-[#E5E5E5] text-[#999999] cursor-not-allowed'
                  : 'bg-[#E91E63] text-white hover:bg-[#D81B60] hover:shadow-lg hover:shadow-[#E91E63]/30 active:scale-[0.98]'
                }
              `}
            >
              <span className="relative z-10">{isLoading ? 'Authenticating...' : 'Sign In'}</span>
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-[#E5E5E5]/50 flex justify-center">
            <p className="text-xs text-[#999999]">
              Secure Login
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
