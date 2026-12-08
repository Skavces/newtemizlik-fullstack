import { X } from 'lucide-react'

interface AdminDateRangeProps {
  from: string
  to: string
  onChange: (from: string, to: string) => void
}

// Native date inputs use YYYY-MM-DD. The caller converts local day boundaries for the API.
export default function AdminDateRange({ from, to, onChange }: AdminDateRangeProps) {
  return (
    <div className="p-date-range" role="group" aria-label="Tarih aralığı">
      <input type="date" aria-label="Başlangıç tarihi" value={from} max={to || undefined}
        onChange={(event) => onChange(event.target.value, to)} />
      <span aria-hidden="true">—</span>
      <input type="date" aria-label="Bitiş tarihi" value={to} min={from || undefined}
        onChange={(event) => onChange(from, event.target.value)} />
      {(from || to) && (
        <button type="button" onClick={() => onChange('', '')} aria-label="Tarih filtresini temizle">
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
