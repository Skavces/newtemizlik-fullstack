'use client'

import { useState, type PointerEvent } from 'react'
import type { UmamiMetric } from '@/types/api'

interface AreaChartProps {
  series: { label: string; color: string; points: UmamiMetric[] }[]
  formatX: (x: string) => string
}

const WIDTH = 600
const HEIGHT = 212
const TOP = 20
const BASE = 190

export default function AreaChart({ series, formatX }: AreaChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const axis = series.reduce<UmamiMetric[]>((longest, { points }) => points.length > longest.length ? points : longest, [])
  const length = axis.length
  if (!length) return null

  const hoverIndex = activeIndex === null ? null : Math.min(activeIndex, length - 1)
  const max = Math.max(1, ...series.flatMap(({ points }) => points.map(({ y }) => y)))
  const step = WIDTH / Math.max(1, length - 1)
  const hoverX = hoverIndex === null ? 0 : (hoverIndex * step / WIDTH) * 100
  const ticks = length <= 7 ? axis.map((_, index) => index) : [0, Math.floor((length - 1) / 2), length - 1]

  function linePath(points: UmamiMetric[]) {
    const yAt = (value: number) => BASE - value / max * (BASE - TOP - 10)
    const coords = points.map(({ y }, index) => `${index * step},${yAt(y)}`)
    if (points.length === 1) coords.push(`${WIDTH},${yAt(points[0].y)}`)
    return coords.length ? `M${coords.join(' L')}` : ''
  }

  function move(event: PointerEvent<SVGRectElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) * WIDTH / rect.width
    setActiveIndex(Math.max(0, Math.min(length - 1, Math.round(x / step))))
  }

  return (
    <div className="p-trend-chart">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
        {[20, 70, 120, 170].map((y) => (
          <line key={y} x2={WIDTH} y1={y} y2={y} stroke="var(--p-chart-grid)" vectorEffect="non-scaling-stroke" />
        ))}
        {series.map(({ label, points, color }, index) => (
          <path key={label} d={linePath(points)} fill="none" stroke={color}
            strokeWidth={index === 0 ? 2.5 : 2} vectorEffect="non-scaling-stroke" />
        ))}
        {hoverIndex !== null && (
          <line x1={hoverIndex * step} x2={hoverIndex * step} y2={HEIGHT}
            stroke="var(--p-border)" vectorEffect="non-scaling-stroke" />
        )}
        <rect width={WIDTH} height={HEIGHT} fill="transparent" onPointerMove={move} onPointerLeave={() => setActiveIndex(null)} />
      </svg>

      {hoverIndex !== null && (
        <div className="p-chart-tooltip" aria-hidden="true" style={{
          left: `${hoverX}%`,
          transform: `translateX(${hoverX < 25 ? '0%' : hoverX > 75 ? '-100%' : '-50%'})`,
        }}>
          <p>{formatX(axis[hoverIndex].x)}</p>
          {series.map(({ label, color, points }) => (
            <p key={label}>
              <span className="p-chart-swatch" style={{ backgroundColor: color }} aria-hidden="true" />
              {label}: {points[hoverIndex]?.y.toLocaleString('tr-TR') ?? '—'}
            </p>
          ))}
        </div>
      )}

      <div className="p-chart-ticks" aria-hidden="true">
        {ticks.map((index) => <span key={index}>{formatX(axis[index].x)}</span>)}
      </div>
      <ul className="p-chart-legend">
        {series.map(({ label, color }) => (
          <li key={label}>
            <span className="p-chart-swatch" style={{ backgroundColor: color }} aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
      <ul className="sr-only">
        {axis.map(({ x }, index) => (
          <li key={index}>{formatX(x)} {series.map(({ label, points }) => (
            <span key={label}>{label} {points[index]?.y.toLocaleString('tr-TR') ?? '—'} </span>
          ))}</li>
        ))}
      </ul>
    </div>
  )
}
