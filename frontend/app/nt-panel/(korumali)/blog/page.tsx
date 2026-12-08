'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import AdminPageHeader from '@/components/panel/AdminPageHeader'
import { AdminTable, ListEmpty, RowActions, StatusBadge } from '@/components/panel/AdminTable'
import { AdminFilter, AdminToolbar, StatusFilter } from '@/components/panel/AdminToolbar'
import { includesSearch, useAdminList } from '@/components/panel/useAdminList'
import { getAllBlogPostsAdmin, deleteBlogPost, reorderBlogPosts } from '@/lib/panelApi'
import type { BlogPost } from '@/types/api'

const dateFormat = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })
const postDate = (post: BlogPost) => post.publishedAt ?? post.createdAt
const matchesSearch = (post: BlogPost, search: string) =>
  includesSearch(post.title, search) || includesSearch(post.content, search)

export default function BlogListPage() {
  const [dateOrder, setDateOrder] = useState('')
  const list = useAdminList({
    load: getAllBlogPostsAdmin,
    reorder: reorderBlogPosts,
    remove: deleteBlogPost,
    matchesSearch,
    completeSearch: true,
  })
  const items = dateOrder ? [...list.items].sort((a, b) => {
    const difference = Date.parse(postDate(a)) - Date.parse(postDate(b))
    return dateOrder === 'oldest' ? difference : -difference
  }) : list.items

  function clearFilters() {
    list.clearFilters()
    setDateOrder('')
  }

  return (
    <div className="p-admin-list">
      <AdminPageHeader
        title="Blog yazıları"
        description={`${list.total === undefined ? '' : `${list.total} yazı · `}İçeriklerinizi düzenleyin ve yayınlayın.`}
        actions={<Link href="/nt-panel/blog/yeni" className="p-button p-button-primary">+ Yeni yazı</Link>}
      />
      <AdminToolbar search={list.search} onSearch={list.setSearch} placeholder="Başlık veya içerikte ara…">
        <StatusFilter value={list.status} onChange={list.setStatus} hiddenLabel="Taslak" />
        <AdminFilter name="date" label="Tarih sıralaması" value={dateOrder} onChange={setDateOrder}>
          <option value="">Tarih</option>
          <option value="newest">En yeni</option>
          <option value="oldest">En eski</option>
        </AdminFilter>
      </AdminToolbar>
      <AdminTable
        kind="blog"
        columns={['Yazı', 'Yayın tarihi', 'Durum', 'İşlemler']}
        items={items}
        sortable={!list.filtered && !dateOrder}
        canDrag={list.canReorder}
        onDragEnd={list.handleDragEnd}
        summary={list.saving ? 'Sıralama kaydediliyor…' : list.filtered ? `${items.length} sonuç` :
          list.total === undefined ? '' : `${list.total} yazının tamamı gösteriliyor`}
        empty={
          <ListEmpty {...list} clearFilters={clearFilters}>
            <p>Henüz blog yazısı yok.</p>
            <Link href="/nt-panel/blog/yeni" className="p-button">İlk yazıyı ekle</Link>
          </ListEmpty>
        }
        renderCells={(post) => (
          <>
            <div role="cell" className="p-list-main-cell">
              <div className="p-list-media p-list-cover" aria-hidden="true">
                {post.coverImage && <Image src={post.coverImage} alt="" fill sizes="52px" />}
              </div>
              <div className="p-list-title-group">
                <p className="p-list-title">{post.title}</p>
                <p className="p-list-slug">/blog/{post.slug}</p>
              </div>
            </div>
            <div role="cell" className="p-list-meta">
              <time dateTime={postDate(post)}>{dateFormat.format(new Date(postDate(post)))}</time>
            </div>
            <div role="cell" className="p-list-status-cell">
              <StatusBadge published={post.published} hiddenLabel="Taslak" />
            </div>
            <RowActions
              edit={`/nt-panel/blog/${post.id}/duzenle`}
              disabled={list.saving || list.deleting}
              onDelete={() => void list.deleteItem(post.id, 'Yazıyı sil', `"${post.title}" yazısını silmek istediğinize emin misiniz?`, 'Yazı silindi.')}
            />
          </>
        )}
      />
    </div>
  )
}
