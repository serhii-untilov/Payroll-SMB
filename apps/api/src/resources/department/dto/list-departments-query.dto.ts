import { PageDto } from '@/resources/common/dto/page.dto';
import { SortingDto } from '@/resources/common/dto/sorting.dto';
import { PaginatedQuery } from '@/resources/common/queries/paginated.query';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, ValidateNested } from 'class-validator';
import { DepartmentFiltersDto } from './department-filters.dto';
import { DepartmentSearchDto } from './department-search.dto';

export class ListDepartmentsQueryDto extends PaginatedQuery<DepartmentSearchDto, DepartmentFiltersDto> {
    @ApiPropertyOptional({ type: () => DepartmentSearchDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => DepartmentSearchDto)
    search?: DepartmentSearchDto;

    @ApiPropertyOptional({ type: () => DepartmentFiltersDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => DepartmentFiltersDto)
    filters?: DepartmentFiltersDto;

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
