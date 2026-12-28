import { ApiProperty } from '@nestjs/swagger';
import { IsInt } from 'class-validator';

export class WithdrawPaymentDto {
    @ApiProperty({ type: Number })
    @IsInt()
    version: number;
}
