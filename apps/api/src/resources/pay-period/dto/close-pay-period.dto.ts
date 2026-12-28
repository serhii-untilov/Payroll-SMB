import { ApiProperty } from '@nestjs/swagger';
import { IsInt } from 'class-validator';

export class ClosePayPeriodDto {
    @ApiProperty({ type: Number })
    @IsInt()
    version: number;
}
