import { PageDto } from '@/resources/common/dto/page.dto';
import { SortingDto } from '@/resources/common/dto/sorting.dto';
import { PaginatedQuery } from '@/resources/common/queries/paginated.query';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, ValidateNested } from 'class-validator';
import { UserRoleFiltersDto } from './user-role-filters.dto';

export class ListUserRolesQueryDto extends PaginatedQuery<unknown, UserRoleFiltersDto> {
    @ApiPropertyOptional({ type: () => UserRoleFiltersDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => UserRoleFiltersDto)
    filters?: UserRoleFiltersDto;

    @ApiPropertyOptional({ type: () => SortingDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => SortingDto)
    sorting?: SortingDto;

    @ApiPropertyOptional({ type: () => PageDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => PageDto)
    page?: PageDto;
}
