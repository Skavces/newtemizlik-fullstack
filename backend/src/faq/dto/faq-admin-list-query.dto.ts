import { Transform } from 'class-transformer'
import { IsIn, IsOptional } from 'class-validator'
import { AdminListQueryDto } from '../../common/dto/admin-list-query.dto'
import { FAQ_SCOPES } from '../entities/faq.entity'
import type { FaqScope } from '../entities/faq.entity'

export class FaqAdminListQueryDto extends AdminListQueryDto {
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsIn(FAQ_SCOPES, { message: 'Geçersiz kapsam' })
  scope?: FaqScope
}
