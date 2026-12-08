'use client'

import { useId, useState } from 'react'
import AdminPageHeader from '@/components/panel/AdminPageHeader'
import { AdminTable, ListEmpty, RowActions, StatusBadge } from '@/components/panel/AdminTable'
import { AdminFilter, AdminToolbar, StatusFilter } from '@/components/panel/AdminToolbar'
import { includesSearch, useAdminList } from '@/components/panel/useAdminList'
import SSSForm from '@/components/panel/SSSForm'
import { getAllFaqsAdmin, deleteFaq, reorderFaqs } from '@/lib/panelApi'
import { FAQ_SCOPES, type Faq, type FaqScope } from '@/types/api'

const SCOPE_LABELS: Record<FaqScope, string> = {
  genel: 'Genel',
  'panel-temizlik': 'Panel Temizlik',
  'panel-bakim': 'Panel Bakım',
  'robot-satisi': 'Robot Satışı',
}

const matchesSearch = (faq: Faq, search: string) =>
  includesSearch(faq.question, search) || includesSearch(faq.answer, search)

export default function SSSListPage() {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  // null = kapalı, undefined = yeni, Faq = düzenleme
  const [editing, setEditing] = useState<Faq | null | undefined>(null)
  const answerPrefix = useId()
  const list = useAdminList({ load: getAllFaqsAdmin, reorder: reorderFaqs, remove: deleteFaq, matchesSearch })

  if (editing !== null) {
    return (
      <div className="p-card p-list-form">
        <SSSForm
          initial={editing ?? null}
          onSave={() => { setEditing(null); list.reload() }}
          onCancel={() => setEditing(null)}
        />
      </div>
    )
  }

  return (
    <div className="p-admin-list">
      <AdminPageHeader
        title="Sıkça sorulan sorular"
        description={`${list.total === undefined ? '' : `${list.total} soru · `}Ziyaretçilerinizin aradığı yanıtları yönetin.`}
        actions={<button type="button" className="p-button p-button-primary" disabled={list.saving || list.deleting} onClick={() => setEditing(undefined)}>+ Yeni soru</button>}
      />
      <AdminToolbar search={list.search} onSearch={list.setSearch} placeholder="Sorularda ara…">
        <AdminFilter name="scope" label="Kategori" value={list.scope} onChange={(scope) => list.setScope(scope as FaqScope | '')}>
          <option value="">Tüm kategoriler</option>
          {FAQ_SCOPES.map((scope) => <option key={scope} value={scope}>{SCOPE_LABELS[scope]}</option>)}
        </AdminFilter>
        <StatusFilter value={list.status} onChange={list.setStatus} hiddenLabel="Gizli" />
      </AdminToolbar>
      <AdminTable
        kind="faq"
        columns={['Soru', 'Kategori', 'Durum', 'İşlemler']}
        items={list.items}
        sortable={!list.filtered}
        canDrag={list.canReorder}
        onDragEnd={list.handleDragEnd}
        summary={list.saving ? 'Sıralama kaydediliyor…' : list.filtered ? `${list.items.length} sonuç` :
          list.total === undefined ? '' : `${list.total} sorunun tamamı gösteriliyor`}
        empty={
          <ListEmpty {...list}>
            <p>Henüz soru yok.</p>
            <button type="button" className="p-button" onClick={() => setEditing(undefined)}>İlk soruyu ekle</button>
          </ListEmpty>
        }
        renderCells={(faq) => {
          const expanded = expandedId === faq.id
          const answerId = `${answerPrefix}-${faq.id}`
          return (
            <>
              <div role="cell" className="p-list-main-cell p-list-question-cell">
                <button
                  type="button"
                  className="p-list-title p-list-question"
                  title={faq.question}
                  aria-expanded={expanded}
                  aria-controls={answerId}
                  onClick={() => setExpandedId(expanded ? null : faq.id)}
                >
                  {faq.question}
                </button>
                <p className="p-list-answer" id={answerId} hidden={!expanded}>{faq.answer}</p>
              </div>
              <div role="cell" className="p-list-meta">{SCOPE_LABELS[faq.scope]}</div>
              <div role="cell" className="p-list-status-cell">
                <StatusBadge published={faq.published} hiddenLabel="Gizli" />
              </div>
              <RowActions
                edit={() => setEditing(faq)}
                disabled={list.saving || list.deleting}
                onDelete={() => void list.deleteItem(faq.id, 'Soruyu sil', `"${faq.question}" sorusunu silmek istediğinize emin misiniz?`, 'Soru silindi.')}
              />
            </>
          )
        }}
      />
    </div>
  )
}
