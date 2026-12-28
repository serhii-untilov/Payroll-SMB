import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

export class FindOnePayPeriodDto {
    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @Transform(({ value }) => value === true || value === 'true')
    @IsBoolean()
    relations?: boolean;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @Transform(({ value }) => value === true || value === 'true')
    @IsBoolean()
    fullFieldList?: boolean;
}
