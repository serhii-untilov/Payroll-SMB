import { AccessTokenGuard } from '@/guards';
import { getUserId } from '@/utils';
import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';
import {
    ApiBearerAuth,
    ApiCreatedResponse,
    ApiForbiddenResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
    getSchemaPath,
} from '@nestjs/swagger';
import { deepTransformToShortDate } from '@repo/shared';
import { Request } from 'express';
import { ClosePayPeriodDto } from './dto/close-pay-period.dto';
import { CreatePayPeriodDto } from './dto/create-pay-period.dto';
import { FindAllPayPeriodDto } from './dto/find-all-pay-period.dto';
import { FindCurrentPayPeriodDto } from './dto/find-current-pay-period.dto';
import { FindOnePayPeriodDto } from './dto/find-one-pay-period.dto';
import { OpenPayPeriodDto } from './dto/open-pay-period.dto';
import { UpdatePayPeriodDto } from './dto/update-pay-period.dto';
import { PayPeriod } from './entities/pay-period.entity';
import { PayPeriodService } from './pay-period.service';

@Controller('pay-periods')
@ApiBearerAuth()
export class PayPeriodController {
    constructor(private readonly service: PayPeriodService) {}

    @Post()
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'Create a Pay Period record' })
    @ApiCreatedResponse({
        description: 'The record has been successfully created',
        type: PayPeriod,
    })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    async create(@Req() req: Request, @Body() payload: CreatePayPeriodDto) {
        const userId = getUserId(req);
        return await this.service.create(userId, deepTransformToShortDate(payload));
    }

    @Post('list')
    @UseGuards(AccessTokenGuard)
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({
        description: 'The found records',
        schema: { type: 'array', items: { $ref: getSchemaPath(PayPeriod) } },
    })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    async findAll(@Body() params: FindAllPayPeriodDto) {
        return await this.service.findAll(params);
    }

    @Post('current')
    @UseGuards(AccessTokenGuard)
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({ description: 'The found record', type: PayPeriod })
    @ApiNotFoundResponse({ description: 'Record not found' })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    async findCurrent(@Req() req: Request, @Body() params: FindCurrentPayPeriodDto) {
        const userId = getUserId(req);
        return await this.service.findCurrent(userId, params);
    }

    @Get(':id')
    @UseGuards(AccessTokenGuard)
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({ description: 'The found record', type: PayPeriod })
    @ApiNotFoundResponse({ description: 'Record not found' })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    async findOne(@Req() req: Request, @Param('id') id: string, @Query() params?: FindOnePayPeriodDto) {
        const userId = getUserId(req);
        return await this.service.findOne(userId, id, params);
    }

    @Patch(':id/:version')
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'Update a Pay Period record' })
    @ApiOkResponse({ description: 'The record has been successfully updated' })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    @ApiNotFoundResponse({ description: 'Not found' })
    async update(
        @Req() req: Request,
        @Param('id') id: string,
        @Param('version', ParseIntPipe) version: number,
        @Body() payload: UpdatePayPeriodDto,
    ): Promise<void> {
        const userId = getUserId(req);
        await this.service.update(userId, id, version, deepTransformToShortDate(payload));
    }

    @Delete(':id/:version')
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'Soft delete a Pay Period record' })
    @ApiOkResponse({ description: 'The record has been successfully deleted' })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    @ApiNotFoundResponse({ description: 'Not found' })
    async remove(
        @Req() req: Request,
        @Param('id') id: string,
        @Param('version', ParseIntPipe) version: number,
    ): Promise<void> {
        const userId = getUserId(req);
        await this.service.remove(userId, id, version);
    }

    @Post('close/:id/:version')
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'Close Pay Period' })
    @ApiCreatedResponse({
        description: 'The Pay Period has been successfully closed',
        type: PayPeriod,
    })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    async close(
        @Req() req: Request,
        @Param('id') id: string,
        @Param('version', ParseIntPipe) version: number,
        @Body() payload: ClosePayPeriodDto,
    ) {
        const userId = getUserId(req);
        return await this.service.close(userId, id, version, payload);
    }

    @Post('open/:id/:version')
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'Open Pay Period' })
    @ApiCreatedResponse({
        description: 'The Pay Period has been successfully opened',
        type: PayPeriod,
    })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    async open(
        @Req() req: Request,
        @Param('id') id: string,
        @Param('version', ParseIntPipe) version: number,
        @Body() payload: OpenPayPeriodDto,
    ) {
        const userId = getUserId(req);
        return await this.service.open(userId, id, version, payload);
    }
}
