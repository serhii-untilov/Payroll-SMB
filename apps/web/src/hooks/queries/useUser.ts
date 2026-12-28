import { api } from '@/api';
import { CreateUserDto, PublicUserDataDto, Resource, UpdateUserDto } from '@repo/openapi';
import { useMutation, useQuery } from '@tanstack/react-query';
import useInvalidateQueries from '../useInvalidateQueries';

const useGetUserList = () => {
    return useQuery<PublicUserDataDto[], Error>({
        queryKey: [Resource.User],
        queryFn: async () =>
            (await api.userFindAll()).data.sort((a: PublicUserDataDto, b: PublicUserDataDto) =>
                (a.email ?? '').toUpperCase().localeCompare((b.email ?? '').toUpperCase()),
            ),
    });
};

const useGetUser = (userId: string) => {
    return useQuery<PublicUserDataDto, Error>({
        queryKey: [Resource.User, { userId }],
        queryFn: async () => (await api.userFindOne(userId)).data,
        enabled: !!userId,
    });
};

const useGetCurrentUser = () => {
    return useQuery<PublicUserDataDto, Error>({
        queryKey: [Resource.User, 'current'],
        queryFn: async () => (await api.userFindCurrent()).data,
    });
};

const useCreateUser = () => {
    const { invalidateQueries } = useInvalidateQueries();
    return useMutation({
        mutationFn: async (dto: CreateUserDto): Promise<PublicUserDataDto> => (await api.userCreate(dto)).data,
        onSuccess: () => {
            invalidateQueries([Resource.User]);
        },
    });
};

type UpdateUser = {
    id: string;
    dto: UpdateUserDto;
};

const useUpdateUser = () => {
    const { invalidateQueries } = useInvalidateQueries();
    return useMutation({
        mutationFn: async ({ id, dto }: UpdateUser): Promise<PublicUserDataDto> => (await api.userUpdate(id, dto)).data,
        onSuccess: () => {
            invalidateQueries([Resource.User]);
        },
    });
};

const useRemoveUser = () => {
    const { invalidateQueries } = useInvalidateQueries();
    return useMutation({
        mutationFn: async (id: string) => (await api.userRemove(id)).data,
        onSuccess: () => {
            invalidateQueries([Resource.User]);
        },
    });
};

export { useCreateUser, useGetCurrentUser, useGetUser, useGetUserList, useRemoveUser, useUpdateUser };
