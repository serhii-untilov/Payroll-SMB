import { api } from '@/api';
import {
    CreateDepartmentDto,
    DepartmentListItemDto,
    DepartmentReadDto,
    IdDto,
    Resource,
    UpdateDepartmentDto,
} from '@repo/openapi';
import { useMutation, useQuery } from '@tanstack/react-query';
import useInvalidateQueries from '../useInvalidateQueries';

const useGetDepartment = (id: string) => {
    return useQuery<DepartmentReadDto, Error>({
        queryKey: [Resource.Department, { id }],
        queryFn: async () => (await api.departmentFindOne(id)).data,
        enabled: !!id,
    });
};

type DepartmentListParams = {
    companyId: string;
};

const useGetDepartmentList = (params: DepartmentListParams) => {
    return useQuery<DepartmentListItemDto[], Error>({
        queryKey: [Resource.Department, params],
        queryFn: async () => {
            const response = await api.departmentFindAll({
                filters: { companyId: [params.companyId] },
                page: { page: 1, limit: 100 },
            });
            return response.data.items.sort((a, b) => a.name.toUpperCase().localeCompare(b.name.toUpperCase()));
        },
        enabled: !!params.companyId,
    });
};

const useCreateDepartment = () => {
    const { invalidateQueries } = useInvalidateQueries();
    return useMutation({
        mutationFn: async (dto: CreateDepartmentDto): Promise<IdDto> => (await api.departmentCreate(dto)).data,
        onSuccess: () => {
            invalidateQueries([Resource.Department, Resource.Task]);
        },
    });
};

type UpdateDepartment = {
    id: string;
    version: number;
    dto: UpdateDepartmentDto;
};

const useUpdateDepartment = () => {
    const { invalidateQueries } = useInvalidateQueries();
    return useMutation({
        mutationFn: async ({ id, version, dto }: UpdateDepartment): Promise<void> => {
            await api.departmentUpdate(id, version, dto);
        },
        onSuccess: () => {
            invalidateQueries([Resource.Department]);
        },
    });
};

type RemoveDepartment = {
    id: string;
    version: number;
};

const useRemoveDepartment = () => {
    const { invalidateQueries } = useInvalidateQueries();
    return useMutation({
        mutationFn: async ({ id, version }: RemoveDepartment): Promise<void> => {
            await api.departmentRemove(id, version);
        },
        onSuccess: () => {
            invalidateQueries([Resource.Department, Resource.Task]);
        },
    });
};

export { useGetDepartment, useGetDepartmentList, useCreateDepartment, useUpdateDepartment, useRemoveDepartment };
