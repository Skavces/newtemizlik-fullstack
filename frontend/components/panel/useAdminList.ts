import { useEffect, useMemo, useRef, useState } from 'react'
import type { AdminListStatus } from '@/lib/panelApi'
import { useDndReorder } from '@/lib/useDndReorder'
import type { FaqScope } from '@/types/api'
import { useConfirm } from './ConfirmProvider'
import { useToast } from './ToastProvider'

type ListParams = { search?: string; status?: AdminListStatus; scope?: FaqScope }

export function useAdminList<T extends { id: string; published: boolean; scope?: FaqScope }>({
  load,
  reorder,
  remove,
  matchesSearch,
  completeSearch = false,
}: {
  load: (params?: ListParams) => Promise<T[]>
  reorder: (ids: string[]) => Promise<void>
  remove: (id: string) => Promise<void>
  matchesSearch: (item: T, search: string) => boolean
  completeSearch?: boolean
}) {
  const [allItems, setAllItems] = useState<T[] | null>(null)
  const [result, setResult] = useState<{ items: T[]; search: string; status: string; scope: string } | null>(null)
  const [revision, setRevision] = useState(0)
  const [loadState, setLoadState] = useState<{ revision: number; ok: boolean } | null>(null)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState<AdminListStatus | ''>('')
  const [scope, setScope] = useState<FaqScope | ''>('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const removedIds = useRef(new Set<string>())
  const { showToast } = useToast()
  const confirm = useConfirm()
  const term = search.trim()
  const requestedSearch = term ? debouncedSearch : ''
  const filtered = Boolean(term || status || scope)
  const { handleDragEnd } = useDndReorder(allItems ?? [], setAllItems, reorder, setSaving, () =>
    showToast('error', 'Sıralama kaydedilemedi.'),
  )

  useEffect(() => {
    let current = true
    load()
      .then((items) => {
        if (!current) return
        setAllItems(items.filter(({ id }) => !removedIds.current.has(id)))
        setLoadState({ revision, ok: true })
      })
      .catch(() => {
        if (!current) return
        setLoadState({ revision, ok: false })
        showToast('error', 'Liste yüklenemedi.')
      })
    return () => { current = false }
  }, [load, revision, showToast])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(term), term ? 250 : 0)
    return () => window.clearTimeout(timer)
  }, [term])

  useEffect(() => {
    if (!filtered || term !== requestedSearch) return
    let current = true
    load({ search: term || undefined, status: status || undefined, scope: scope || undefined })
      .then((items) => {
        if (current) setResult({
          items: items.filter(({ id }) => !removedIds.current.has(id)),
          search: term, status, scope,
        })
      })
      .catch(() => {
        if (current) showToast('error', 'Liste yüklenemedi.')
      })
    return () => { current = false }
  }, [requestedSearch, filtered, load, revision, scope, showToast, status, term])

  const items = useMemo(() => {
    if (!filtered || !result) return allItems ?? []
    let candidates = result.items
    if (completeSearch && result.search && allItems) {
      // The Blog endpoint can omit matches in the article body.
      const ordered = new Map(allItems.map((item) => [item.id, item]))
      for (const item of result.items) ordered.set(item.id, item)
      candidates = [...ordered.values()]
    }
    // Older endpoints may return the full list even with query parameters.
    return candidates.filter((item) =>
      (!result.status || item.published === (result.status === 'published')) &&
      (!result.scope || item.scope === result.scope) &&
      (!result.search || matchesSearch(item, result.search)),
    )
  }, [allItems, completeSearch, filtered, matchesSearch, result])

  async function deleteItem(id: string, title: string, message: string, success: string) {
    if (saving || deleting) return
    setDeleting(true)
    try {
      if (!await confirm({ title, message, destructive: true })) return
      await remove(id)
      removedIds.current.add(id)
      setAllItems((items) => items?.filter((item) => item.id !== id) ?? null)
      setResult((result) => result && { ...result, items: result.items.filter((item) => item.id !== id) })
      showToast('success', success)
    } catch {
      showToast('error', 'Silinemedi.')
    } finally {
      setDeleting(false)
    }
  }

  return {
    items,
    total: allItems?.length,
    loading: allItems === null && loadState?.revision !== revision,
    loadFailed: allItems === null && (!filtered || result === null) && loadState?.revision === revision && !loadState.ok,
    saving,
    deleting,
    canReorder: !filtered && !saving && !deleting && loadState?.revision === revision && loadState.ok,
    handleDragEnd,
    deleteItem,
    search,
    setSearch: (value: string) => {
      setSearch(value)
      if (!value.trim() && !status && !scope) setResult(null)
    },
    status,
    setStatus: (value: AdminListStatus | '') => {
      setStatus(value)
      if (!term && !value && !scope) setResult(null)
    },
    scope,
    setScope: (value: FaqScope | '') => {
      setScope(value)
      if (!term && !status && !value) setResult(null)
    },
    filtered,
    clearFilters: () => { setSearch(''); setStatus(''); setScope(''); setResult(null) },
    reload: () => setRevision((value) => value + 1),
  }
}

export function includesSearch(text: string, search: string) {
  return text.toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr')) ||
    text.toLowerCase().includes(search.toLowerCase())
}
