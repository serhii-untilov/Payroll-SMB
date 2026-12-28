import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class FindAllPaymentPositionDto {
    @ApiProperty({ type: String })
    @IsString()
    paymentId: string;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    relations?: boolean;
}
