import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class DepartmentReadDto {
    @ApiProperty({ type: String })
    id: string;

    @ApiProperty({ type: String })
    @IsString()
    name: string;

    @ApiProperty({ type: String })
    companyId: string;

    @ApiPropertyOptional({ type: String, nullable: true })
    companyName?: string | null;

    @ApiProperty({ type: String, format: 'date' })
    dateFrom: Date;

    @ApiProperty({ type: String, format: 'date' })
    dateTo: Date;

    @ApiPropertyOptional({ type: String, nullable: true })
    parentDepartmentId?: string | null;

    @ApiPropertyOptional({ type: String, nullable: true })
    parentDepartmentName?: string | null;

    @ApiProperty({ type: Number })
    version: number;
}
