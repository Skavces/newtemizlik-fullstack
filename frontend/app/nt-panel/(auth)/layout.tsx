import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { getSessionUsername } from '@/lib/panelSession'

export default async function AuthPanelLayout({ children }: { children: ReactNode }) {
  const username = await getSessionUsername()
  if (username) redirect('/nt-panel')

  return children
}
