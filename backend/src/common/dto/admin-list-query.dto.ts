import { Transform } from 'class-transformer'
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator'

export class AdminListQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsIn(['published', 'draft'])
  status?: 'published' | 'draft'
}

export function adminListSearchPattern(search: string): string {
  const escaped = search.replace(/[\\%_]/g, '\\$&')
  return `%${escaped}%`
}
