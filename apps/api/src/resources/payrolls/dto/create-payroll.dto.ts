import { FixedFlag, HoursByDay, RecordFlags, Resource } from '@/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsInt, IsNumber, IsObject, IsOptional, IsString } from 'class-validator';

export class CreatePayrollDto {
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
    paymentTypeId: string;

    @ApiProperty({ type: String, format: 'date' })
    @Type(() => Date)
    @IsDate()
    dateFrom: Date;

    @ApiProperty({ type: String, format: 'date' })
    @Type(() => Date)
    @IsDate()
    dateTo: Date;

    @ApiPropertyOptional({ enum: Resource, enumName: 'Resource' })
    @IsOptional()
    @IsEnum(Resource)
    sourceType?: Resource;

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsString()
    sourceId?: string | null;

    @ApiPropertyOptional({ type: String, format: 'date', nullable: true })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    dateBegin?: Date | null;

    @ApiPropertyOptional({ type: String, format: 'date', nullable: true })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    dateEnd?: Date | null;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsInt()
    planDays?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    planHours?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    planSum?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    rate?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsInt()
    factDays?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsNumber()
    factHours?: number;

    @ApiProperty({ type: Number })
    @IsNumber()
    factSum: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsInt()
    mask1?: number;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsInt()
    mask2?: number;

    @ApiProperty({ enum: RecordFlags, enumName: 'RecordFlags' })
    @IsNumber()
    recordFlags: RecordFlags;

    @ApiPropertyOptional({ enum: FixedFlag, enumName: 'FixedFlags' })
    @IsOptional()
    @IsNumber()
    fixedFlags?: FixedFlag;

    @ApiPropertyOptional({ type: Object, nullable: true })
    @IsOptional()
    @IsObject()
    planHoursByDay?: HoursByDay | null;

    @ApiPropertyOptional({ type: Object, nullable: true })
    @IsOptional()
    @IsObject()
    factHoursByDay?: HoursByDay | null;

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsString()
    parentId?: string | null;
}
