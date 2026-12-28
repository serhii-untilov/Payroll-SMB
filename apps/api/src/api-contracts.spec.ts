import { ValidationPipe } from '@nestjs/common';
import { AuthDto } from './auth/dto/auth.dto';
import { FILTER_META_KEY } from './resources/common/db/filter.decorators';
import { CompanyMapper } from './resources/company/mappers/company.mapper';
import { ListCompaniesQueryDto } from './resources/company/dto/list-companies-query.dto';
import { DepartmentMapper } from './resources/department/mappers/department.mapper';
import { DepartmentService } from './resources/department/department.service';
import { ListDepartmentsQueryDto } from './resources/department/dto/list-departments-query.dto';
import { JobMapper } from './resources/job/mappers/job.mapper';
import { ListJobsQueryDto } from './resources/job/dto/list-jobs-query.dto';
import { FindAllPayPeriodDto } from './resources/pay-period/dto/find-all-pay-period.dto';
import { FindCurrentPayPeriodDto } from './resources/pay-period/dto/find-current-pay-period.dto';
import { FindAllPaymentDto } from './resources/payments/dto/find-all-payment.dto';
import { FindOnePaymentDto } from './resources/payments/dto/find-one-payment.dto';
import { ListPersonsQueryDto } from './resources/person/dto/list-persons-query.dto';
import { PersonMapper } from './resources/person/mappers/person.mapper';
import { FindAllPositionDto } from './resources/positions/dto/find-all-position.dto';
import { FindOnePositionDto } from './resources/positions/dto/find-one-position.dto';
import { FindAllTaskDto } from './resources/tasks/dto/find-all-task.dto';
import { FindAllUserRoleDto } from './resources/user-role/dto/find-all-user-role.dto';
import { UserRoleService } from './resources/user-role/user-role.service';
import { CreateUserDto } from './resources/user/dto/create-user.dto';
import { User } from './resources/user/entities/user.entity';
import { UserService } from './resources/user/user.service';

describe('API v2.01.000 Contract Fixes', () => {
    const pipe = new ValidationPipe({ whitelist: true, transform: true });

    describe('ValidationPipe whitelist preservation', () => {
        it('preserves AuthDto fields', async () => {
            const result = await pipe.transform(
                { email: 'user@example.com', password: 'secret', rememberMe: true, extra: 'drop' },
                { type: 'body', metatype: AuthDto },
            );
            expect(result).toEqual({ email: 'user@example.com', password: 'secret', rememberMe: true });
        });

        it('preserves CreateUserDto fields without roleId for public registration', async () => {
            const result = await pipe.transform(
                { firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com', password: 'secret' },
                { type: 'body', metatype: CreateUserDto },
            );
            expect(result).toEqual({
                firstName: 'Jane',
                lastName: 'Doe',
                email: 'jane@example.com',
                password: 'secret',
            });
        });

        it('preserves nested ListDepartmentsQueryDto filters with Filter metadata intact', async () => {
            const result = (await pipe.transform(
                {
                    filters: { companyId: ['7234567890123456789'] },
                    page: { page: 1, limit: 100 },
                },
                { type: 'body', metatype: ListDepartmentsQueryDto },
            )) as ListDepartmentsQueryDto;
            expect(result.filters?.companyId).toEqual(['7234567890123456789']);
            expect(result.page).toEqual({ page: 1, limit: 100 });
            expect(Reflect.getMetadata(FILTER_META_KEY, result.filters!, 'companyId')).toEqual({
                type: 'in',
                field: 'companyId',
            });
        });

        it('preserves nested ListCompaniesQueryDto, ListJobsQueryDto, and ListPersonsQueryDto', async () => {
            const companies = await pipe.transform(
                { search: { name: 'Acme' }, page: { page: 1, limit: 50 } },
                { type: 'body', metatype: ListCompaniesQueryDto },
            );
            expect(companies.search?.name).toBe('Acme');
            expect(companies.page?.limit).toBe(50);

            const jobs = await pipe.transform(
                { search: { name: 'Dev' }, page: { page: 1, limit: 100 } },
                { type: 'body', metatype: ListJobsQueryDto },
            );
            expect(jobs.search?.name).toBe('Dev');
            expect(jobs.page?.limit).toBe(100);

            const persons = await pipe.transform(
                { search: { lastName: 'Smith' }, page: { page: 1, limit: 100 } },
                { type: 'body', metatype: ListPersonsQueryDto },
            );
            expect(persons.search?.lastName).toBe('Smith');
            expect(persons.page?.limit).toBe(100);
        });

        it('preserves FindAll* and FindCurrent* DTOs used by frontend queries', async () => {
            const payPeriods = await pipe.transform(
                { companyId: '7234567890123456789', relations: true, fullFieldList: true },
                { type: 'body', metatype: FindAllPayPeriodDto },
            );
            expect(payPeriods).toEqual({ companyId: '7234567890123456789', relations: true, fullFieldList: true });

            const currentPayPeriod = await pipe.transform(
                { companyId: '7234567890123456789', fullFieldList: true },
                { type: 'body', metatype: FindCurrentPayPeriodDto },
            );
            expect(currentPayPeriod).toEqual({ companyId: '7234567890123456789', fullFieldList: true });

            const payments = await pipe.transform(
                { companyId: '7234567890123456789', payPeriod: '2026-01-01', relations: true },
                { type: 'body', metatype: FindAllPaymentDto },
            );
            expect(payments.companyId).toBe('7234567890123456789');
            expect(payments.payPeriod).toBeInstanceOf(Date);

            const positions = await pipe.transform(
                { companyId: '7234567890123456789', employeesOnly: true, relations: true },
                { type: 'body', metatype: FindAllPositionDto },
            );
            expect(positions).toEqual({ companyId: '7234567890123456789', employeesOnly: true, relations: true });

            const tasks = await pipe.transform(
                { companyId: '7234567890123456789', onPayPeriodDate: '2026-01-01' },
                { type: 'body', metatype: FindAllTaskDto },
            );
            expect(tasks.companyId).toBe('7234567890123456789');
            expect(tasks.onPayPeriodDate).toBeInstanceOf(Date);
        });

        it('parses boolean query strings accurately for GET query DTOs', async () => {
            const userRoleQuery = await pipe.transform(
                { relations: 'true', withDeleted: 'false' },
                { type: 'query', metatype: FindAllUserRoleDto },
            );
            expect(userRoleQuery).toEqual({ relations: true, withDeleted: false });

            const paymentQuery = await pipe.transform(
                { relations: 'true', withDeleted: 'false' },
                { type: 'query', metatype: FindOnePaymentDto },
            );
            expect(paymentQuery).toEqual({ relations: true, withDeleted: false });

            const positionQuery = await pipe.transform(
                { relations: 'true', onPayPeriodDate: '2026-01-01', withDeleted: 'false' },
                { type: 'query', metatype: FindOnePositionDto },
            );
            expect(positionQuery.relations).toBe(true);
            expect(positionQuery.withDeleted).toBe(false);
            expect(positionQuery.onPayPeriodDate).toBeInstanceOf(Date);
        });
    });

    describe('Mapper & Service regression fixes', () => {
        it('PersonMapper builds fullName in Last First Middle order', () => {
            const mapper = new PersonMapper();
            const dto = mapper.toReadDto({
                id: '1',
                firstName: 'John',
                lastName: 'Doe',
                middleName: 'M',
                birthDate: null,
                taxId: '1234567890',
                gender: null,
                phone: null,
                email: null,
                version: 1,
            } as any);
            expect(dto.fullName).toBe('Doe John M');
        });

        it('mappers map list items without losing this binding', () => {
            const companyMapper = new CompanyMapper();
            const departmentMapper = new DepartmentMapper();
            const jobMapper = new JobMapper();
            expect([companyMapper.toListItemDto({ id: '1', name: 'C', version: 1 } as any)][0].name).toBe('C');
            expect([departmentMapper.toListItemDto({ id: '1', name: 'D', version: 1 } as any)][0].name).toBe('D');
            expect([jobMapper.toListItemDto({ id: '1', name: 'J', version: 1 } as any)][0].name).toBe('J');
        });

        it('UserService.toPublic omits passwordHash and refreshToken', () => {
            const service = new UserService({} as any, {} as any, {} as any, {} as any);
            const pub = service.toPublic({
                id: '7234567890123456789',
                firstName: 'A',
                lastName: 'B',
                email: 'a@b.com',
                passwordHash: 'secret-hash',
                refreshToken: 'secret-token',
                isActive: true,
                language: 'en',
                version: 1,
            } as User);
            expect((pub as any).passwordHash).toBeUndefined();
            expect((pub as any).refreshToken).toBeUndefined();
            expect(pub.email).toBe('a@b.com');
        });

        it('DepartmentService.findOne filters by u.userId instead of u.id', async () => {
            const qb: any = {
                innerJoinAndSelect: jest.fn().mockReturnThis(),
                innerJoin: jest.fn().mockReturnThis(),
                leftJoinAndSelect: jest.fn().mockReturnThis(),
                where: jest.fn().mockReturnThis(),
                andWhere: jest.fn().mockReturnThis(),
                getOneOrFail: jest.fn().mockResolvedValue({
                    id: '10',
                    name: 'Eng',
                    companyId: '20',
                    version: 1,
                }),
            };
            const repo: any = { createQueryBuilder: jest.fn().mockReturnValue(qb) };
            const userAccess: any = {
                requireAccessOrFail: jest.fn().mockResolvedValue(undefined),
                isAllowed: jest.fn().mockResolvedValue(true),
            };
            const service = new DepartmentService(repo, userAccess, {} as any, new DepartmentMapper());
            jest.spyOn(service as any, 'requireAccessOrFail').mockResolvedValue(undefined);

            await service.findOne('999', '10');
            expect(qb.andWhere).toHaveBeenCalledWith('u.userId = :userId', { userId: '999' });
        });

        it('UserRoleService.findAll forwards relations and withDeleted options', async () => {
            const repo: any = { find: jest.fn().mockResolvedValue([]) };
            const service = new UserRoleService(repo, {} as any);
            jest.spyOn(service as any, 'requireAccessOrFail').mockResolvedValue(undefined);

            await service.findAll('999', { relations: true, withDeleted: true });
            expect(repo.find).toHaveBeenCalledWith({
                where: { userId: '999' },
                relations: { company: true, role: true },
                withDeleted: true,
            });
        });
    });
});
