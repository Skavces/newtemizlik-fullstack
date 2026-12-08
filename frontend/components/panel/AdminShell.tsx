'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { logout } from '@/lib/panelApi'
import { useToast } from './ToastProvider'

const NAV = [
  {
    label: 'GENEL',
    items: [
      { href: '/nt-panel', label: 'Ana sayfa', icon: 'home' },
      { href: '/nt-panel/analitik', label: 'Analitik', icon: 'chart' },
    ],
  },
  {
    label: 'YÖNETİM',
    items: [
      { href: '/nt-panel/blog', label: 'Blog', icon: 'file' },
      { href: '/nt-panel/sss', label: 'S.S.S.', icon: 'help' },
      { href: '/nt-panel/referanslar', label: 'Referanslar', icon: 'image' },
      { href: '/nt-panel/teklif-talepleri', label: 'Teklif talepleri', icon: 'inbox' },
      { href: '/nt-panel/chatbot', label: 'Chatbot', icon: 'chat' },
    ],
  },
  {
    label: 'SİSTEM',
    items: [
      { href: '/nt-panel/loglar', label: 'Loglar', icon: 'log' },
      { href: '/nt-panel/guvenlik', label: 'Güvenlik', icon: 'shield' },
    ],
  },
]

function PanelIcon({ name }: { name: string }) {
  return <span aria-hidden="true" className="p-icon" style={{ '--icon': `url(/panel/icons/${name}.svg)` } as CSSProperties} />
}

function Sidebar({
  activeHref,
  username,
  onNavigate,
  onLogout,
}: {
  activeHref?: string
  username: string
  onNavigate?: () => void
  onLogout: () => void
}) {
  return (
    <div className="p-sidebar">
      <Link href="/nt-panel" className="p-brand" onClick={onNavigate}>
        <Image src="/panel/logo-mark.webp" alt="" width={48} height={48} unoptimized priority />
        <span>
          <strong>New Temizlik</strong>
          <span>Yönetim paneli</span>
        </span>
      </Link>

      <nav className="p-sidebar-nav" aria-label="Yönetim paneli">
        {NAV.map((group) => (
          <div key={group.label} className="p-nav-group">
            <p>{group.label}</p>
            {group.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="p-nav-link"
                aria-current={activeHref === item.href ? 'page' : undefined}
                onClick={onNavigate}
              >
                <PanelIcon name={item.icon} />
                {item.label}
              </Link>
            ))}
          </div>
        ))}
      </nav>

      <div className="p-sidebar-footer">
        <a href="/" target="_blank" rel="noopener noreferrer" className="p-sidebar-action">
          <PanelIcon name="external" />
          Siteyi gör
        </a>
        <button type="button" onClick={onLogout} className="p-sidebar-action" aria-label={`Çıkış yap (${username})`}>
          <PanelIcon name="exit" />
          Çıkış yap
        </button>
      </div>
    </div>
  )
}

export default function AdminShell({ username, children }: { username: string; children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { showToast } = useToast()
  const [mobileOpen, setMobileOpen] = useState(false)
  const drawerRef = useRef<HTMLDialogElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const activeItem = NAV.flatMap((group) => group.items).find(({ href }) =>
    href === '/nt-panel' ? pathname === href : pathname.startsWith(href),
  )

  useEffect(() => {
    drawerRef.current?.close()
  }, [pathname])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)')
    const closeOnDesktop = () => {
      if (desktop.matches) drawerRef.current?.close()
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  async function handleLogout() {
    try {
      await logout()
    } catch {
      // panelFetch handles expired sessions.
    }
    router.push('/nt-panel/giris')
  }

  function closeDrawer() {
    drawerRef.current?.close()
  }

  return (
    <div className="p-shell">
      <aside className="p-desktop-sidebar">
        <Sidebar activeHref={activeItem?.href} username={username} onLogout={handleLogout} />
      </aside>

      <div className="p-workspace">
        <header className="p-topbar">
          <div className="p-mobile-brand">
            <button
              ref={toggleRef}
              type="button"
              className="p-menu-toggle"
              aria-label="Menüyü aç"
              aria-expanded={mobileOpen}
              aria-controls="panel-drawer"
              onClick={(event) => {
                event.currentTarget.focus()
                drawerRef.current?.showModal()
                setMobileOpen(true)
              }}
            >
              <span aria-hidden="true" />
            </button>
            <Link href="/nt-panel">
              <Image src="/panel/logo-mark.webp" alt="" width={32} height={32} unoptimized priority />
              New Temizlik
            </Link>
          </div>

          <nav className="p-breadcrumb" aria-label="Geçerli bölüm">
            <span>Yönetim</span>
            <span aria-hidden="true">/</span>
            <span aria-current="location">{activeItem?.label ?? 'Yönetim paneli'}</span>
          </nav>

          <a href="/" target="_blank" rel="noopener noreferrer" className="p-site-link" aria-label="newtemizlik.com">
            <span className="p-site-link-label">newtemizlik.com</span>
            <PanelIcon name="external-sm" />
          </a>
        </header>

        <div className="p-content-scroll">
          <main className="p-main">{children}</main>
        </div>
      </div>

      <dialog
        ref={drawerRef}
        id="panel-drawer"
        className="p-drawer"
        aria-label="Yönetim menüsü"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDrawer()
        }}
        onClose={(event) => {
          if (event.currentTarget.open) return
          setMobileOpen(false)
          toggleRef.current?.focus()
        }}
      >
        <button type="button" className="p-drawer-close" aria-label="Menüyü kapat" onClick={closeDrawer}>
          <span aria-hidden="true">×</span>
        </button>
        <Sidebar
          activeHref={activeItem?.href}
          username={username}
          onNavigate={closeDrawer}
          onLogout={() => {
            closeDrawer()
            void handleLogout()
            showToast('success', 'Çıkış yapıldı')
          }}
        />
      </dialog>
    </div>
  )
}
