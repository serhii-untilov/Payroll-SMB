import { AccessTokenGuard } from '@/guards';
import { RoleType } from '@/types';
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
import { Request } from 'express';
import { IdDto } from '../common/dto/id.dto';
import { CreateUserRoleDto } from './dto/create-user-role.dto';
import { FindAllUserRoleDto } from './dto/find-all-user-role.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UserRole } from './entities/user-role.entity';
import { UserRoleService } from './user-role.service';

@Controller('user-roles')
@ApiBearerAuth()
export class UserRoleController {
    constructor(private readonly service: UserRoleService) {}

    @Post()
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'Create a user role' })
    @ApiCreatedResponse({
        description: 'The record has been successfully created',
        type: IdDto,
    })
    async create(@Req() req: Request, @Body() dto: CreateUserRoleDto): Promise<IdDto> {
        const userId = getUserId(req);
        const id = await this.service.create(userId, dto);
        return { id };
    }

    @Get()
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'List user roles' })
    @ApiOkResponse({
        description: 'The found records',
        schema: { type: 'array', items: { $ref: getSchemaPath(UserRole) } },
    })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    async findAll(@Req() req: Request, @Query() params?: FindAllUserRoleDto): Promise<UserRole[]> {
        const userId = getUserId(req);
        return await this.service.findAll(userId, params);
    }

    @Get('has-global-role/:roleType')
    @UseGuards(AccessTokenGuard)
    async hasGlobalRole(@Req() req: Request, @Param('roleType') roleType: RoleType): Promise<boolean> {
        const userId = getUserId(req);
        return await this.service.hasGlobalRole(userId, roleType);
    }

    @Get(':id')
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'Get a user role' })
    @ApiOkResponse({ description: 'The found record', type: UserRole })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    @ApiNotFoundResponse({ description: 'Not found' })
    async findOne(@Req() req: Request, @Param('id') id: string): Promise<UserRole> {
        const userId = getUserId(req);
        return await this.service.findOne(userId, id);
    }

    @Patch(':id/:version')
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'Update a user role' })
    @ApiOkResponse({ description: 'The record has been successfully updated' })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    @ApiNotFoundResponse({ description: 'Not found' })
    async update(
        @Req() req: Request,
        @Param('id') id: string,
        @Param('version', ParseIntPipe) version: number,
        @Body() payload: UpdateUserRoleDto,
    ): Promise<void> {
        const userId = getUserId(req);
        await this.service.update(userId, id, version, payload);
    }

    @Delete(':id/:version')
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'Soft delete a user role' })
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

    @Post(':id/restore/:version')
    @UseGuards(AccessTokenGuard)
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Restore a user role' })
    @ApiOkResponse({ description: 'The record has been successfully restored' })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    @ApiNotFoundResponse({ description: 'Not found' })
    async restore(
        @Req() req: Request,
        @Param('id') id: string,
        @Param('version', ParseIntPipe) version: number,
    ): Promise<void> {
        const userId = getUserId(req);
        await this.service.restore(userId, id, version);
    }
}
