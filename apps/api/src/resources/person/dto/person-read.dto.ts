import { Gender } from '@/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt } from 'class-validator';

export class PersonReadDto {
    @ApiProperty({ type: String })
    id: string;

    @ApiProperty({ type: String })
    firstName: string;

    @ApiProperty({ type: String })
    lastName: string;

    @ApiPropertyOptional({ type: String, nullable: true })
    middleName: string | null;

    @ApiProperty({ type: String })
    fullName: string;

    @ApiPropertyOptional({ nullable: true, type: String, format: 'date' })
    birthDate: Date | null;

    @ApiPropertyOptional({ type: String, nullable: true })
    taxId: string | null;

    @ApiPropertyOptional({ enum: Gender, enumName: 'Gender', nullable: true })
    gender: Gender | null;

    @ApiPropertyOptional({ type: String, nullable: true })
    phone: string | null;

    @ApiPropertyOptional({ type: String, nullable: true })
    email: string | null;

    @ApiProperty({ type: Number })
    @IsInt()
    version: number;
}
