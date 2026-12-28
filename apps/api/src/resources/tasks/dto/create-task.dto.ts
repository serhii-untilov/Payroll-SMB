import { TaskStatus, TaskType } from '@/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsInt, IsOptional, IsString } from 'class-validator';

export class CreateTaskDto {
    @ApiProperty({ type: String })
    @IsString()
    companyId: string;

    @ApiProperty({ enum: TaskType, enumName: 'TaskType' })
    @IsEnum(TaskType)
    type: TaskType;

    @ApiPropertyOptional({ type: String, format: 'date' })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    dateFrom?: Date;

    @ApiPropertyOptional({ type: String, format: 'date' })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    dateTo?: Date;

    @ApiProperty({ type: Number })
    @IsInt()
    sequenceNumber: number;

    @ApiProperty({ enum: TaskStatus, enumName: 'TaskStatus' })
    @IsEnum(TaskStatus)
    status: TaskStatus;

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsString()
    entityId?: string | null;
}
