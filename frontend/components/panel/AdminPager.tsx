import { PAGE_SIZE } from '@/lib/adminPaging'

interface AdminPagerProps {
  page: number
  pageCount: number
  total: number
  noun: 'talebin' | 'görüşmenin' | 'değerlendirmenin' | 'kaydın'
  onChange: (page: number) => void
  disabled?: boolean
}

export default function AdminPager({ page, pageCount, total, noun, onChange, disabled }: AdminPagerProps) {
  if (!total || page > pageCount) return null

  const multiple = pageCount > 1
  const first = (page - 1) * PAGE_SIZE + 1
  const last = Math.min(page * PAGE_SIZE, total)

  return (
    <div className="p-admin-pager">
      <p role="status">
        {multiple ? `${total} kayıttan ${first}–${last} gösteriliyor` : `${total} ${noun} tamamı gösteriliyor`}
      </p>
      {multiple && (
        <div className="p-admin-pager-buttons">
          <button type="button" className="p-button" aria-label="Önceki sayfa"
            disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>Önceki</button>
          <button type="button" className="p-button" aria-label="Sonraki sayfa"
            disabled={disabled || page >= pageCount} onClick={() => onChange(page + 1)}>Sonraki</button>
        </div>
      )}
    </div>
  )
}
