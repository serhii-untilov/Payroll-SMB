import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsOptional, IsString } from 'class-validator';

export class UpdateUserDto {
    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    firstName?: string;

    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    lastName?: string;

    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsEmail()
    email?: string;

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsString()
    language?: string | null;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;

    @ApiPropertyOptional({ type: String, nullable: true })
    @IsOptional()
    @IsString()
    refreshToken?: string | null;
}
