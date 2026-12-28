import { Link } from '@/components/layout/Link';
import { PayPeriod } from '@repo/openapi';
import { Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import usePayrollCalcDate from '../hooks/usePayrollCalcDate';

const PayrollCalcDate = ({ payPeriod }: { payPeriod: PayPeriod }) => {
    const payrollCalcDate = usePayrollCalcDate(payPeriod.updatedDate);
    const { t } = useTranslation();
    const label = t('Calculation was completed');

    return (
        <Link to={'/payroll?tab-index=0&return=true'}>
            <Typography sx={{ textAlign: 'end', display: 'inline' }}>{label}: </Typography>{' '}
            <Typography
                sx={{
                    display: 'inline',
                    fontWeight: 'medium',
                }}
            >
                {payrollCalcDate}
            </Typography>
        </Link>
    );
};

export default PayrollCalcDate;
