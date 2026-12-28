import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreatePayPeriodDto {
    @ApiProperty({ type: String })
    @IsString()
    companyId: string;

    @ApiProperty({ type: String, format: 'date' })
    @Type(() => Date)
    @IsDate()
    dateFrom: Date;

    @ApiProperty({ type: String, format: 'date' })
    @Type(() => Date)
    @IsDate()
    dateTo: Date;

    @ApiProperty({ type: String })
    @IsString()
    state: string;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    inBalance?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    inCompanyDebt?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    inEmployeeDebt?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    accruals?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    deductions?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    basic?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    adjustments?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    bonuses?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    vacations?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    sicks?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    refunds?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    otherAccruals?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    taxes?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    payments?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    otherDeductions?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    outBalance?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    outCompanyDebt?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    outEmployeeDebt?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    funds?: number;
}
