import type { ReactNode } from 'react'
import type { AdminListStatus } from '@/lib/panelApi'

export function AdminToolbar({
  search,
  placeholder,
  onSearch,
  children,
}: {
  search: string
  placeholder: string
  onSearch: (value: string) => void
  children: ReactNode
}) {
  return (
    <div className="p-list-toolbar" role="group" aria-label="Arama ve filtreler">
      <label className="p-list-search">
        <span className="p-icon p-search-icon" aria-hidden="true" />
        <input
          type="search"
          aria-label={placeholder}
          placeholder={placeholder}
          maxLength={100}
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
      </label>
      {children}
    </div>
  )
}

export function AdminFilter({
  name,
  label,
  value,
  onChange,
  children,
}: {
  name: 'status' | 'scope' | 'date' | 'range' | 'category'
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}) {
  return (
    <div className="p-list-filter">
      <select name={name} aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
      <svg width="8" height="8" viewBox="0 0 8 8" fill="none" aria-hidden="true">
        <path d="m2 3 2 2 2-2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

export function StatusFilter({
  value,
  onChange,
  hiddenLabel,
}: {
  value: AdminListStatus | ''
  onChange: (value: AdminListStatus | '') => void
  hiddenLabel: 'Taslak' | 'Gizli'
}) {
  return (
    <AdminFilter name="status" label="Durum" value={value} onChange={(status) => onChange(status as AdminListStatus | '')}>
      <option value="">Tüm durumlar</option>
      <option value="published">Yayında</option>
      <option value="draft">{hiddenLabel}</option>
    </AdminFilter>
  )
}
