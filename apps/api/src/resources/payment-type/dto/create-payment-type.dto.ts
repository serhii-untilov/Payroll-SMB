import { CalcMethod, PaymentGroup, PaymentPart } from '@/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class CreatePaymentTypeDto {
    @ApiProperty({ type: String })
    @IsString()
    name: string;

    @ApiProperty({ enum: PaymentPart, enumName: 'PaymentPart' })
    @IsEnum(PaymentPart)
    paymentPart: PaymentPart;

    @ApiProperty({ enum: PaymentGroup, enumName: 'PaymentGroup' })
    @IsEnum(PaymentGroup)
    paymentGroup: PaymentGroup;

    @ApiProperty({ enum: CalcMethod, enumName: 'CalcMethod' })
    @IsEnum(CalcMethod)
    calcMethod: CalcMethod;

    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    description?: string;
}
