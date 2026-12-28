import { RecordFlags } from '@/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';

export class CreatePaymentPositionDto {
    @ApiProperty({ type: String })
    @IsString()
    paymentId: string;

    @ApiProperty({ type: String })
    @IsString()
    positionId: string;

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

    @ApiPropertyOptional({ enum: RecordFlags, enumName: 'RecordFlags' })
    @IsOptional()
    @IsNumber()
    recordFlags?: RecordFlags;
}
