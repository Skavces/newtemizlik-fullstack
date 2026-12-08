import { cookies } from 'next/headers'
import { API_URL } from '@/lib/api'
import type { AuthMe } from '@/types/api'

// Sunucu tarafındaki fetch, gelen oturum çerezini otomatik olarak iletmez.
export async function getSessionUsername(): Promise<string | null> {
  const token = (await cookies()).get('admin_token')?.value
  if (!token) return null

  try {
    const res = await fetch(`${API_URL}/auth/me`, {
      headers: { cookie: `admin_token=${token}` },
      cache: 'no-store',
    })
    if (!res.ok) return null
    const data = (await res.json()) as AuthMe
    return data.username
  } catch {
    return null
  }
}
