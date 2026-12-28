import { RoleType } from '@/types';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString } from 'class-validator';

export class CreateRoleDto {
    @ApiProperty({ type: String })
    @IsString()
    name: string;

    @ApiProperty({ enum: RoleType, enumName: 'RoleType' })
    @IsEnum(RoleType)
    type: RoleType;
}
