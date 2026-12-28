import { ApiProperty } from '@nestjs/swagger';
import { IsInt } from 'class-validator';

export class ProcessPaymentDto {
    @ApiProperty({ type: Number })
    @IsInt()
    version: number;
}
