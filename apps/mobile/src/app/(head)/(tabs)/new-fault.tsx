import NewReportForm from '@/components/reports/new-report-form';
import { ReportType } from '@/types/domain.types';

export default function NewFaultScreen() {
	return <NewReportForm reportType={ReportType.FAULT} />;
}
