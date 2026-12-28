import { IdGenerator } from '@/snowflake/snowflake.singleton';
import { Action, Resource, RoleType } from '@/types';
import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { BaseUserAccess } from '../common/base/user-access.abstract';
import { IUserAccessService } from '../common/base/user-access.interface';
import { CreateUserRoleDto } from './dto/create-user-role.dto';
import { FindAllUserRoleDto } from './dto/find-all-user-role.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UserRole } from './entities/user-role.entity';

@Injectable()
export class UserRoleService extends BaseUserAccess {
    public readonly resource = Resource.UserRole;

    constructor(
        @InjectRepository(UserRole) private repository: Repository<UserRole>,
        @Inject(IUserAccessService) readonly userAccess: IUserAccessService,
    ) {
        super(userAccess, Resource.UserRole);
    }

    async create(userId: string, dto: CreateUserRoleDto): Promise<string> {
        await this.requireAccessOrFail(userId, Action.Create);
        const id = IdGenerator.nextId();
        await this.repository.save({ id, ...dto, createdUserId: userId, updatedUserId: userId });
        return id;
    }

    async update(userId: string, id: string, version: number, payload: UpdateUserRoleDto): Promise<void> {
        await this.requireAccessOrFail(userId, Action.Update, { resourceId: id });
        await this.repository.update({ id, version }, { ...payload, updatedUserId: userId, updatedDate: new Date() });
    }

    async remove(userId: string, id: string, version: number): Promise<void> {
        await this.requireAccessOrFail(userId, Action.Remove, { resourceId: id });
        await this.repository.update({ id, version }, { deletedUserId: userId, deletedDate: new Date() });
    }

    async restore(userId: string, id: string, version: number): Promise<void> {
        await this.requireAccessOrFail(userId, Action.Restore, { resourceId: id });
        await this.repository.update({ id, version }, { deletedUserId: null, deletedDate: null });
    }

    async findAll(userId: string, params?: FindAllUserRoleDto): Promise<UserRole[]> {
        await this.requireAccessOrFail(userId, Action.Read);
        return await this.repository.find({
            where: { userId },
            relations: { company: !!params?.relations, role: !!params?.relations },
            withDeleted: !!params?.withDeleted,
        });
    }

    async findOne(userId: string, id: string): Promise<UserRole> {
        await this.requireAccessOrFail(userId, Action.Read, { resourceId: id });
        return await this.repository.findOneOrFail({ where: { id } });
    }

    async findOneByCompanyName(userId: string, name: string) {
        return await this.repository.findOne({
            relations: { company: true },
            where: { userId, company: { name } },
        });
    }

    async hasGlobalRole(userId: string, roleType: RoleType): Promise<boolean> {
        return (await this.repository.exists({
            where: {
                userId,
                role: {
                    type: roleType,
                },
                companyId: IsNull(),
            },
        })) as boolean;
    }

    async hasCompanyRole(userId: string, companyId: string, roleType: RoleType): Promise<boolean> {
        return (await this.repository.exists({
            where: {
                userId,
                companyId,
                role: {
                    type: roleType,
                },
            },
        })) as boolean;
    }

    async getUserCompanyRoleType(userId: string, companyId: string): Promise<RoleType> {
        const record = await this.repository.findOneOrFail({
            where: { userId, companyId },
            relations: { role: true },
        });
        if (!record.role?.type) {
            throw new NotFoundException('User role type not found.');
        }
        return record.role.type;
    }

    async getUserCompanyRoleTypeOrFail(userId: string, companyId: string): Promise<RoleType> {
        const roleType = await this.getUserCompanyRoleType(userId, companyId);
        if (!roleType) {
            throw new ForbiddenException(`User doesn't have access to the requested Company's resource.`);
        }
        return roleType;
    }

    async count(userId: string, companyId: string): Promise<number> {
        const { count } = await this.repository
            .createQueryBuilder('user_company')
            .select('COUNT(*)', 'count')
            .where('"userId" = :userId', { userId })
            .andWhere('"companyId" = :companyId', { companyId })
            .andWhere('"deletedDate" is null')
            .getRawOne();
        return Number(count);
    }

    async findAllByRoleType(userId: string, roleType: RoleType): Promise<UserRole[]> {
        await this.requireAccessOrFail(userId, Action.Read);
        return await this.repository.find({
            where: {
                role: {
                    type: roleType,
                },
                user: {
                    isActive: true,
                    deletedDate: IsNull(),
                },
                company: {
                    deletedDate: IsNull(),
                },
            },
        });
    }
}
