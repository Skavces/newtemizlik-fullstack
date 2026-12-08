import type { QuoteStatus } from '@/types/api'

// Teklif tablosundaki durum seçenekleri ve filtre etiketleri.
export const STATUS_META: Record<QuoteStatus, { label: string; color: string }> = {
  new: { label: 'Yeni', color: 'var(--p-warning-text)' },
  contacted: { label: 'İletişime geçildi', color: 'var(--p-primary)' },
  won: { label: 'Kazanıldı', color: 'var(--p-success)' },
  lost: { label: 'Kaybedildi', color: 'var(--p-muted)' },
}
