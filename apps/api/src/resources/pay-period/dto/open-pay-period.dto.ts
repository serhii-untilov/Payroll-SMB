import { ApiProperty } from '@nestjs/swagger';
import { IsInt } from 'class-validator';

export class OpenPayPeriodDto {
    @ApiProperty({ type: Number })
    @IsInt()
    version: number;
}
