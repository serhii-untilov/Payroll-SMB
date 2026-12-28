import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreatePositionHistoryDto {
    @ApiProperty({ type: String })
    @IsString()
    positionId: string;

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

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsString()
    departmentId?: string | null;

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsString()
    jobId?: string | null;

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsString()
    workTimeNormId?: string | null;

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsString()
    paymentTypeId?: string | null;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    wage?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    rate?: number;
}
