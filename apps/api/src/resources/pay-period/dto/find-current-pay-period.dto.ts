import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class FindCurrentPayPeriodDto {
    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    companyId?: string;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    relations?: boolean;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    fullFieldList?: boolean;
}
