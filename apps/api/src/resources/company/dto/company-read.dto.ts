import { PaymentSchedule } from '@/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class CompanyReadDto {
    @ApiProperty({ type: String })
    id: string;

    @ApiProperty({ type: String })
    @IsString()
    name: string;

    @ApiPropertyOptional({ type: String, nullable: true })
    taxId: string | null;

    @ApiPropertyOptional({ type: String, nullable: true })
    lawId: string | null;

    @ApiPropertyOptional({ type: String })
    lawName?: string;

    @ApiPropertyOptional({ type: String, nullable: true })
    accountingId: string | null;

    @ApiPropertyOptional({ type: String })
    accountingName?: string;

    @ApiPropertyOptional({ enum: PaymentSchedule, enumName: 'PaymentSchedule', nullable: true })
    paymentSchedule: PaymentSchedule | null;

    @ApiProperty({ type: String, format: 'date' })
    dateFrom: Date;

    @ApiProperty({ type: String, format: 'date' })
    dateTo: Date;

    @ApiProperty({ type: String, format: 'date' })
    payPeriod: Date;

    @ApiProperty({ type: String, format: 'date' })
    checkDate: Date;

    @ApiProperty({ type: Number })
    version: number;
}
