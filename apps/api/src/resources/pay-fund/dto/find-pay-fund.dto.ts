import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsOptional, IsString } from 'class-validator';

export class FindPayFundDto {
    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    companyId?: string;

    @ApiPropertyOptional({ type: String })
    @IsOptional()
    @IsString()
    positionId?: string;

    @ApiPropertyOptional({ type: String, format: 'date' })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    payPeriod?: Date;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    relations?: boolean;
}
