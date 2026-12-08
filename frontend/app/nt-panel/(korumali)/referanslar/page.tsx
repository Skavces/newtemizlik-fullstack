'use client'

import Image from 'next/image'
import Link from 'next/link'
import AdminPageHeader from '@/components/panel/AdminPageHeader'
import { AdminTable, ListEmpty, RowActions, StatusBadge } from '@/components/panel/AdminTable'
import { AdminToolbar, StatusFilter } from '@/components/panel/AdminToolbar'
import { includesSearch, useAdminList } from '@/components/panel/useAdminList'
import { getAllReferencesAdmin, deleteReference, reorderReferences } from '@/lib/panelApi'
import type { Reference } from '@/types/api'

const matchesSearch = (reference: Reference, search: string) => includesSearch(reference.name, search)

export default function ReferanslarListPage() {
  const list = useAdminList({
    load: getAllReferencesAdmin,
    reorder: reorderReferences,
    remove: deleteReference,
    matchesSearch,
  })

  return (
    <div className="p-admin-list">
      <AdminPageHeader
        title="Referanslar"
        description={`${list.total === undefined ? '' : `${list.total} referans · `}Birlikte çalıştığınız firmalar.`}
        actions={<Link href="/nt-panel/referanslar/yeni" className="p-button p-button-primary">+ Yeni referans</Link>}
      />
      <AdminToolbar search={list.search} onSearch={list.setSearch} placeholder="Firma adına göre ara…">
        <StatusFilter value={list.status} onChange={list.setStatus} hiddenLabel="Gizli" />
      </AdminToolbar>
      <AdminTable
        kind="references"
        columns={['Firma', 'Durum', 'İşlemler']}
        items={list.items}
        sortable={!list.filtered}
        canDrag={list.canReorder}
        onDragEnd={list.handleDragEnd}
        summary={list.saving ? 'Sıralama kaydediliyor…' : list.filtered ? `${list.items.length} sonuç` :
          list.total === undefined ? '' : `${list.total} referansın tamamı gösteriliyor`}
        empty={
          <ListEmpty {...list}>
            <p>Henüz referans yok.</p>
            <Link href="/nt-panel/referanslar/yeni" className="p-button">İlk referansı ekle</Link>
          </ListEmpty>
        }
        renderCells={(reference) => (
          <>
            <div role="cell" className="p-list-main-cell">
              <div className="p-list-media p-list-logo" aria-hidden="true">
                {reference.logo ? <Image src={reference.logo} alt="" fill sizes="42px" /> : reference.name.charAt(0)}
              </div>
              <p className="p-list-title">{reference.name}</p>
            </div>
            <div role="cell" className="p-list-status-cell">
              <StatusBadge published={reference.published} hiddenLabel="Gizli" />
            </div>
            <RowActions
              edit={`/nt-panel/referanslar/${reference.id}/duzenle`}
              disabled={list.saving || list.deleting}
              onDelete={() => void list.deleteItem(reference.id, 'Referansı sil', `"${reference.name}" referansını silmek istediğinize emin misiniz?`, 'Referans silindi.')}
            />
          </>
        )}
      />
    </div>
  )
}
