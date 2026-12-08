'use client'

import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import ActionArrow from '@/components/panel/ActionArrow'
import AdminPageHeader from '@/components/panel/AdminPageHeader'
import { AdminTable } from '@/components/panel/AdminTable'
import RowMenu from '@/components/panel/RowMenu'
import {
  getChatLeadAdminList,
  deleteChatLead,
  getChatRatingAdminList,
  deleteChatRating,
  getChatFunnel,
} from '@/lib/panelApi'
import { dayRangeToIso, formatDateTimeDot } from '@/lib/date'
import { applyPagedResult } from '@/lib/adminPaging'
import { useLatestFetch } from '@/lib/useLatestFetch'
import { useToast } from '@/components/panel/ToastProvider'
import { useConfirm } from '@/components/panel/ConfirmProvider'
import AdminStatCard from '@/components/panel/AdminStatCard'
import AdminTabs from '@/components/panel/AdminTabs'
import AdminDateRange from '@/components/panel/AdminDateRange'
import AdminPager from '@/components/panel/AdminPager'
import type { ChatFunnel, ChatLead, ChatLeadAdminListResponse, ChatLeadStatus, ChatMessage, ChatRating, ChatRatingAdminListResponse } from '@/types/api'

function Stars({ value }: { value: number }) {
  return (
    <span className="p-rating-stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} size={12} fill={star <= value ? 'currentColor' : 'none'} />
      ))}
    </span>
  )
}

function RatingValue({ value }: { value: number }) {
  return (
    <span className="p-rating-value">
      <Stars value={value} />
      <span className="sr-only">5 üzerinden {value}</span>
      <span aria-hidden="true">{value}/5</span>
    </span>
  )
}

function Transcript({ conversation, columns }: { conversation: ChatMessage[]; columns: number }) {
  return (
    <div role="row" className="p-chat-transcript">
      <div role="cell" aria-colspan={columns}>
        {conversation.map((message, index) => (
          <div key={index} className="p-chat-bubble" data-user={message.role === 'user'}>
            <span className="sr-only">{message.role === 'user' ? 'Ziyaretçi: ' : 'Asistan: '}</span>
            {message.content}
          </div>
        ))}
      </div>
    </div>
  )
}

function toggleExpanded(ids: ReadonlySet<string>, id: string) {
  const next = new Set(ids)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

function percent(part: number | undefined, whole: number | undefined): string {
  if (!whole) return '—'
  return `%${Math.round(((part ?? 0) / whole) * 100)}`
}

function FunnelSection() {
  const [days, setDays] = useState<7 | 30>(30)
  const [funnel, setFunnel] = useState<{ days: 7 | 30; data: ChatFunnel | null } | null>(null)

  useEffect(() => {
    let ignore = false
    getChatFunnel(days)
      .then((data) => { if (!ignore) setFunnel({ days, data }) })
      .catch(() => { if (!ignore) setFunnel({ days, data: null }) })
    return () => { ignore = true }
  }, [days])

  const current = funnel?.days === days ? funnel.data : null
  const steps = [
    { label: 'Chat açılma', value: current?.opened, rate: null },
    { label: 'Mesaj yazan', value: current?.messaged, rate: percent(current?.messaged, current?.opened) },
    { label: 'WhatsApp’a geçen', value: current?.whatsapp, rate: percent(current?.whatsapp, current?.messaged) },
    { label: 'Değerlendiren', value: current?.rated, rate: percent(current?.rated, current?.messaged) },
  ]

  return (
    <section className="p-card p-funnel">
      <div className="p-section-heading">
        <h2>Dönüşüm hunisi</h2>
        <AdminTabs label="Dönüşüm aralığı" items={[{ id: 7, label: '7 gün' }, { id: 30, label: '30 gün' }]}
          value={days} onChange={setDays} />
      </div>
      <div className="p-funnel-steps" aria-busy={funnel?.days !== days}>
        {steps.map(({ label, value, rate }, index) => (
          <div key={label} className="p-funnel-step">
            {index > 0 && <ActionArrow size={16} />}
            <div>
              <strong>{value?.toLocaleString('tr-TR') ?? '—'}</strong>
              <p>{label}</p>
              {rate !== null && <small>Dönüşüm {rate}</small>}
            </div>
          </div>
        ))}
      </div>
      <p className="p-funnel-note">Son {days} gün · Açılma sayacı, özelliğin yayına alındığı tarihten itibaren toplanır.</p>
    </section>
  )
}

function LeadsSection({
  data, onDelete, deletingId, onPageChange, status, fromDay, toDay, onStatusChange, onDatesChange, loading,
}: {
  data: ChatLeadAdminListResponse
  onDelete: (id: string) => void
  deletingId: string | null
  onPageChange: (page: number) => void
  status: string
  fromDay: string
  toDay: string
  onStatusChange: (id: string) => void
  onDatesChange: (from: string, to: string) => void
  loading: boolean
}) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())
  const { stats, leads } = data

  function toggle(lead: ChatLead) {
    if (lead.conversation?.length) setExpanded((ids) => toggleExpanded(ids, lead.id))
  }

  if (stats.total === 0) {
    return (
      <div className="p-card p-list-empty">
        <p>Henüz potansiyel talep yok.</p>
        <p className="p-muted-copy">Ziyaretçi chatbot&apos;ta 2+ mesaj yazınca burada görünür.</p>
      </div>
    )
  }

  return (
    <>
      <div className="p-metrics p-metrics-chat">
        <AdminStatCard label="Toplam talep" value={stats.total} />
        <AdminStatCard label="WhatsApp’a geçen" value={stats.whatsapp} />
        <AdminStatCard label="Geçmeyen" value={stats.active} />
      </div>
      <div className="p-admin-filters p-admin-filters-spread">
        <AdminTabs label="Görüşme durumuna göre filtrele" value={status} onChange={onStatusChange} items={[
          { id: 'all', label: `Tümü · ${stats.total}` },
          { id: 'active', label: `Geçmeyen · ${stats.active}` },
          { id: 'whatsapp', label: `WhatsApp’a geçen · ${stats.whatsapp}` },
        ]} />
        <AdminDateRange from={fromDay} to={toDay} onChange={onDatesChange} />
      </div>
      <AdminTable kind="chat" columns={['Görüşme durumu', 'Mesaj', 'Değerlendirme', 'Tarih', 'İşlemler']} items={leads}
        onRowClick={toggle}
        renderCells={(lead) => {
          const whatsapp = lead.status === 'whatsapp'
          const label = whatsapp ? 'WhatsApp’a geçti' : 'WhatsApp’a geçmedi'
          return (
            <>
              <div role="cell" className="p-chat-main p-chat-status" data-whatsapp={whatsapp}>
                {lead.conversation?.length ? (
                  <button type="button" aria-expanded={expanded.has(lead.id)} onClick={() => toggle(lead)}>{label}</button>
                ) : label}
              </div>
              <div role="cell" className="p-chat-count">{lead.messageCount} mesaj</div>
              <div role="cell" className="p-chat-rating">{lead.rating == null ? '—' : <RatingValue value={lead.rating} />}</div>
              <div role="cell" className="p-table-date">{formatDateTimeDot(lead.updatedAt)}</div>
              <div role="cell" className="p-table-actions">
                <RowMenu onDelete={() => onDelete(lead.id)} disabled={deletingId === lead.id} />
              </div>
            </>
          )
        }}
        renderDetail={(lead) => expanded.has(lead.id) && lead.conversation?.length ? (
          <Transcript conversation={lead.conversation} columns={5} />
        ) : null}
        summary={<AdminPager {...data} noun="görüşmenin" onChange={onPageChange} disabled={loading} />}
        empty={<p role="status">{loading ? 'Yükleniyor…' : 'Filtreyle eşleşen talep yok.'}</p>} />
    </>
  )
}

function RatingsSection({ data, onDelete, deletingId, onPageChange, loading }: {
  data: ChatRatingAdminListResponse
  onDelete: (id: string) => void
  deletingId: string | null
  onPageChange: (page: number) => void
  loading: boolean
}) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())
  const { stats, ratings } = data
  const maxCount = Math.max(1, ...Object.values(stats.counts))

  function toggle(rating: ChatRating) {
    if (rating.conversation?.length) setExpanded((ids) => toggleExpanded(ids, rating.id))
  }

  if (stats.total === 0) {
    return <div className="p-card p-list-empty"><p>Henüz değerlendirme yok.</p></div>
  }

  return (
    <>
      <div className="p-distributions p-rating-summary">
        <div className="p-card p-rating-average">
          <strong>{stats.average.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</strong>
          <Stars value={Math.round(stats.average)} />
          <p className="p-muted-copy">ortalama puan</p>
        </div>
        <ul className="p-card p-rating-distribution" aria-label="Puan dağılımı">
          {([5, 4, 3, 2, 1] as const).map((star) => (
            <li key={star}>
              <span>{star}<span className="sr-only"> yıldız</span></span>
              <Star size={12} fill="currentColor" aria-hidden="true" />
              <span className="p-rating-track" aria-hidden="true">
                <span style={{ width: `${stats.counts[star] / maxCount * 100}%` }} />
              </span>
              <span>{stats.counts[star]}</span>
            </li>
          ))}
        </ul>
      </div>
      <AdminTable kind="rating" columns={['Değerlendirme', 'Mesaj', 'Tarih', 'İşlemler']} items={ratings}
        onRowClick={toggle}
        renderCells={(rating) => (
          <>
            <div role="cell" className="p-chat-main">
              {rating.conversation?.length ? (
                <button type="button" aria-expanded={expanded.has(rating.id)} onClick={() => toggle(rating)}>
                  <RatingValue value={rating.rating} />
                </button>
              ) : <RatingValue value={rating.rating} />}
            </div>
            <div role="cell" className="p-chat-count">{rating.messageCount} mesaj</div>
            <div role="cell" className="p-table-date">{formatDateTimeDot(rating.createdAt)}</div>
            <div role="cell" className="p-table-actions">
              <RowMenu onDelete={() => onDelete(rating.id)} disabled={deletingId === rating.id} />
            </div>
          </>
        )}
        renderDetail={(rating) => expanded.has(rating.id) && rating.conversation?.length ? (
          <Transcript conversation={rating.conversation} columns={4} />
        ) : null}
        summary={<AdminPager {...data} noun="değerlendirmenin" onChange={onPageChange} disabled={loading} />}
        empty={<p role="status">{loading ? 'Yükleniyor…' : 'Henüz değerlendirme yok.'}</p>} />
    </>
  )
}

export default function ChatbotPage() {
  const [tab, setTab] = useState<'leads' | 'ratings'>('leads')

  const [leadData, setLeadData] = useState<ChatLeadAdminListResponse | null>(null)
  const [leadsLoading, setLeadsLoading] = useState(true)
  const [leadDeletingId, setLeadDeletingId] = useState<string | null>(null)
  const [leadPage, setLeadPage] = useState(1)
  const [leadStatus, setLeadStatus] = useState('all')
  const [leadFromDay, setLeadFromDay] = useState('')
  const [leadToDay, setLeadToDay] = useState('')
  const [leadRefreshTick, setLeadRefreshTick] = useState(0)
  const leadFetch = useLatestFetch()

  const [ratingData, setRatingData] = useState<ChatRatingAdminListResponse | null>(null)
  const [ratingsLoading, setRatingsLoading] = useState(true)
  const [ratingDeletingId, setRatingDeletingId] = useState<string | null>(null)
  const [ratingPage, setRatingPage] = useState(1)
  const [ratingRefreshTick, setRatingRefreshTick] = useState(0)
  const ratingFetch = useLatestFetch()

  const { showToast } = useToast()
  const confirm = useConfirm()
  const [leadsFailed, setLeadsFailed] = useState(false)
  const [ratingsFailed, setRatingsFailed] = useState(false)

  useEffect(() => {
    const seq = leadFetch.next()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLeadsLoading(true)
    setLeadsFailed(false)
    getChatLeadAdminList({
      page: leadPage,
      status: leadStatus === 'all' ? undefined : (leadStatus as ChatLeadStatus),
      ...dayRangeToIso(leadFromDay, leadToDay),
    })
      .then((result) => {
        if (!leadFetch.isCurrent(seq)) return
        applyPagedResult(result.leads, result, setLeadPage, setLeadData)
      })
      .catch(() => { if (leadFetch.isCurrent(seq)) setLeadsFailed(true) })
      .finally(() => {
        if (!leadFetch.isCurrent(seq)) return
        setLeadsLoading(false)
        setLeadDeletingId(null)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadPage, leadStatus, leadFromDay, leadToDay, leadRefreshTick])

  useEffect(() => {
    const seq = ratingFetch.next()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRatingsLoading(true)
    setRatingsFailed(false)
    getChatRatingAdminList(ratingPage)
      .then((result) => {
        if (!ratingFetch.isCurrent(seq)) return
        applyPagedResult(result.ratings, result, setRatingPage, setRatingData)
      })
      .catch(() => { if (ratingFetch.isCurrent(seq)) setRatingsFailed(true) })
      .finally(() => {
        if (!ratingFetch.isCurrent(seq)) return
        setRatingsLoading(false)
        setRatingDeletingId(null)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ratingPage, ratingRefreshTick])

  function changeLeadStatus(next: string) {
    setLeadStatus(next)
    setLeadPage(1)
  }

  function changeLeadDates(nextFrom: string, nextTo: string) {
    setLeadFromDay(nextFrom)
    setLeadToDay(nextTo)
    setLeadPage(1)
  }

  async function handleDeleteLead(id: string) {
    const ok = await confirm({ title: 'Talebi sil', message: 'Bu talebi silmek istediğinize emin misiniz?', destructive: true })
    if (!ok) return
    setLeadDeletingId(id)
    try {
      await deleteChatLead(id)
      setLeadRefreshTick((t) => t + 1)
      showToast('success', 'Talep silindi.')
    } catch {
      showToast('error', 'Silinemedi.')
      setLeadDeletingId(null)
    }
  }

  async function handleDeleteRating(id: string) {
    const ok = await confirm({ title: 'Değerlendirmeyi sil', message: 'Bu değerlendirmeyi silmek istediğinize emin misiniz?', destructive: true })
    if (!ok) return
    setRatingDeletingId(id)
    try {
      await deleteChatRating(id)
      setRatingRefreshTick((t) => t + 1)
      showToast('success', 'Değerlendirme silindi.')
    } catch {
      showToast('error', 'Silinemedi.')
      setRatingDeletingId(null)
    }
  }

  const loading = tab === 'leads' ? leadsLoading : ratingsLoading
  const failed = tab === 'leads' ? leadsFailed : ratingsFailed
  const activeData = tab === 'leads' ? leadData : ratingData

  function retry() {
    const refresh = tab === 'leads' ? setLeadRefreshTick : setRatingRefreshTick
    refresh((tick) => tick + 1)
  }

  return (
    <div className="p-admin-list">
      <AdminPageHeader title="Chatbot"
        description={`${leadData?.stats.total ?? 0} talep · ${ratingData?.stats.total ?? 0} değerlendirme`}
        actions={<AdminTabs label="Chatbot listesi"
          items={[
            { id: 'leads', label: 'Potansiyel talepler' },
            { id: 'ratings', label: `Değerlendirmeler · ${ratingData?.stats.total ?? 0}` },
          ]}
          value={tab} onChange={setTab} />}
      />

      <FunnelSection />

      {failed && <div className="p-admin-retry">
        <p className="p-login-error" role="alert">Liste yüklenemedi.</p>
        <button type="button" className="p-button" onClick={retry}>Tekrar dene</button>
      </div>}
      {loading && !activeData && <p className="p-list-empty" role="status">Yükleniyor…</p>}
      {tab === 'leads' && leadData && (
        <LeadsSection
          data={leadData}
          onDelete={handleDeleteLead}
          deletingId={leadDeletingId}
          onPageChange={setLeadPage}
          status={leadStatus}
          fromDay={leadFromDay}
          toDay={leadToDay}
          onStatusChange={changeLeadStatus}
          onDatesChange={changeLeadDates}
          loading={leadsLoading}
        />
      )}
      {tab === 'ratings' && ratingData && (
        <RatingsSection
          data={ratingData}
          onDelete={handleDeleteRating}
          deletingId={ratingDeletingId}
          onPageChange={setRatingPage}
          loading={ratingsLoading}
        />
      )}
    </div>
  )
}
