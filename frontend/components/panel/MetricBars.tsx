import type { UmamiMetric } from '@/types/api'

interface MetricBarsProps {
  title: string
  items: UmamiMetric[]
  emptyText: string
  max?: number
}

export default function MetricBars({ title, items, emptyText, max = 8 }: MetricBarsProps) {
  return (
    <section className="p-card p-distribution">
      <h2>{title}</h2>
      {items.length === 0 ? (
        <p className="p-muted-copy">{emptyText}</p>
      ) : (
        <dl>
          {items.slice(0, max).map((row, index) => (
            <div key={`${row.x}-${index}`}>
              <dt title={row.x || undefined}>{row.x || 'Doğrudan'}</dt>
              <dd>{row.y.toLocaleString('tr-TR')}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
