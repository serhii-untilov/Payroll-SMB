import { PaymentStatus, RecordFlags } from '@/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreatePaymentDto {
    @ApiProperty({ type: String })
    @IsString()
    companyId: string;

    @ApiProperty({ type: String })
    @IsString()
    paymentTypeId: string;

    @ApiPropertyOptional({ type: String, format: 'date' })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    payPeriod?: Date;

    @ApiPropertyOptional({ type: String, format: 'date' })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    accPeriod?: Date;

    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    docNumber?: string;

    @ApiPropertyOptional({ type: String, format: 'date' })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    docDate?: Date;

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

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    baseSum?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    deductions?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    paySum?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    funds?: number;

    @ApiPropertyOptional({ enum: PaymentStatus, enumName: 'PaymentStatus' })
    @IsOptional()
    @IsEnum(PaymentStatus)
    status?: PaymentStatus;

    @ApiPropertyOptional({ enum: RecordFlags, enumName: 'RecordFlags' })
    @IsOptional()
    @IsNumber()
    recordFlags?: RecordFlags;

    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    description?: string;
}
