'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { findServiceAnyState, SERVICE_CATEGORIES, type ServiceCategory } from '@/lib/services'
import { getQuoteAdminList, updateQuoteStatus, deleteQuoteRequest, type QuoteAdminListParams } from '@/lib/panelApi'
import { dayRangeToIso, formatDateTimeDot } from '@/lib/date'
import { formatStoredPhone } from '@/lib/phone'
import { applyPagedResult } from '@/lib/adminPaging'
import { useLatestFetch } from '@/lib/useLatestFetch'
import { STATUS_META } from '@/lib/quoteStatus'
import { useToast } from '@/components/panel/ToastProvider'
import { useConfirm } from '@/components/panel/ConfirmProvider'
import AdminPageHeader from '@/components/panel/AdminPageHeader'
import ActionArrow from '@/components/panel/ActionArrow'
import { AdminTable } from '@/components/panel/AdminTable'
import { AdminFilter } from '@/components/panel/AdminToolbar'
import RowMenu from '@/components/panel/RowMenu'
import AdminTabs from '@/components/panel/AdminTabs'
import AdminDateRange from '@/components/panel/AdminDateRange'
import AdminPager from '@/components/panel/AdminPager'
import type { QuoteAdminListResponse, QuoteRequest, QuoteStatus } from '@/types/api'

const STATUS_OPTIONS = Object.entries(STATUS_META) as [QuoteStatus, (typeof STATUS_META)[QuoteStatus]][]

const CATEGORY_TABS = [
  { id: 'all', label: 'Tüm hizmetler' },
  ...(Object.entries(SERVICE_CATEGORIES) as [ServiceCategory, { label: string }][]).map(([id, c]) => ({ id, label: c.label })),
]

// hizmet null = hizmet alanı eklenmeden önceki (yalnızca GES) formdan gelen kayıt
function serviceLabel(hizmet: string | null): string {
  if (!hizmet) return 'GES (hizmet belirtilmemiş)'
  return findServiceAnyState(hizmet)?.name ?? hizmet
}

function RequestRow({
  request,
  onStatusChange,
  onDelete,
  deleting,
}: {
  request: QuoteRequest
  onStatusChange: (id: string, status: QuoteStatus) => void
  onDelete: (id: string) => void
  deleting: boolean
}) {
  return (
    <>
      <div role="cell" className="p-quote-owner">
        <div className="p-quote-name">
          <span className="p-list-title">{request.adSoyad ?? '(anonimleştirildi)'}</span>
          <span className="p-admin-badge">{serviceLabel(request.hizmet)}</span>
        </div>
        <div className="p-quote-info p-muted-copy">
          {request.telefon && <a href={`tel:+${request.telefon}`}>{formatStoredPhone(request.telefon)}</a>}
          {request.ePosta && <span>{request.ePosta}</span>}
          {request.panelAdeti != null && <span>{request.panelAdeti} panel</span>}
          {request.sahaMegavati != null && <span>{Number(request.sahaMegavati)} MW</span>}
          {request.suUlasimi != null && <span>Su {request.suUlasimi ? 'Var' : 'Yok'}</span>}
          {request.metrekare != null && <span>~{request.metrekare} m²</span>}
          {request.lokasyon && <span>{request.lokasyon}</span>}
        </div>
      </div>
      <div role="cell" className="p-table-date">{formatDateTimeDot(request.createdAt)}</div>
      <div role="cell" className="p-quote-status">
        <select aria-label="Talep durumu" value={request.status} disabled={deleting}
          onChange={(event) => onStatusChange(request.id, event.target.value as QuoteStatus)}
          style={{ color: STATUS_META[request.status].color }}>
          {STATUS_OPTIONS.map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div role="cell" className="p-table-actions">
        <RowMenu onDelete={() => onDelete(request.id)} disabled={deleting} />
      </div>
    </>
  )
}

export default function TeklifTalepleriPage() {
  const [data, setData] = useState<QuoteAdminListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<string>('all')
  const [category, setCategory] = useState<string>('all')
  const [fromDay, setFromDay] = useState('')
  const [toDay, setToDay] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)
  const dataFetch = useLatestFetch()
  const { showToast } = useToast()
  const confirm = useConfirm()

  function query(): QuoteAdminListParams {
    return {
      page,
      status: status === 'all' ? undefined : (status as QuoteStatus),
      kategori: category === 'all' ? undefined : (category as ServiceCategory),
      ...dayRangeToIso(fromDay, toDay),
    }
  }

  useEffect(() => {
    const seq = dataFetch.next()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true)
    setFailed(false)
    getQuoteAdminList(query())
      .then((result) => {
        if (!dataFetch.isCurrent(seq)) return
        applyPagedResult(result.requests, result, setPage, setData)
      })
      .catch(() => { if (dataFetch.isCurrent(seq)) setFailed(true) })
      .finally(() => {
        if (!dataFetch.isCurrent(seq)) return
        setLoading(false)
        setDeletingId(null)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status, category, fromDay, toDay, refreshTick])

  function changeStatus(next: string | number) {
    setStatus(String(next))
    setPage(1)
  }

  function changeCategory(next: string | number) {
    setCategory(String(next))
    setPage(1)
  }

  function changeDates(nextFrom: string, nextTo: string) {
    setFromDay(nextFrom)
    setToDay(nextTo)
    setPage(1)
  }

  async function handleStatusChange(id: string, nextStatus: QuoteStatus) {
    setData((prev) =>
      prev ? { ...prev, requests: prev.requests.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)) } : prev,
    )
    try {
      await updateQuoteStatus(id, nextStatus)
    } catch {
      showToast('error', 'Durum güncellenemedi.')
    } finally {
      setRefreshTick((t) => t + 1)
    }
  }

  async function handleDelete(id: string) {
    const ok = await confirm({ title: 'Talebi sil', message: 'Bu talebi silmek istediğinize emin misiniz?', destructive: true })
    if (!ok) return
    setDeletingId(id)
    try {
      await deleteQuoteRequest(id)
      setRefreshTick((t) => t + 1)
      showToast('success', 'Talep silindi.')
    } catch {
      showToast('error', 'Silinemedi.')
      setDeletingId(null)
    }
  }

  const stats = data?.stats ?? { total: 0, new: 0, contacted: 0, won: 0, lost: 0 }
  const requests = data?.requests ?? []
  const filtered = status !== 'all' || category !== 'all' || !!fromDay || !!toDay

  function clearFilters() {
    setStatus('all')
    setCategory('all')
    changeDates('', '')
  }

  return (
    <div className="p-admin-list">
      <AdminPageHeader title="Teklif talepleri" description={`${stats.total} talep · İletişim formundan gelenler.`} actions={
        <a href="/iletisim" target="_blank" rel="noopener noreferrer" className="p-button">
          İletişim sayfasını gör <ActionArrow direction="up-right" />
        </a>
      } />

      <div className="p-admin-filters">
        <AdminTabs label="Talep durumuna göre filtrele" value={status} onChange={changeStatus} items={[
          { id: 'all', label: `Tüm talepler · ${stats.total}` },
          ...STATUS_OPTIONS.map(([id, { label }]) => ({ id, label: `${label} · ${stats[id]}` })),
        ]} />
        <AdminFilter name="category" label="Hizmet kategorisi" value={category} onChange={changeCategory}>
          {CATEGORY_TABS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </AdminFilter>
        <AdminDateRange from={fromDay} to={toDay} onChange={changeDates} />
      </div>

      {failed && <div className="p-admin-retry">
        <p className="p-login-error" role="alert">Teklif talepleri yüklenemedi.</p>
        <button type="button" className="p-button" onClick={() => setRefreshTick((tick) => tick + 1)}>Tekrar dene</button>
      </div>}

      <AdminTable kind="quote" columns={['Talep sahibi', 'Tarih', 'Durum', 'İşlemler']} items={requests}
        renderCells={(request) => (
          <RequestRow request={request} onStatusChange={handleStatusChange} onDelete={handleDelete} deleting={deletingId === request.id} />
        )}
        summary={data && <AdminPager {...data} noun="talebin" onChange={setPage} disabled={loading} />}
        empty={loading ? <p role="status">Yükleniyor…</p> : failed ? null : stats.total === 0 ? (
          <div className="p-quote-empty">
            <Image src="/panel/icons/inbox-empty.svg" alt="" width={48} height={48} unoptimized />
            <h2>Henüz teklif talebi yok</h2>
            <p>İletişim formundan gelen yeni talepler burada listelenecek.</p>
            <a href="/iletisim" target="_blank" rel="noopener noreferrer" className="p-button">
              İletişim formunu görüntüle <ActionArrow direction="up-right" />
            </a>
            {filtered && <button type="button" className="p-button" onClick={clearFilters}>Filtreleri temizle</button>}
          </div>
        ) : (
          <>
            <p>Filtreyle eşleşen talep yok.</p>
            <button type="button" className="p-button" onClick={clearFilters}>Filtreleri temizle</button>
          </>
        )} />

      <div className="p-quote-footnote p-muted-copy">
        <strong>Talepler</strong>
        <p>Yeni başvuruları bu ekrandan inceleyip yönetebilirsiniz.</p>
      </div>
    </div>
  )
}
