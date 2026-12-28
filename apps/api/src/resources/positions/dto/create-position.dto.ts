import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsInt, IsOptional, IsString } from 'class-validator';

export class CreatePositionDto {
    @ApiProperty({ type: String })
    @IsString()
    companyId: string;

    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    cardNumber?: string;

    @ApiPropertyOptional({ type: Number })
    @IsOptional()
    @IsInt()
    sequenceNumber?: number;

    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsString()
    personId?: string | null;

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
}
