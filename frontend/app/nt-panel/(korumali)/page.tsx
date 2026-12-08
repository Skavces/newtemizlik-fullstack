'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import AdminPageHeader from '@/components/panel/AdminPageHeader'
import {
  get2faStatus,
  getAllBlogPostsAdmin,
  getAllFaqsAdmin,
  getAllReferencesAdmin,
  getLogAdminList,
  getQuoteAdminList,
} from '@/lib/panelApi'

interface DashboardData {
  blogCount: number
  faqCount: number
  referenceCount: number
  pendingQuotes: number
  errors24h: number
}

const metrics = [
  { key: 'blogCount', label: 'Blog yazısı' },
  { key: 'faqCount', label: 'S.S.S.' },
  { key: 'referenceCount', label: 'Referans' },
  { key: 'pendingQuotes', label: 'Bekleyen teklif' },
  { key: 'errors24h', label: 'Son 24 saatte hata' },
] as const

const quickActions = [
  { title: 'Yeni blog yazısı', description: 'Yeni içerik ekleyin ve yayınlayın.', label: 'Yazı oluştur', href: '/nt-panel/blog/yeni' },
  { title: 'Yeni referans', description: 'Birlikte çalıştığınız firmayı ekleyin.', label: 'Referans ekle', href: '/nt-panel/referanslar/yeni' },
  { title: 'Teklif talepleri', description: 'İletişim formundan gelenleri yönetin.', label: 'Taleplere git', href: '/nt-panel/teklif-talepleri' },
]

const contentLinks = [
  { label: 'Blog yazıları', key: 'blogCount', unit: 'yazı', href: '/nt-panel/blog' },
  { label: 'Sıkça sorulan sorular', key: 'faqCount', unit: 'soru', href: '/nt-panel/sss' },
  { label: 'Referanslar', key: 'referenceCount', unit: 'firma', href: '/nt-panel/referanslar' },
] as const

function ActionArrow({ direction = 'right' }: { direction?: 'right' | 'up-right' }) {
  return (
    <svg
      aria-hidden="true"
      className="p-action-arrow"
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={direction === 'up-right' ? 'M3 9l6-6M4 3h5v5' : 'M1.5 6h9M7 2.5 10.5 6 7 9.5'} />
    </svg>
  )
}

function getGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Günaydın'
  if (hour >= 12 && hour < 18) return 'İyi günler'
  return 'İyi akşamlar'
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [statsFailed, setStatsFailed] = useState(false)
  const [twoFaEnabled, setTwoFaEnabled] = useState<boolean | null>(null)
  const [greeting, setGreeting] = useState('Hoş geldiniz')
  const [dateLabel, setDateLabel] = useState('')

  useEffect(() => {
    const now = new Date()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGreeting(getGreeting(now.getHours()))
    setDateLabel(now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))
  }, [])

  useEffect(() => {
    let active = true

    Promise.all([
      getAllBlogPostsAdmin(),
      getAllFaqsAdmin(),
      getAllReferencesAdmin(),
      getQuoteAdminList(),
      getLogAdminList(),
    ]).then(([posts, faqs, references, quotes, logs]) => {
      if (!active) return
      setData({
        blogCount: posts.length,
        faqCount: faqs.length,
        referenceCount: references.length,
        pendingQuotes: quotes.stats.new,
        errors24h: logs.stats.errors24h,
      })
    }).catch(() => {
      if (active) setStatsFailed(true)
    })

    get2faStatus().then(({ enabled }) => {
      if (active) setTwoFaEnabled(enabled)
    }).catch(() => {
      // The security card keeps its settings link when the status is unavailable.
    })

    return () => { active = false }
  }, [])

  let quoteSummary = statsFailed ? 'Teklif özeti yüklenemedi.' : 'Teklif özeti yükleniyor…'
  if (data) {
    quoteSummary = data.pendingQuotes
      ? `${data.pendingQuotes} bekleyen teklif talebiniz var.`
      : 'Bekleyen teklif talebiniz bulunmuyor.'
  }

  return (
    <div className="p-dashboard">
      <AdminPageHeader
        title="Ana sayfa"
        description="Sitenizdeki içeriklerin ve taleplerin özeti."
        actions={
          <a className="p-button" href="/" target="_blank" rel="noopener noreferrer">
            <span>Siteyi gör</span>
            <ActionArrow direction="up-right" />
          </a>
        }
      />

      <section className="p-card p-daily-summary" aria-label="Günlük özet">
        <h2>{greeting}</h2>
        <p className="p-muted-copy">New Temizlik Hizmetleri{dateLabel && ` · ${dateLabel}`}</p>
        <div className="p-summary-row">
          <p role="status">{quoteSummary}</p>
          <Link className="p-button" href="/nt-panel/teklif-talepleri">
            <span>Talepleri görüntüle</span>
            <ActionArrow />
          </Link>
        </div>
      </section>

      <div className="p-metrics">
        {metrics.map(({ key, label }) => (
          <div key={key} className="p-card p-metric">
            <span>{label}</span>
            <strong>{data?.[key] ?? '—'}</strong>
          </div>
        ))}
      </div>

      <section className="p-quick-actions" aria-labelledby="panel-quick-actions">
        <h2 id="panel-quick-actions">Hızlı işlemler</h2>
        <div className="p-quick-grid">
          {quickActions.map(({ title, description, label, href }) => (
            <Link key={href} href={href} className="p-card p-quick-card">
              <h3>{title}</h3>
              <p className="p-muted-copy">{description}</p>
              <span className="p-text-link">
                <span>{label}</span>
                <ActionArrow />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="p-dashboard-bottom">
        <section className="p-card p-detail-card">
          <h2>İçerik yönetimi</h2>
          <ul className="p-content-links">
            {contentLinks.map(({ label, key, unit, href }) => (
              <li key={href}>
                <Link href={href}>
                  <span>{label}</span>
                  {data && <span className="p-muted-copy">{data[key]} {unit}</span>}
                  <ActionArrow />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="p-card p-detail-card">
          <h2>Hesap güvenliği</h2>
          {twoFaEnabled !== null && (
            <>
              <p className={`p-security-status${twoFaEnabled ? ' p-security-status-enabled' : ''}`}>
                {twoFaEnabled ? 'İki faktörlü doğrulama etkin' : 'İki faktörlü doğrulama devre dışı'}
              </p>
              <p className="p-muted-copy">
                {twoFaEnabled ? 'Hesabınız ek bir güvenlik katmanıyla korunuyor.' : 'Hesabınıza ek bir güvenlik katmanı ekleyin.'}
              </p>
            </>
          )}
          <Link className="p-button" href="/nt-panel/guvenlik">
            <span>Güvenlik ayarlarına git</span>
            <ActionArrow />
          </Link>
        </section>
      </div>
    </div>
  )
}
