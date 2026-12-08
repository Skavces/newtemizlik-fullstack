import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { FindOptionsWhere, ILike, Repository } from 'typeorm'
import { Reference } from './entities/reference.entity'
import { BaseContentService } from '../common/base-content.service'
import { AdminListQueryDto, adminListSearchPattern } from '../common/dto/admin-list-query.dto'
import { PublicCacheService } from '../common/public-cache.service'

@Injectable()
export class ReferencesService extends BaseContentService<Reference> {
  protected readonly entityClass = Reference
  protected readonly notFoundMessage = 'Referans bulunamadı'
  protected readonly fileField = 'logo'

  constructor(@InjectRepository(Reference) repo: Repository<Reference>, cache: PublicCacheService) {
    super(repo, cache)
  }

  findAll({ search, status }: AdminListQueryDto = {}): Promise<Reference[]> {
    if (!search && !status) return super.findAll()

    const where: FindOptionsWhere<Reference> = {}
    if (status) where.published = status === 'published'
    if (search) where.name = ILike(adminListSearchPattern(search))

    return this.repo.find({ where, order: this.defaultOrder() })
  }
}
