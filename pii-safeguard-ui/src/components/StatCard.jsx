export default function StatCard({ icon: Icon, label, value, trend }) {
  return (
    <div className="bg-[#FFFFFF] dark:bg-neutral-900 rounded-2xl border border-[#E5E5E5] dark:border-neutral-800 p-6 hover:border-[#E91E63]/40 dark:hover:border-[#E91E63]/60 transition-all duration-300 group shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-[#666666] dark:text-neutral-400 mb-2">{label}</p>
          <p className="text-3xl font-mono font-bold text-[#333333] dark:text-white group-hover:text-[#E91E63] dark:group-hover:text-[#F48FB1] transition-colors">
            {value}
          </p>
          {trend && (
            <p className={`text-xs mt-2 font-medium ${trend > 0 ? 'text-[#00C896]' : 'text-[#FF5A5F]'}`}>
              {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% vs last week
            </p>
          )}
        </div>
        <div className="w-12 h-12 rounded-xl bg-[#E91E63]/10 dark:bg-[#E91E63]/20 flex items-center justify-center text-[#E91E63] dark:text-[#F48FB1] group-hover:scale-110 transition-transform duration-300">
          {Icon && <Icon className="w-6 h-6" />}
        </div>
      </div>
    </div>
  )
}
