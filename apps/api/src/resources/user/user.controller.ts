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
    Patch,
    Post,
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
import { CreateUserDto } from './dto/create-user.dto';
import { PublicUserDataDto } from './dto/public-user-data.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserService } from './user.service';

@Controller('users')
@ApiBearerAuth()
export class UserController {
    constructor(private readonly usersService: UserService) {}

    @Post()
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'Create a user' })
    @ApiCreatedResponse({
        description: 'The record has been successfully created',
        type: PublicUserDataDto,
    })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    async create(@Req() req: Request, @Body() payload: CreateUserDto): Promise<PublicUserDataDto> {
        const userId: string = getUserId(req);
        const user = await this.usersService.create(userId, payload);
        return this.usersService.toPublic(user);
    }

    @Get()
    @UseGuards(AccessTokenGuard)
    @ApiOkResponse({
        description: 'The found records',
        schema: { type: 'array', items: { $ref: getSchemaPath(PublicUserDataDto) } },
    })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    async findAll(@Req() req: Request): Promise<PublicUserDataDto[]> {
        const userId: string = getUserId(req);
        const users = await this.usersService.findAll(userId);
        return users.map((user) => this.usersService.toPublic(user));
    }

    @Post('current')
    @UseGuards(AccessTokenGuard)
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({ description: 'The found record', type: PublicUserDataDto })
    @ApiNotFoundResponse({ description: 'Record not found' })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    async findCurrent(@Req() req: Request): Promise<PublicUserDataDto> {
        const id: string = getUserId(req);
        const user = await this.usersService.findOneOrFail({
            where: { id },
        });
        return this.usersService.toPublic(user);
    }

    @Get(':id')
    @UseGuards(AccessTokenGuard)
    @ApiOkResponse({ description: 'The found record', type: PublicUserDataDto })
    @ApiNotFoundResponse({ description: 'Record not found' })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    async findOne(@Param('id') id: string): Promise<PublicUserDataDto> {
        const user = await this.usersService.findOneOrFail({
            where: { id },
        });
        return this.usersService.toPublic(user);
    }

    @Patch(':id')
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'Update user' })
    @ApiOkResponse({ description: 'The updated record', type: PublicUserDataDto })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    @ApiNotFoundResponse({ description: 'Not found' })
    async update(
        @Req() req: Request,
        @Param('id') id: string,
        @Body() payload: UpdateUserDto,
    ): Promise<PublicUserDataDto> {
        const userId = getUserId(req);
        const user = await this.usersService.update(userId, id, payload);
        return this.usersService.toPublic(user);
    }

    @Delete(':id')
    @UseGuards(AccessTokenGuard)
    @ApiOperation({ summary: 'Soft delete a user' })
    @ApiOkResponse({
        description: 'The record has been successfully deleted',
        type: PublicUserDataDto,
    })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    @ApiNotFoundResponse({ description: 'Not found' })
    async remove(@Req() req: Request, @Param('id') id: string): Promise<PublicUserDataDto> {
        const userId = getUserId(req);
        const user = await this.usersService.remove(userId, id);
        return this.usersService.toPublic(user);
    }
}
