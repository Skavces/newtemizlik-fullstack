import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { getSessionUsername } from '@/lib/panelSession'
import { ToastProvider } from '@/components/panel/ToastProvider'
import { ConfirmProvider } from '@/components/panel/ConfirmProvider'
import AdminShell from '@/components/panel/AdminShell'

export default async function ProtectedPanelLayout({ children }: { children: ReactNode }) {
  const username = await getSessionUsername()
  if (!username) redirect('/nt-panel/giris')

  return (
    <ToastProvider>
      <ConfirmProvider>
        <AdminShell username={username}>{children}</AdminShell>
      </ConfirmProvider>
    </ToastProvider>
  )
}
