'use client'

import { useEffect, useRef, useState } from 'react'
import AdminPageHeader from '@/components/panel/AdminPageHeader'
import { AdminTable } from '@/components/panel/AdminTable'
import RowMenu from '@/components/panel/RowMenu'
import { useToast } from '@/components/panel/ToastProvider'
import { applyPagedResult } from '@/lib/adminPaging'
import { getLogAdminList, type LogAdminListParams } from '@/lib/panelApi'
import { dayRangeToIso, formatDateTime, formatDateTimeDot } from '@/lib/date'
import AdminPager from '@/components/panel/AdminPager'
import AdminDateRange from '@/components/panel/AdminDateRange'
import AdminStatCard from '@/components/panel/AdminStatCard'
import AdminTabs from '@/components/panel/AdminTabs'
import type { AppLog, LogAdminListResponse, LogLevel } from '@/types/api'

// backend/src/logs/uploads-cleanup gibi servislerin LOG_RETENTION_INTERVAL
// sabitiyle senkron tutulmalı (30 gün) — API bu değeri döndürmüyor.
const LOG_RETENTION_DAYS = 30

function logToText(log: AppLog): string {
  const level = log.level === 'error' ? 'HATA' : 'UYARI'
  const context = log.context ? ` [${log.context}]` : ''
  return `${formatDateTime(log.createdAt)} [${level}]${context} ${log.message}`
}

function LogCells({ log, onCopy }: { log: AppLog; onCopy: () => void }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <>
      <div role="cell" className="p-log-level">
        <span className="p-admin-badge" data-tone={log.level === 'error' ? 'error' : 'warning'}>
          {log.level === 'error' ? 'HATA' : 'UYARI'}
        </span>
      </div>
      <div role="cell" className="p-log-content">
        <button type="button" className="p-log-message" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {log.message}
        </button>
        {log.context && <p className="p-log-context">[{log.context}]</p>}
      </div>
      <div role="cell" className="p-table-date">{formatDateTimeDot(log.createdAt)}</div>
      <div role="cell" className="p-table-actions">
        <RowMenu label="Kaydı kopyala" danger={false} disabled={false} onDelete={onCopy} />
      </div>
    </>
  )
}

export default function LoglarPage() {
  const [data, setData] = useState<LogAdminListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [level, setLevel] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [fromDay, setFromDay] = useState('')
  const [toDay, setToDay] = useState('')
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const { showToast } = useToast()

  useEffect(() => () => clearTimeout(copyTimer.current), [])

  useEffect(() => {
    let ignore = false
    // Filtre/sayfa değişince yeniden true'ya çekilmesi kasıtlı — ilk mount'ta
    // zaten true olan state'i sonraki her bağımlılık değişiminde tazeler.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true)
    setFailed(false)
    const params: LogAdminListParams = {
      level: level === 'all' ? undefined : (level as LogLevel),
      page,
      ...dayRangeToIso(fromDay, toDay),
    }
    getLogAdminList(params)
      .then((result) => { if (!ignore) applyPagedResult(result.logs, result, setPage, setData) })
      .catch(() => { if (!ignore) setFailed(true) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [level, page, fromDay, toDay, retry])

  function changeLevel(next: string | number) {
    setLevel(String(next))
    setPage(1)
  }

  function changeDates(nextFrom: string, nextTo: string) {
    setFromDay(nextFrom)
    setToDay(nextTo)
    setPage(1)
  }

  const stats = data?.stats ?? { total: 0, errors24h: 0, warns24h: 0 }
  const logs = data?.logs ?? []

  async function copyPage() {
    try {
      await navigator.clipboard.writeText(logs.map(logToText).join('\n'))
      clearTimeout(copyTimer.current)
      setCopied(true)
      copyTimer.current = setTimeout(() => setCopied(false), 1500)
    } catch {
      // Pano erişimi yoksa sessiz kal.
    }
  }

  async function copyLog(log: AppLog) {
    try {
      await navigator.clipboard.writeText(logToText(log))
      showToast('success', 'Kayıt kopyalandı')
    } catch {
      // Pano erişimi yoksa sessiz kal.
    }
  }

  return (
    <div className="p-admin-list">
      <AdminPageHeader title="Loglar" description={`Backend hata ve uyarıları · ${LOG_RETENTION_DAYS} gün saklanır`} actions={
        logs.length > 0 && <button type="button" className="p-button" onClick={copyPage}>
          <span aria-live="polite">{copied ? 'Kopyalandı' : 'Sayfayı kopyala'}</span>
        </button>
      } />

      <div className="p-metrics p-metrics-log">
        <AdminStatCard label="Toplam kayıt" value={stats.total} />
        <AdminStatCard label="Son 24 saatte hata" value={stats.errors24h} />
        <AdminStatCard label="Son 24 saatte uyarı" value={stats.warns24h} />
      </div>
      <div className="p-admin-filters p-admin-filters-spread">
        <AdminTabs label="Log seviyesine göre filtrele"
          items={[{ id: 'all', label: 'Tümü' }, { id: 'error', label: 'Hata' }, { id: 'warn', label: 'Uyarı' }]}
          value={level} onChange={changeLevel} />
        <AdminDateRange from={fromDay} to={toDay} onChange={changeDates} />
      </div>

      {failed && <div className="p-admin-retry">
        <p className="p-login-error" role="alert">Loglar yüklenemedi.</p>
        <button type="button" className="p-button" onClick={() => setRetry((tick) => tick + 1)}>Tekrar dene</button>
      </div>}
      <AdminTable kind="log" columns={['Seviye', 'Mesaj', 'Tarih ve saat', 'İşlemler']} items={logs}
        renderCells={(log) => <LogCells log={log} onCopy={() => void copyLog(log)} />}
        summary={data && <AdminPager {...data} noun="kaydın" onChange={setPage} disabled={loading} />}
        empty={loading ? <p role="status">Yükleniyor…</p> : failed ? null : level !== 'all' || fromDay || toDay ? (
          <p>Filtreyle eşleşen kayıt yok.</p>
        ) : (
          <>
            <p>Kayıt yok — her şey yolunda görünüyor.</p>
            <p className="p-muted-copy">Backend&apos;de hata veya uyarı oluşunca burada görünür.</p>
          </>
        )} />
    </div>
  )
}
