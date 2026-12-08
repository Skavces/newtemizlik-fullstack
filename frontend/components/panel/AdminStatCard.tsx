import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

interface AdminStatCardProps {
  label: string
  value: string | number
  change?: number
  lowerIsBetter?: boolean
}

export default function AdminStatCard({ label, value, change = 0, lowerIsBetter = false }: AdminStatCardProps) {
  const rising = change > 0
  const good = rising !== lowerIsBetter
  const Arrow = rising ? ArrowUpRight : ArrowDownRight

  return (
    <div className="p-card p-metric">
      <p>{label}</p>
      <div className="p-metric-value">
        <strong>{typeof value === 'number' ? value.toLocaleString('tr-TR') : value}</strong>
        {Number.isFinite(change) && change !== 0 && (
          <span className="p-metric-change" data-good={good}>
            <Arrow size={11} aria-hidden="true" />
            <span className="sr-only">{rising ? 'Artış' : 'Azalış'} </span>
            %{Math.abs(change).toLocaleString('tr-TR')}
          </span>
        )}
      </div>
    </div>
  )
}
