import { ValidationPipe } from '@nestjs/common'
import { ILike, Repository } from 'typeorm'
import { AdminListQueryDto } from '../../common/dto/admin-list-query.dto'
import { PublicCacheService } from '../../common/public-cache.service'
import { Reference } from '../entities/reference.entity'
import { ReferencesService } from '../references.service'

function makeService() {
  const repo = { find: jest.fn() }
  const service = new ReferencesService(repo as unknown as Repository<Reference>, new PublicCacheService())

  return { service, repo }
}

describe('ReferencesService — admin list', () => {
  const order = { sortOrder: 'ASC', createdAt: 'DESC' }

  it('returns the original ordered array without filters', async () => {
    const { service, repo } = makeService()
    const references = [{ id: '1', published: false }, { id: '2', published: true }]
    repo.find.mockResolvedValue(references)

    await expect(service.findAll()).resolves.toBe(references)
    expect(repo.find).toHaveBeenCalledWith({ order })
  })

  it.each([
    ['Cleaning', '%Cleaning%'],
    ['50%_\\', '%50\\%\\_\\\\%'],
  ])('filters name by %s and applies published status', async (search, pattern) => {
    const { service, repo } = makeService()

    await service.findAll({ search, status: 'published' })

    expect(repo.find).toHaveBeenCalledWith({ where: { name: ILike(pattern), published: true }, order })
  })

  it('rejects invalid status', async () => {
    const pipe = new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })

    await expect(pipe.transform({ status: 'archived' }, { type: 'query', metatype: AdminListQueryDto }))
      .rejects.toMatchObject({ status: 400 })
  })
})
