import { api } from '@/api';
import { useAuth } from '@/hooks/context/useAuth';
import useLocale from '@/hooks/context/useLocale';
import useInvalidateQueries from '@/hooks/useInvalidateQueries';
import { setCompactView } from '@/store/slices/compactViewSlice';
import { selectCompany, setCompany } from '@/store/slices/companySlice';
import { selectPayPeriod, setPayPeriod } from '@/store/slices/payPeriodSlice';
import { setServerEvent } from '@/store/slices/serverEventSlice';
import { selectThemeMode, setThemeMode } from '@/store/slices/themeModeSlice';
import { useAppDispatch, useAppSelector } from '@/store/store.hooks';
import { defaultTheme } from '@/themes/defaultTheme';
import { createTheme, responsiveFontSizes, useMediaQuery } from '@mui/material';
import { Resource } from '@repo/openapi';
import { useEffect, useMemo } from 'react';

export default function useApp() {
    const wideScreen = useMediaQuery('(min-width:900px)');
    const { user } = useAuth();
    const { locale } = useLocale();
    const company = useAppSelector(selectCompany);
    const payPeriod = useAppSelector(selectPayPeriod);
    const themeMode = useAppSelector(selectThemeMode);
    const dispatch = useAppDispatch();
    const { invalidateQueries } = useInvalidateQueries();

    const theme = useMemo(
        () => responsiveFontSizes(createTheme(defaultTheme(themeMode), locale.locale)),
        [locale.locale, themeMode],
    );

    useEffect(() => {}, [locale, themeMode, company, payPeriod]);

    useEffect(() => {
        dispatch(setCompactView(!wideScreen));
    }, [dispatch, wideScreen]);

    useEffect(() => {
        dispatch(setThemeMode(localStorage.getItem('themeMode')));
    }, [dispatch]);

    useEffect(() => {
        localStorage.setItem('themeMode', themeMode);
    }, [themeMode]);

    useEffect(() => {
        const initCompany = async () => {
            const companyId = localStorage.getItem('companyId');
            if (!user) {
                dispatch(setCompany(null));
                return;
            }
            let currentCompany = null;
            if (companyId) {
                try {
                    currentCompany = (await api.companyFindOne(companyId)).data;
                } catch {
                    localStorage.removeItem('companyId');
                }
            }
            if (!currentCompany) {
                try {
                    currentCompany = (await api.companyFindLast()).data ?? null;
                } catch {
                    currentCompany = null;
                }
            }
            dispatch(setCompany(currentCompany));
        };
        initCompany();
    }, [dispatch, user]);

    useEffect(() => {
        if (company?.id) {
            localStorage.setItem('companyId', company.id.toString());
        }
    }, [company]);

    useEffect(() => {
        const initPayPeriod = async () => {
            const payPeriod = company?.id
                ? (await api.payPeriodFindCurrent({ companyId: company.id })).data
                : undefined;
            dispatch(setPayPeriod(payPeriod));
        };
        initPayPeriod();
    }, [dispatch, company]);

    const eventSource = useMemo(() => {
        return company?.id ? new EventSource(`/api/server-events/company-stream/${company?.id}`) : null;
    }, [company]);

    useEffect(() => {
        if (!eventSource) return;
        eventSource.onmessage = async (event) => {
            if (event.data.includes('finished')) {
                invalidateQueries([
                    Resource.Company,
                    Resource.Department,
                    Resource.PayPeriod,
                    Resource.Position,
                    Resource.Person,
                    Resource.Task,
                    Resource.Payment,
                ]);
            }
            dispatch(setServerEvent(event.data));
        };
        return () => {
            eventSource.close();
        };
    }, [dispatch, eventSource, invalidateQueries]);

    return { theme };
}
