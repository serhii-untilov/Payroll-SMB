import useLocale from '@/hooks/context/useLocale';
import { useUpdateUser } from '@/hooks/queries/useUser';
import { AppMessage } from '@/types';
import { getDirtyValues } from '@/utils/getDirtyValues';
import { snackbarError, snackbarFormErrors } from '@/utils/snackbar';
import { PublicUserDataDto as User } from '@repo/openapi';
import { yupResolver } from '@hookform/resolvers/yup';
import { t } from 'i18next';
import { useCallback, useEffect, useMemo } from 'react';
import { SubmitHandler, useForm, useFormState } from 'react-hook-form';
import { InferType, object, string } from 'yup';

const useUserDetailsForm = ({ user }: { user: User }) => {
    const { setLanguage } = useLocale();
    const updateUser = useUpdateUser();
    const formSchema = useFormSchema();
    type FormType = InferType<typeof formSchema>;
    const {
        control,
        handleSubmit,
        reset,
        formState: { errors: formErrors },
    } = useForm({
        defaultValues: formSchema.cast(user),
        values: formSchema.cast(user),
        resolver: yupResolver<FormType>(formSchema),
        shouldFocusError: true,
    });
    const { dirtyFields, isDirty } = useFormState({ control });

    useEffect(() => snackbarFormErrors(t, formErrors), [formErrors]);

    const save = useCallback(
        async (data: FormType) => {
            if (!user.id) {
                throw new Error('User ID is not defined');
            }
            const dirtyValues = getDirtyValues(dirtyFields, data);
            return await updateUser.mutateAsync({
                id: user.id,
                dto: dirtyValues,
            });
        },
        [dirtyFields, updateUser, user.id],
    );

    const onSubmit = useCallback<SubmitHandler<FormType>>(
        async (data) => {
            if (!isDirty || !user) return;
            try {
                const response = await save(data);
                reset(response);
                setLanguage(response?.language);
            } catch (e: unknown) {
                snackbarError(e as AppMessage);
            }
        },
        [isDirty, reset, save, setLanguage, user],
    );

    const onCancel = useCallback(() => {
        reset(formSchema.cast(user));
    }, [formSchema, user, reset]);

    return { control, isDirty, handleSubmit, onSubmit, onCancel };
};

function useFormSchema() {
    return useMemo(
        () =>
            object().shape({
                firstName: string().required('First name is required'),
                lastName: string().required('Last name is required'),
                email: string().required('Email is required').email('Email is invalid'),
                language: string().nullable(),
            }),
        [],
    );
}

export default useUserDetailsForm;
