import { WorkTimeNormType } from '@/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsEnum, IsOptional, IsString } from 'class-validator';

export class CreateWorkTimeNormDto {
    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    code?: string;

    @ApiProperty({ type: String })
    @IsString()
    name: string;

    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({ enum: WorkTimeNormType, enumName: 'WorkTimeNormType' })
    @IsEnum(WorkTimeNormType)
    type: WorkTimeNormType;

    @ApiPropertyOptional({ type: String, format: 'date' })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    dateFrom?: Date;

    @ApiPropertyOptional({ type: String, format: 'date' })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    dateTo?: Date;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    applyHolidays?: boolean;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    applyShortenedDays?: boolean;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    applyMovedDays?: boolean;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    applyPhases?: boolean;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    applyRate?: boolean;
}
