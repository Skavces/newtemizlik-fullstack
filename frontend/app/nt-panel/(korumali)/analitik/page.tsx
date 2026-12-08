'use client'

import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { getDashStats, getDashPageviews, getDashPages, getDashMetrics } from '@/lib/panelApi'
import { dayRangeToEpoch } from '@/lib/date'
import { useLatestFetch } from '@/lib/useLatestFetch'
import AdminPageHeader from '@/components/panel/AdminPageHeader'
import ActionArrow from '@/components/panel/ActionArrow'
import { AdminFilter } from '@/components/panel/AdminToolbar'
import AdminDateRange from '@/components/panel/AdminDateRange'
import AdminStatCard from '@/components/panel/AdminStatCard'
import AreaChart from '@/components/panel/AreaChart'
import MetricBars from '@/components/panel/MetricBars'
import type { UmamiStats, UmamiPageviews, UmamiMetric, DashUnit } from '@/types/api'

const RANGE_OPTIONS = [
  { id: 'today', label: 'Bugün' },
  { id: '7d', label: '7 gün' },
  { id: '30d', label: '30 gün' },
  { id: 'custom', label: 'Özel' },
]

function startOfDaysAgo(daysAgo: number): number {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - daysAgo)
  return d.getTime()
}

interface ResolvedRange {
  startAt: number
  endAt: number
  unit: DashUnit
}

function resolveRange(rangeId: string, fromDay: string, toDay: string): ResolvedRange | null {
  switch (rangeId) {
    case 'today':
      return { startAt: startOfDaysAgo(0), endAt: Date.now(), unit: 'hour' }
    case '7d':
      return { startAt: startOfDaysAgo(6), endAt: Date.now(), unit: 'day' }
    case '30d':
      return { startAt: startOfDaysAgo(29), endAt: Date.now(), unit: 'day' }
    case 'custom': {
      const { startAt, endAt } = dayRangeToEpoch(fromDay, toDay)
      return startAt !== undefined && endAt !== undefined && startAt <= endAt ? { startAt, endAt, unit: 'day' } : null
    }
    default:
      return null
  }
}

interface AnalitikData {
  range: ResolvedRange
  stats: UmamiStats
  pageviews: UmamiPageviews
  pages: UmamiMetric[]
  referrers: UmamiMetric[]
  devices: UmamiMetric[]
  browsers: UmamiMetric[]
  os: UmamiMetric[]
  countries: UmamiMetric[]
}

function formatDuration(totalSeconds: number, visits: number): string {
  if (!visits) return '0 dk'
  return `${Math.round(totalSeconds / visits / 60).toLocaleString('tr-TR')} dk`
}

function formatDayLabel(x: string): string {
  const d = new Date(x)
  return isNaN(d.getTime()) ? x : d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' })
}

function formatHourLabel(x: string): string {
  const d = new Date(x)
  return isNaN(d.getTime()) ? x : d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
}

export default function AnalitikPage() {
  const [rangeId, setRangeId] = useState('7d')
  const [fromDay, setFromDay] = useState('')
  const [toDay, setToDay] = useState('')
  const [data, setData] = useState<AnalitikData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshTick, setRefreshTick] = useState(0)
  const dataFetch = useLatestFetch()

  const { next, isCurrent } = dataFetch
  const [failed, setFailed] = useState(false)
  const needsDates = rangeId === 'custom' && (!fromDay || !toDay || fromDay > toDay)

  useEffect(() => {
    const seq = next()
    const range = resolveRange(rangeId, fromDay, toDay)
    if (!range) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false)
      return
    }
    setFailed(false)
    setLoading(true)
    const base = { startAt: range.startAt, endAt: range.endAt }
    Promise.all([
      getDashStats(base),
      getDashPageviews({ ...base, unit: range.unit }),
      getDashPages(base),
      getDashMetrics({ ...base, type: 'referrer' }),
      getDashMetrics({ ...base, type: 'device' }),
      getDashMetrics({ ...base, type: 'browser' }),
      getDashMetrics({ ...base, type: 'os' }),
      getDashMetrics({ ...base, type: 'country' }),
    ])
      .then(([stats, pageviews, pages, referrers, devices, browsers, os, countries]) => {
        if (!isCurrent(seq)) return
        setData({ range, stats, pageviews, pages, referrers, devices, browsers, os, countries })
      })
      .catch(() => {
        if (!isCurrent(seq)) return
        setData(null)
        setFailed(true)
      })
      .finally(() => {
        if (!isCurrent(seq)) return
        setLoading(false)
      })
  }, [rangeId, fromDay, toDay, refreshTick, next, isCurrent])

  // UMAMI_WEBSITE_ID boşken backend /dash/stats'ı {} döner (hiç anahtar yok);
  // gerçekten bağlıysa Umami sıfır trafikte bile tüm alanları {value:0,...}
  // ile döndürür — bu yüzden "anahtar var mı" bağlantı sinyali olarak güvenilir.
  const connected = data !== null && Object.keys(data.stats).length > 0
  const stats = data?.stats ?? {}
  const visits = stats.visits?.value ?? 0

  return (
    <div className="p-admin-list">
      <AdminPageHeader title="Analitik" description="Site ziyaretçi istatistikleri · Umami" actions={
        <>
          <AdminFilter name="range" label="İstatistik aralığı" value={rangeId} onChange={setRangeId}>
            {RANGE_OPTIONS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </AdminFilter>
          {rangeId === 'custom' && (
            <AdminDateRange from={fromDay} to={toDay} onChange={(from, to) => { setFromDay(from); setToDay(to) }} />
          )}
          <button type="button" onClick={() => setRefreshTick((tick) => tick + 1)}
            disabled={loading || needsDates} className="p-button" aria-label="Yenile" title="Yenile">
            <RefreshCw size={15} aria-hidden="true" className={loading ? 'motion-safe:animate-spin' : ''} />
          </button>
          {process.env.NEXT_PUBLIC_UMAMI_URL && (
            <a href={process.env.NEXT_PUBLIC_UMAMI_URL} target="_blank" rel="noopener noreferrer" className="p-button">
              Umami’de aç <ActionArrow direction="up-right" />
            </a>
          )}
        </>
      } />

      {needsDates && <p className="p-card p-list-empty">Başlangıç ve bitiş tarihi seç.</p>}
      {!needsDates && loading && !data && <p className="p-list-empty" role="status">Yükleniyor…</p>}
      {!needsDates && failed && <p className="p-login-error" role="alert">Analitik verileri yüklenemedi.</p>}
      {!needsDates && !loading && !failed && !connected && (
        <div className="p-card p-list-empty">
          <p>Umami henüz bağlı değil.</p>
          <p className="p-muted-copy">Backend&apos;de UMAMI_WEBSITE_ID ayarlanmadan veri gelmez.</p>
        </div>
      )}

      {!needsDates && connected && data && (
        <>
          <div className="p-metrics">
            <AdminStatCard label="Sayfa görüntüleme" value={stats.pageviews?.value ?? 0} change={stats.pageviews?.change} />
            <AdminStatCard label="Tekil ziyaretçi" value={stats.visitors?.value ?? 0} change={stats.visitors?.change} />
            <AdminStatCard label="Oturum" value={visits} change={stats.visits?.change} />
            <AdminStatCard label="Çıkma oranı" value={visits ? `%${Math.round(((stats.bounces?.value ?? 0) / visits) * 100).toLocaleString('tr-TR')}` : '%0'} />
            <AdminStatCard label="Ortalama süre" value={formatDuration(stats.totaltime?.value ?? 0, visits)} />
          </div>

          <section className="p-card p-trend">
            <div className="p-section-heading">
              <h2>Ziyaret trendi</h2>
              <p className="p-muted-copy">{new Intl.DateTimeFormat('tr-TR', {
                day: 'numeric', month: 'long', year: 'numeric',
              }).formatRange(data.range.startAt, data.range.endAt)}</p>
            </div>
            {data.pageviews.pageviews?.length || data.pageviews.sessions?.length ? (
              <AreaChart
                series={[
                  { label: 'Sayfa görüntüleme', color: 'var(--p-primary)', points: data.pageviews.pageviews ?? [] },
                  { label: 'Oturum', color: 'var(--p-chart-secondary)', points: data.pageviews.sessions ?? [] },
                ]}
                formatX={data.range.unit === 'hour' ? formatHourLabel : formatDayLabel}
              />
            ) : (
              <p className="p-list-empty">Bu aralıkta veri yok.</p>
            )}
          </section>

          <div className="p-distributions">
            <MetricBars title="En çok görüntülenen sayfalar" items={data.pages} emptyText="Sayfa verisi yok" />
            <MetricBars title="Trafik kaynakları" items={data.referrers} emptyText="Kaynak verisi yok" />
          </div>
          <div className="p-distributions p-distributions-four">
            <MetricBars title="Cihazlar" items={data.devices} emptyText="Cihaz verisi yok" max={6} />
            <MetricBars title="Tarayıcılar" items={data.browsers} emptyText="Tarayıcı verisi yok" max={6} />
            <MetricBars title="İşletim sistemi" items={data.os} emptyText="İşletim sistemi verisi yok" max={6} />
            <MetricBars title="Ülkeler" items={data.countries} emptyText="Ülke verisi yok" max={6} />
          </div>
        </>
      )}
    </div>
  )
}
