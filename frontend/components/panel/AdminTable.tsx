import { Fragment, useRef, type ReactNode } from 'react'
import type { DragEndEvent } from '@dnd-kit/core'
import Link from 'next/link'
import RowMenu from './RowMenu'
import { SortableItem, SortableList } from './SortableList'

export function AdminTable<T extends { id: string }>({
  kind,
  columns,
  items,
  renderCells,
  summary,
  empty,
  sortable,
  canDrag,
  onDragEnd,
  renderDetail,
  onRowClick,
}: {
  kind: 'blog' | 'faq' | 'references' | 'quote' | 'chat' | 'rating' | 'log'
  columns: string[]
  items: T[]
  renderCells: (item: T) => ReactNode
  summary?: ReactNode
  empty: ReactNode
  sortable?: boolean
  canDrag?: boolean
  onDragEnd?: (event: DragEndEvent) => void
  renderDetail?: (item: T) => ReactNode
  onRowClick?: (item: T) => void
}) {
  const dismissingMenu = useRef(false)
  const table = (
    <div role="table" aria-label={columns[0]} className={`p-list-table p-list-table-${kind}`}>
      <div role="row" className="p-list-row p-list-head">
        {onDragEnd && <div role="columnheader" aria-label="Sıralama" />}
        {columns.map((label) => (
          <div role="columnheader" key={label}>
            {!onDragEnd && label === 'İşlemler' ? <span className="sr-only">{label}</span> : label}
          </div>
        ))}
      </div>
      {items.map((item) => {
        const cells = renderCells(item)
        return sortable && onDragEnd ? (
          <SortableItem key={item.id} id={item.id}>
            {({ setNodeRef, style, dragHandleProps }) => (
              <div role="row" className="p-list-row" ref={setNodeRef} style={style}>
                <DragCell dragHandleProps={canDrag ? dragHandleProps : undefined} />
                {cells}
              </div>
            )}
          </SortableItem>
        ) : (
          <Fragment key={item.id}>
            <div role="row" className="p-list-row"
              onPointerDownCapture={onRowClick && ((event) => {
                // Native light dismissal can close the popover before click fires.
                dismissingMenu.current = Boolean(event.currentTarget.ownerDocument.querySelector('.p-row-menu:popover-open'))
              })}
              onClick={onRowClick && ((event) => {
                if (event.detail > 0 && dismissingMenu.current) return
                if (event.target instanceof Element && !event.target.closest('button, a, select, input, [role="menu"]')) {
                  onRowClick(item)
                }
              })}>
              {onDragEnd && <DragCell filtered />}
              {cells}
            </div>
            {renderDetail?.(item)}
          </Fragment>
        )
      })}
    </div>
  )

  return (
    <div className="p-card p-list-card">
      {sortable && onDragEnd ? (
        <SortableList ids={items.map(({ id }) => id)} onDragEnd={(event) => { if (canDrag) onDragEnd(event) }}>
          {table}
        </SortableList>
      ) : table}
      {items.length === 0 && empty && <div className="p-list-empty">{empty}</div>}
      {typeof summary === 'string' ? <div className="p-list-summary" role="status">{summary}</div> : summary}
    </div>
  )
}

function DragCell({ dragHandleProps, filtered }: {
  dragHandleProps?: Record<string, unknown>
  filtered?: boolean
}) {
  return (
    <div role="cell" className="p-list-grip" title={filtered ? 'Sıralamak için filtreleri temizleyin' : undefined}>
      <button type="button" {...dragHandleProps} disabled={!dragHandleProps} aria-label="Sırala">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
          <circle cx="3.5" cy="2.5" r=".75" />
          <circle cx="6.5" cy="2.5" r=".75" />
          <circle cx="3.5" cy="6" r=".75" />
          <circle cx="6.5" cy="6" r=".75" />
          <circle cx="3.5" cy="9.5" r=".75" />
          <circle cx="6.5" cy="9.5" r=".75" />
        </svg>
      </button>
    </div>
  )
}

export function StatusBadge({ published, hiddenLabel }: { published: boolean; hiddenLabel: 'Taslak' | 'Gizli' }) {
  return <span className="p-list-badge" data-published={published}>{published ? 'Yayında' : hiddenLabel}</span>
}

export function RowActions({ edit, onDelete, disabled }: {
  edit: string | (() => void)
  onDelete: () => void
  disabled: boolean
}) {
  const icon = <span className="p-icon p-edit-icon" aria-hidden="true" />
  return (
    <div role="cell" className="p-list-actions">
      {typeof edit === 'string' ? (
        <Link href={edit} className="p-row-action" aria-label="Düzenle">{icon}</Link>
      ) : (
        <button type="button" className="p-row-action" aria-label="Düzenle" disabled={disabled} onClick={edit}>{icon}</button>
      )}
      <RowMenu onDelete={onDelete} disabled={disabled} />
    </div>
  )
}

export function ListEmpty({ loading, loadFailed, filtered, clearFilters, reload, children }: {
  loading: boolean
  loadFailed: boolean
  filtered: boolean
  clearFilters: () => void
  reload: () => void
  children: ReactNode
}) {
  if (loading) return <p role="status">Yükleniyor…</p>
  if (loadFailed) {
    return (
      <>
        <p>Liste yüklenemedi.</p>
        <button type="button" className="p-button" onClick={reload}>Tekrar dene</button>
      </>
    )
  }
  if (filtered) {
    return (
      <>
        <p>Sonuç bulunamadı</p>
        <button type="button" className="p-button" onClick={clearFilters}>Filtreleri temizle</button>
      </>
    )
  }
  return children
}
