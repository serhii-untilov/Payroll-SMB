import { PageDto } from '@/resources/common/dto/page.dto';
import { SortingDto } from '@/resources/common/dto/sorting.dto';
import { PaginatedQuery } from '@/resources/common/queries/paginated.query';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, ValidateNested } from 'class-validator';
import { CompanyFiltersDto } from './company-filters.dto';
import { CompanySearchDto } from './company-search.dto';

export class ListCompaniesQueryDto extends PaginatedQuery<CompanySearchDto, CompanyFiltersDto> {
    @ApiPropertyOptional({ type: () => CompanySearchDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => CompanySearchDto)
    search?: CompanySearchDto;

    @ApiPropertyOptional({ type: () => CompanyFiltersDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => CompanyFiltersDto)
    filters?: CompanyFiltersDto;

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
