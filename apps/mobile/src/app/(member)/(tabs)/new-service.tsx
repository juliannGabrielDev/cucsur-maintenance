import NewReportForm from '@/components/reports/new-report-form';
import { ReportType } from '@/types/domain.types';

export default function NewServiceScreen() {
	return <NewReportForm reportType={ReportType.SERVICE_REQUEST} />;
}
