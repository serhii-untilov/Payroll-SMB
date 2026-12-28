import { api } from '@/api';
import { JobListItemDto, JobReadDto, Resource } from '@repo/openapi';
import { useQuery } from '@tanstack/react-query';

const useGetJob = (id: string) => {
    return useQuery<JobReadDto, Error>({
        queryKey: [Resource.Job, { id }],
        queryFn: async () => (await api.jobFindOne(id)).data,
        enabled: !!id,
    });
};

const useGetJobList = () => {
    return useQuery<JobListItemDto[], Error>({
        queryKey: [Resource.Job, 'list'],
        queryFn: async () => (await api.jobFindAll({ page: { page: 1, limit: 100 } })).data.items,
    });
};

export { useGetJob, useGetJobList };
