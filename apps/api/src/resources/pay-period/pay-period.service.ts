import { Action, PayPeriodState, Resource } from '@/types';
import { HttpException, HttpStatus, Inject, Injectable, NotFoundException, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { dateUTC, formatPeriod, monthBegin, monthEnd } from '@repo/shared';
import { add, addMonths, addYears, endOfYear, startOfYear, sub, subYears } from 'date-fns';
import { FindOneOptions, LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { BaseUserAccess } from '../common/base/user-access.abstract';
import { CompanyService } from '../company/company.service';
import { UserAccessService } from '../user-access/user-access.service';
import { ClosePayPeriodDto } from './dto/close-pay-period.dto';
import { CreatePayPeriodDto } from './dto/create-pay-period.dto';
import { FindAllPayPeriodDto } from './dto/find-all-pay-period.dto';
import { FindCurrentPayPeriodDto } from './dto/find-current-pay-period.dto';
import { FindOnePayPeriodDto } from './dto/find-one-pay-period.dto';
import { OpenPayPeriodDto } from './dto/open-pay-period.dto';
import { UpdatePayPeriodDto } from './dto/update-pay-period.dto';
import { defaultFieldList, PayPeriod } from './entities/pay-period.entity';

@Injectable()
export class PayPeriodService extends BaseUserAccess {
    constructor(
        @InjectRepository(PayPeriod) private repository: Repository<PayPeriod>,
        @Inject(forwardRef(() => UserAccessService)) public userAccessService: UserAccessService,
        @Inject(forwardRef(() => CompanyService)) private companyService: CompanyService,
    ) {
        super(userAccessService, Resource.PayPeriod);
    }

    async getCompanyId(entityId: string): Promise<string> {
        return (await this.repository.findOneOrFail({ where: { id: entityId }, withDeleted: true })).companyId;
    }

    async create(userId: string, payload: CreatePayPeriodDto): Promise<PayPeriod> {
        const existing = await this.repository.findOneBy({
            companyId: payload.companyId,
            dateFrom: payload.dateFrom,
            dateTo: payload.dateTo,
        });
        if (existing) {
            throw new HttpException(
                `Pay Period '${formatPeriod(payload.dateFrom, payload.dateTo)}' already exists.`,
                HttpStatus.CONFLICT,
            );
        }
        const intersection = await this.repository.findOneBy({
            companyId: payload.companyId,
            dateFrom: LessThanOrEqual(payload.dateTo),
            dateTo: MoreThanOrEqual(payload.dateFrom),
        });
        if (intersection) {
            throw new HttpException(
                `Pay Period '${formatPeriod(payload.dateFrom, payload.dateTo)}'
                intersects with period
                '${formatPeriod(intersection.dateFrom, intersection.dateTo)}'.`,
                HttpStatus.CONFLICT,
            );
        }
        return await this.repository.save({
            ...payload,
            createdUserId: userId,
            updatedUserId: userId,
        });
    }

    async findAll(params: FindAllPayPeriodDto): Promise<PayPeriod[]> {
        const { companyId, dateFrom, dateTo, fullFieldList, relations } = params;
        if (companyId) {
            return await this.repository.find({
                ...(fullFieldList ? {} : defaultFieldList),
                where: {
                    companyId: companyId,
                    ...(dateFrom ? { dateFrom: MoreThanOrEqual(dateFrom) } : {}),
                    ...(dateTo ? { dateTo: LessThanOrEqual(dateTo) } : {}),
                },
                relations: {
                    company: relations,
                },
                order: { dateFrom: 'ASC' },
            });
        } else {
            // Fake period list for creating company
            const dateFrom = subYears(startOfYear(new Date()), 1);
            const dateTo = addYears(endOfYear(dateFrom), 1);
            return getPeriodList(dateFrom, dateTo);
        }
    }

    async findOne(userId: string, id: string, params?: FindOnePayPeriodDto): Promise<PayPeriod> {
        await this.requireAccessOrFail(userId, Action.Read, { resourceId: id });
        return await this.repository.findOneOrFail({
            where: { id },
            relations: { company: params?.relations ?? true },
            ...(params?.fullFieldList ? {} : defaultFieldList),
        });
    }

    async findOneBy(params: FindOneOptions<PayPeriod>): Promise<PayPeriod> {
        const found = await this.repository.findOne(params);
        if (!found) throw new NotFoundException('Pay Period not found');
        return found;
    }

    async update(userId: string, id: string, version: number, payload: UpdatePayPeriodDto): Promise<void> {
        await this.requireAccessOrFail(userId, Action.Update, { resourceId: id });
        await this.repository.update({ id, version }, { ...payload, updatedUserId: userId, updatedDate: new Date() });
        await this.repository.findOneOrFail({ where: { id } });
    }

    async remove(userId: string, id: string, version: number): Promise<void> {
        await this.requireAccessOrFail(userId, Action.Remove, { resourceId: id });
        await this.repository.update({ id, version }, { deletedDate: new Date(), deletedUserId: userId });
    }

    async delete(ids: string[]): Promise<void> {
        if (ids.length) {
            await this.repository.delete(ids);
        }
    }

    async findCurrent(userId: string, params: FindCurrentPayPeriodDto): Promise<PayPeriod> {
        const { companyId, fullFieldList, relations } = params;
        if (!companyId) {
            return Object.assign(new PayPeriod(), {
                id: null,
                companyId: null,
                dateFrom: monthBegin(new Date()),
                dateTo: monthEnd(new Date()),
                state: PayPeriodState.Opened,
            });
        }
        const company = await this.companyService.findOne(userId, companyId);
        const options = {
            where: { companyId: company.id, dateFrom: company.payPeriod },
            relations: { company: relations },
            ...(fullFieldList ? {} : defaultFieldList),
        };
        const payPeriod = await this.repository.findOneOrFail(options);
        return payPeriod;
    }

    async countClosed(companyId: string): Promise<number> {
        const { count } = await this.repository
            .createQueryBuilder('pay_period')
            .select('COUNT(*)', 'count')
            .where('"companyId" = :companyId', { companyId })
            .andWhere('"deletedDate" is null')
            .andWhere('"state" = :state', { state: PayPeriodState.Closed })
            .getRawOne();
        return Number(count);
    }

    async close(userId: string, id: string, version: number, _payload: ClosePayPeriodDto): Promise<PayPeriod> {
        await this.requireAccessOrFail(userId, Action.Update, { resourceId: id });
        const current = await this.repository.findOneOrFail({ where: { id } });
        const company = await this.companyService.findOne(userId, current.companyId);
        if (company.payPeriod.getTime() !== current.dateFrom.getTime()) {
            throw new HttpException(
                `The record doesn't current period. Try again after reloading.`,
                HttpStatus.CONFLICT,
            );
        }
        const nextDateFrom = dateUTC(add(current.dateTo, { days: 1 }));
        const next = await this.repository.findOneOrFail({
            where: { companyId: current.companyId, dateFrom: nextDateFrom },
        });
        if (current.state !== PayPeriodState.Closed) {
            await this.repository.update(
                { id, version: version },
                { state: PayPeriodState.Closed, updatedUserId: userId, updatedDate: new Date() },
            );
        }
        if (next.state !== PayPeriodState.Opened) {
            await this.repository.update(
                { id: next.id, version: next.version },
                { state: PayPeriodState.Opened, updatedUserId: userId, updatedDate: new Date() },
            );
        }
        await this.companyService.update(userId, company.id, company.version, { payPeriod: next.dateFrom });
        return await this.repository.findOneOrFail({ where: { id: next.id } });
    }

    async open(userId: string, id: string, version: number, _payload: OpenPayPeriodDto): Promise<PayPeriod> {
        await this.requireAccessOrFail(userId, Action.Update, { resourceId: id });
        const current = await this.repository.findOneOrFail({ where: { id } });
        if (current.state !== PayPeriodState.Opened) {
            throw new HttpException('The given period is not opened.', HttpStatus.CONFLICT);
        }
        const company = await this.companyService.findOne(userId, current.companyId);
        if (company.payPeriod.getTime() !== current.dateFrom.getTime()) {
            throw new HttpException(
                `The record doesn't current period. Try again after reloading.`,
                HttpStatus.CONFLICT,
            );
        }
        const priorDateTo = dateUTC(sub(current.dateFrom, { days: 1 }));
        const prior = await this.repository.findOneOrFail({
            where: { companyId: current.companyId, dateTo: priorDateTo },
        });
        if (prior.state !== PayPeriodState.Opened) {
            await this.repository.update(
                { id: prior.id, version: prior.version },
                { state: PayPeriodState.Opened, updatedUserId: userId, updatedDate: new Date() },
            );
        }
        await this.repository.update(
            { id, version },
            { state: PayPeriodState.Closed, updatedUserId: userId, updatedDate: new Date() },
        );
        await this.companyService.update(userId, company.id, company.version, { payPeriod: prior.dateFrom });
        return await this.repository.findOneOrFail({ where: { id: prior.id } });
    }
}

function getPeriodList(dateFrom: Date, dateTo: Date): PayPeriod[] {
    const periodList: PayPeriod[] = [];
    for (let d = monthBegin(dateFrom); d.getTime() < monthEnd(dateTo).getTime(); d = addMonths(d, 1)) {
        const period = Object.assign({
            id: 0,
            companyId: 0,
            dateFrom: monthBegin(d),
            dateTo: monthEnd(d),
            state: PayPeriodState.Opened,
        });
        periodList.push(period);
    }
    return periodList;
}
