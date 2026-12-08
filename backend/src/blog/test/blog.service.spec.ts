import { ValidationPipe } from '@nestjs/common'
import { ILike, Repository } from 'typeorm'
import { BlogService } from '../blog.service'
import { BlogPost } from '../entities/blog-post.entity'
import { AdminListQueryDto } from '../../common/dto/admin-list-query.dto'
import { sanitizeRichHtml, stripHtml } from '../../common/html-sanitize'
import { PublicCacheService } from '../../common/public-cache.service'

function makeService() {
  const repo = {
    create: jest.fn((dto: Partial<BlogPost>) => ({ ...dto })),
    save: jest.fn((entity: BlogPost) => Promise.resolve(entity)),
    find: jest.fn(),
    findOne: jest.fn(),
    metadata: { tableName: 'blog_posts' },
  } as unknown as Repository<BlogPost>

  return { service: new BlogService(repo, new PublicCacheService()), repo }
}

describe('BlogService — admin list', () => {
  const order = { sortOrder: 'ASC', createdAt: 'DESC' }

  it('returns the original ordered array without filters', async () => {
    const { service, repo } = makeService()
    const posts = [{ id: '1', published: false }, { id: '2', published: true }]
    ;(repo.find as jest.Mock).mockResolvedValue(posts)

    await expect(service.findAll()).resolves.toBe(posts)
    expect(repo.find).toHaveBeenCalledWith({ order })
  })

  it.each([
    ['Cleaning', '%Cleaning%'],
    ['50%_\\', '%50\\%\\_\\\\%'],
  ])('filters title or slug by %s and applies draft status to both', async (search, pattern) => {
    const { service, repo } = makeService()

    await service.findAll({ search, status: 'draft' })

    expect(repo.find).toHaveBeenCalledWith({
      where: [
        { title: ILike(pattern), published: false },
        { slug: ILike(pattern), published: false },
      ],
      order,
    })
  })

  it('treats an empty admin status as undefined', async () => {
    const pipe = new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })

    const query = await pipe.transform({ status: '' }, { type: 'query', metatype: AdminListQueryDto })

    expect(query.status).toBeUndefined()
  })

  it.each([{ status: 'archived' }, { search: ['a', 'b'] }, { search: 'a'.repeat(101) }])(
    'rejects invalid admin query %j',
    async (query) => {
      const pipe = new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })

      await expect(pipe.transform(query, { type: 'query', metatype: AdminListQueryDto }))
        .rejects.toMatchObject({ status: 400 })
    },
  )
})

describe('sanitizeRichHtml', () => {
  it('site içi göreli linki korur, protokolsüz dış linkin href\'ini düşürür', () => {
    expect(sanitizeRichHtml('<a href="/hizmetlerimiz/ev-temizligi">x</a>')).toBe(
      '<a href="/hizmetlerimiz/ev-temizligi" rel="noopener noreferrer">x</a>',
    )
    expect(sanitizeRichHtml('<a href="//evil.com">x</a>')).toBe('<a rel="noopener noreferrer">x</a>')
  })

  it('strips script tags and event handlers', () => {
    expect(sanitizeRichHtml('<p>merhaba<script>alert(1)</script></p>')).toBe('<p>merhaba</p>')
    expect(sanitizeRichHtml('<p onclick="alert(1)">tıkla</p>')).toBe('<p>tıkla</p>')
    expect(sanitizeRichHtml('<img src="x" onerror="alert(1)">güneş')).toBe('güneş')
  })

  it('blocks javascript: links and forces rel on anchors', () => {
    expect(sanitizeRichHtml('<a href="javascript:alert(1)">x</a>')).toBe(
      '<a rel="noopener noreferrer">x</a>',
    )
    expect(sanitizeRichHtml('<a href="https://ornek.com" target="_blank">x</a>')).toBe(
      '<a href="https://ornek.com" target="_blank" rel="noopener noreferrer">x</a>',
    )
  })

  it('drops style properties outside the editor allowlist', () => {
    expect(sanitizeRichHtml('<p style="position:fixed;top:0">x</p>')).toBe('<p>x</p>')
    expect(sanitizeRichHtml('<span style="background:url(javascript:alert(1))">x</span>')).toBe(
      '<span>x</span>',
    )
  })

  it('preserves legitimate tiptap output untouched', () => {
    const samples = [
      '<h2>Başlık</h2><p>Paragraf <strong>kalın</strong> <em>eğik</em> <u>altçizgi</u> <s>üstü çizili</s></p>',
      '<p style="text-align:center">ortalı</p>',
      '<p><span style="color:#448834">yeşil</span> <span style="font-family:Georgia, serif">serif</span></p>',
      '<ul><li>bir</li><li>iki</li></ul><ol><li>üç</li></ol>',
      '<blockquote><p>alıntı</p></blockquote><pre><code>kod()</code></pre><hr />',
    ]
    for (const html of samples) {
      expect(sanitizeRichHtml(html)).toBe(html)
    }
  })
})

describe('stripHtml', () => {
  it('reduces markup to plain text', () => {
    expect(stripHtml('<p>özet <strong>metni</strong></p>')).toBe('özet metni')
    expect(stripHtml('<script>alert(1)</script>düz')).toBe('düz')
  })
})

describe('BlogService — yazma anında sanitize', () => {
  it('sanitizes content and excerpt on create', async () => {
    const { service } = makeService()

    const saved = await service.create({
      title: 'Test',
      slug: 'test',
      content: '<p>güvenli</p><script>alert(1)</script>',
      excerpt: '<b>özet</b>',
    })

    expect(saved.content).toBe('<p>güvenli</p>')
    expect(saved.excerpt).toBe('özet')
  })

  it('sanitizes incoming content on update while keeping stored data intact', async () => {
    const { service, repo } = makeService()
    ;(repo.findOne as jest.Mock).mockResolvedValue({
      id: '1',
      title: 'Eski',
      slug: 'eski',
      content: '<p>eski içerik</p>',
      excerpt: 'eski özet',
      published: true,
      publishedAt: new Date(),
    })

    const saved = await service.update('1', {
      content: '<p style="text-align:right">yeni</p><iframe src="https://kotu.example"></iframe>',
    })

    expect(saved.content).toBe('<p style="text-align:right">yeni</p>')
    expect(saved.excerpt).toBe('eski özet')
  })
})

describe('BlogService — findBySlug cache (4.4)', () => {
  it('bulunan yazı 60sn cache\'lenir', async () => {
    const { service, repo } = makeService()
    ;(repo.findOne as jest.Mock).mockResolvedValue({ id: '1', slug: 'ges', published: true })
    await service.findBySlug('ges')
    await service.findBySlug('ges')
    expect(repo.findOne).toHaveBeenCalledTimes(1)
  })

  it('NotFound cache\'lenmez (rastgele slug\'la cache şişirilemez)', async () => {
    const { service, repo } = makeService()
    ;(repo.findOne as jest.Mock).mockResolvedValueOnce(null).mockResolvedValue({ id: '1', slug: 'yeni', published: true })
    await expect(service.findBySlug('yeni')).rejects.toThrow('Yazı bulunamadı')
    await expect(service.findBySlug('yeni')).resolves.toMatchObject({ slug: 'yeni' })
    expect(repo.findOne).toHaveBeenCalledTimes(2)
  })
})
