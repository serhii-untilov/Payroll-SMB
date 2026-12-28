import { PayFundCategory } from '@/types';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsNumber, IsString } from 'class-validator';

export class CreatePayFundDto {
    @ApiProperty({ type: String })
    @IsString()
    positionId: string;

    @ApiProperty({ type: String, format: 'date' })
    @Type(() => Date)
    @IsDate()
    payPeriod: Date;

    @ApiProperty({ type: String, format: 'date' })
    @Type(() => Date)
    @IsDate()
    accPeriod: Date;

    @ApiProperty({ type: String })
    @IsString()
    payFundTypeId: string;

    @ApiProperty({ enum: PayFundCategory, enumName: 'PayFundCategory' })
    @IsEnum(PayFundCategory)
    payFundCategory: PayFundCategory;

    @ApiProperty({ type: Number })
    @IsNumber()
    incomeSum: number;

    @ApiProperty({ type: Number })
    @IsNumber()
    baseSum: number;

    @ApiProperty({ type: Number })
    @IsNumber()
    rate: number;

    @ApiProperty({ type: Number })
    @IsNumber()
    paySum: number;
}
