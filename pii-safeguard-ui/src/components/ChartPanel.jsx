import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'
import { useAuth } from '../context/AuthContext'

export default function ChartPanel({ data, title }) {
  const { theme } = useAuth()
  const isDark = theme === 'dark'

  return (
    <div className="bg-[#FFFFFF] dark:bg-neutral-900 rounded-2xl border border-[#E5E5E5] dark:border-neutral-800 p-6 shadow-sm">
      <h3 className="font-mono font-semibold text-[#333333] dark:text-neutral-100 mb-5">{title}</h3>
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={65}
            outerRadius={95}
            paddingAngle={3}
            dataKey="value"
            nameKey="name"
            stroke={isDark ? '#171717' : '#FFFFFF'}
            strokeWidth={2}
          >
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={entry.color || '#E91E63'} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: isDark ? '#262626' : '#FFFFFF',
              border: isDark ? '1px solid #404040' : '1px solid #E5E5E5',
              borderRadius: '12px',
              color: isDark ? '#F5F5F5' : '#333333',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
            itemStyle={{ color: isDark ? '#F5F5F5' : '#333333' }}
          />
          <Legend
            formatter={(value) => <span className="text-[#666666] dark:text-neutral-400 text-sm font-medium ml-1">{value}</span>}
            iconType="circle"
            wrapperStyle={{ paddingTop: '20px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
