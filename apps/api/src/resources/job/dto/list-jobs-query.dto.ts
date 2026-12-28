import { PageDto } from '@/resources/common/dto/page.dto';
import { SortingDto } from '@/resources/common/dto/sorting.dto';
import { PaginatedQuery } from '@/resources/common/queries/paginated.query';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, ValidateNested } from 'class-validator';
import { JobSearchDto } from './job-search.dto';

export class ListJobsQueryDto extends PaginatedQuery<JobSearchDto, undefined> {
    @ApiPropertyOptional({ type: () => JobSearchDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => JobSearchDto)
    search?: JobSearchDto;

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
