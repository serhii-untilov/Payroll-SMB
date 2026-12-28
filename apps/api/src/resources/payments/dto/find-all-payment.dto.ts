import { PaymentStatus } from '@/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsEnum, IsOptional, IsString } from 'class-validator';

export class FindAllPaymentDto {
    @ApiProperty({ type: String })
    @IsString()
    companyId: string;

    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    positionId?: string;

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
    paymentTypeId?: string;

    @ApiPropertyOptional({ enum: PaymentStatus, enumName: 'PaymentStatus' })
    @IsOptional()
    @IsEnum(PaymentStatus)
    status?: PaymentStatus;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    relations?: boolean;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    withDeleted?: boolean;
}
