import { Gender } from '@/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';

export class CreatePersonDto {
    @ApiProperty({ type: String })
    @IsString()
    firstName: string;

    @ApiProperty({ type: String })
    @IsString()
    lastName: string;

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsString()
    middleName?: string | null;

    @ApiPropertyOptional({ type: String, format: 'date', nullable: true })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    birthDate?: Date | null;

    @ApiProperty({ type: String })
    @IsString()
    taxId: string;

    @ApiPropertyOptional({ enum: Gender, enumName: 'Gender', nullable: true })
    @IsOptional()
    @IsEnum(Gender)
    gender?: Gender | null;

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsString()
    phone?: string | null;

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsEmail()
    email?: string | null;
}
