import { api } from '@/api';
import { useRemoveUserCompany, useRestoreUserCompany } from '@/hooks/queries/useUserCompany';
import { selectCompany, setCompany } from '@/store/slices/companySlice';
import { useAppDispatch, useAppSelector } from '@/store/store.hooks';
import { snackbarError } from '@/utils/snackbar';
import { GridColDef, GridRowSelectionModel } from '@mui/x-data-grid';
import { UserRole as UserCompany } from '@repo/openapi';
import { date2view } from '@repo/shared';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

interface Params {
    userCompanies: UserCompany[];
    rowSelectionModel: GridRowSelectionModel;
    setRowSelectionModel: any;
    gridRef: any;
    showDeleted: boolean;
    setShowDeleted: (showDeleted: boolean) => void;
}

const useUserCompanyList = (params: Params) => {
    const { userCompanies, rowSelectionModel, setRowSelectionModel, showDeleted } = params;
    const { t } = useTranslation();
    const currentCompany = useAppSelector(selectCompany);
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const removeUserCompany = useRemoveUserCompany();
    const restoreUserCompany = useRestoreUserCompany();
    const columns = useColumns();

    const onAddCompany = () => {
        navigate(`/profile/company/?tab-index=0&return=true`);
    };

    const onSelectCompany = async (companyId: string) => {
        dispatch(setCompany((await api.companyFindOne(companyId)).data));
        navigate(`/company/${companyId}?tab-index=0&return=true`);
    };

    const onDeleteCompany = async () => {
        let attemptToDeleteCurrentCompany = false;
        for (const id of notDeletedSelection()) {
            const userCompany = userCompanies?.find((o) => o.id === id);
            const companyId = userCompany?.companyId;
            if (companyId !== currentCompany?.id) {
                await removeUserCompany.mutateAsync({ id, version: userCompany!.version });
            } else {
                attemptToDeleteCurrentCompany = true;
            }
        }
        setRowSelectionModel([]);
        if (attemptToDeleteCurrentCompany) {
            snackbarError({ message: t('Deleting the current company is not allowed') });
        }
    };

    const deletedSelection = (): string[] => {
        return rowSelectionModel
            .map(String)
            .filter((id) => userCompanies?.find((userCompany) => userCompany.id === id && userCompany.deletedDate));
    };

    const notDeletedSelection = (): string[] => {
        return rowSelectionModel
            .map(String)
            .filter((id) =>
                userCompanies?.find((userCompany) => userCompany.id === id && userCompany.deletedDate === null),
            )
            .map((o) => o);
    };

    const onRestoreDeleted = async () => {
        for (const id of deletedSelection()) {
            const userCompany = userCompanies?.find((o) => o.id === id);
            if (userCompany) {
                await restoreUserCompany.mutateAsync({ id, version: userCompany.version });
            }
        }
        setRowSelectionModel([]);
    };

    const onShowDeleted = async () => {
        params.setShowDeleted(!showDeleted);
    };

    const getRowStatus = (params: any): string => {
        return params.row?.deletedDate
            ? 'Deleted'
            : params.row?.companyId === currentCompany?.id
              ? 'Current'
              : 'Normal';
    };

    return {
        columns,
        onAddCompany,
        onSelectCompany,
        onDeleteCompany,
        deletedSelection,
        notDeletedSelection,
        onRestoreDeleted,
        onShowDeleted,
        getRowStatus,
    };
};

function useColumns() {
    const { t } = useTranslation();
    return useMemo<GridColDef[]>(
        () => [
            {
                field: 'companyName',
                headerName: t('Company'),
                type: 'string',
                width: 400,
                sortable: true,
                valueGetter: (params) => {
                    return params.row.company?.name;
                },
            },
            {
                field: 'roleName',
                headerName: t('User Role'),
                type: 'string',
                width: 400,
                sortable: true,
                valueGetter: (params) => {
                    return params.row.role?.name ?? '';
                },
            },
            {
                field: 'payPeriod',
                headerName: t('Pay Period'),
                type: 'string',
                width: 200,
                sortable: true,
                valueGetter: (params) => {
                    return date2view(params.row.company?.payPeriod);
                },
            },
            {
                field: 'dateFrom',
                headerName: t('Date From'),
                type: 'string',
                width: 200,
                sortable: true,
                valueGetter: (params) => {
                    return date2view(params.row.company?.dateFrom);
                },
            },

            {
                field: 'dateTo',
                headerName: t('Date To'),
                type: 'string',
                width: 200,
                sortable: true,
                valueGetter: (params) => {
                    return date2view(params.row.company?.dateTo);
                },
            },
        ],
        [t],
    );
}

export default useUserCompanyList;
