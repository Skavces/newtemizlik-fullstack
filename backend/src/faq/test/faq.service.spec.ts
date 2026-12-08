import { ValidationPipe } from '@nestjs/common'
import { ILike, Repository } from 'typeorm'
import { PublicCacheService } from '../../common/public-cache.service'
import { FaqAdminListQueryDto } from '../dto/faq-admin-list-query.dto'
import { Faq } from '../entities/faq.entity'
import { FaqService } from '../faq.service'

function makeService() {
  const repo = { find: jest.fn() }
  const service = new FaqService(repo as unknown as Repository<Faq>, new PublicCacheService())

  return { service, repo }
}

describe('FaqService — admin list', () => {
  const order = { sortOrder: 'ASC', createdAt: 'ASC' }

  it('returns the original ordered array without filters', async () => {
    const { service, repo } = makeService()
    const faqs = [{ id: '1', published: false }, { id: '2', published: true }]
    repo.find.mockResolvedValue(faqs)

    await expect(service.findAll()).resolves.toBe(faqs)
    expect(repo.find).toHaveBeenCalledWith({ order })
  })

  it.each([
    ['Cleaning', '%Cleaning%'],
    ['50%_\\', '%50\\%\\_\\\\%'],
  ])('filters question or answer by %s and applies status and scope to both', async (search, pattern) => {
    const { service, repo } = makeService()

    await service.findAll({ search, status: 'published', scope: 'panel-temizlik' })

    expect(repo.find).toHaveBeenCalledWith({
      where: [
        { question: ILike(pattern), published: true, scope: 'panel-temizlik' },
        { answer: ILike(pattern), published: true, scope: 'panel-temizlik' },
      ],
      order,
    })
  })

  it('supports a scope without search or status', async () => {
    const { service, repo } = makeService()

    await service.findAll({ scope: 'genel' })

    expect(repo.find).toHaveBeenCalledWith({ where: { scope: 'genel' }, order })
  })

  it.each(['status', 'scope'])('treats an empty admin %s as undefined', async (field) => {
    const pipe = new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })

    const query = await pipe.transform({ [field]: '' }, { type: 'query', metatype: FaqAdminListQueryDto })

    expect(query[field]).toBeUndefined()
  })

  it.each([{ status: 'archived' }, { scope: 'foo' }])('rejects invalid admin query %j', async (query) => {
    const pipe = new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })

    await expect(pipe.transform(query, { type: 'query', metatype: FaqAdminListQueryDto }))
      .rejects.toMatchObject({ status: 400 })
  })
})
