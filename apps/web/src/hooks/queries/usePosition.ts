import { api } from '@/api';
import {
    CreatePositionDto,
    FindAllPositionBalanceDto,
    FindAllPositionDto,
    FindPositionByPersonDto,
    Position,
    PositionBalanceExtendedDto,
    Resource,
    UpdatePositionDto,
} from '@repo/openapi';
import { MAX_SEQUENCE_NUMBER } from '@repo/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import useInvalidateQueries from '../useInvalidateQueries';

type FindOnePositionParams = {
    onDate?: Date;
    onPayPeriodDate?: Date;
    relations?: boolean;
    withDeleted?: boolean;
};

const useGetPosition = (positionId: string, params?: FindOnePositionParams) => {
    return useQuery<Position, Error>({
        queryKey: [Resource.Position, { positionId, ...params }],
        queryFn: async () =>
            (
                await api.positionsFindOne(
                    positionId,
                    params?.onDate,
                    params?.onPayPeriodDate,
                    params?.relations,
                    params?.withDeleted,
                )
            ).data,
        enabled: !!positionId,
    });
};

const useGetPositionList = (params: FindAllPositionDto) => {
    return useQuery<Position[], Error>({
        queryKey: [Resource.Position, params],
        queryFn: async () =>
            (await api.positionsFindAll(params)).data.sort(
                (a, b) => (Number(a.cardNumber) || MAX_SEQUENCE_NUMBER) - (Number(b.cardNumber) || MAX_SEQUENCE_NUMBER),
            ),
        enabled: !!params?.companyId,
    });
};

const useGetPositionBalanceList = (params: FindAllPositionBalanceDto) => {
    return useQuery<PositionBalanceExtendedDto[], Error>({
        queryKey: [Resource.Position, 'balanceExtended', params],
        queryFn: async () => {
            return (await api.positionsFindBalance(params)).data.sort(
                (a, b) => (Number(a.cardNumber) || MAX_SEQUENCE_NUMBER) - (Number(b.cardNumber) || MAX_SEQUENCE_NUMBER),
            );
        },
        enabled: !!params.companyId && !!params.payPeriod,
    });
};

const useGetPositionByPerson = (params: Partial<FindPositionByPersonDto>) => {
    const { companyId, personId } = params;
    return useQuery<Position | null, Error>({
        queryKey: [Resource.Position, params],
        queryFn: async () => {
            return companyId && personId
                ? ((
                      await api.positionsFindFirstByPersonId({
                          ...params,
                          companyId,
                          personId,
                      })
                  ).data ?? null)
                : null;
        },
    });
};

const useCreatePosition = () => {
    const { invalidateQueries } = useInvalidateQueries();
    return useMutation({
        mutationFn: async (dto: CreatePositionDto): Promise<Position> => (await api.positionsCreate(dto)).data,
        onSuccess: () => {
            invalidateQueries([Resource.Position, Resource.Task]);
        },
    });
};

type UpdatePosition = {
    id: string;
    version: number;
    dto: UpdatePositionDto;
};

type RemovePosition = {
    id: string;
    version: number;
};

const useUpdatePosition = () => {
    const { invalidateQueries } = useInvalidateQueries();
    return useMutation({
        mutationFn: async ({ id, version, dto }: UpdatePosition): Promise<Position> =>
            (await api.positionsUpdate(id, version, dto)).data,
        onSuccess: () => {
            invalidateQueries([Resource.Position, Resource.Task]);
        },
    });
};

const useRemovePosition = () => {
    const { invalidateQueries } = useInvalidateQueries();
    return useMutation({
        mutationFn: async ({ id, version }: RemovePosition) => (await api.positionsRemove(id, version)).data,
        onSuccess: () => {
            invalidateQueries([Resource.Position, Resource.Task]);
        },
    });
};

export {
    useCreatePosition,
    useGetPosition,
    useGetPositionBalanceList,
    useGetPositionByPerson,
    useGetPositionList,
    useRemovePosition,
    useUpdatePosition,
};
