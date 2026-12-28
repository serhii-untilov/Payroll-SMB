import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsOptional, IsString } from 'class-validator';

export class FindAllTaskDto {
    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    companyId?: string;

    @ApiPropertyOptional({ type: String, format: 'date' })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    onDate?: Date;

    @ApiPropertyOptional({ type: String, format: 'date' })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    onPayPeriodDate?: Date;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    relations?: boolean;
}
