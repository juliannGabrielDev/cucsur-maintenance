import ManagerReportHistoryScreen from '@/components/reports/manager-report-history.screen';
import { DotBackground } from '@/components/ui/dot-background';
import TopAppBar from '@/components/ui/top-app-bar';
import { ReportType } from '@/types/domain.types';

export default function ManagerServicesHistoryScreen() {
	return (
		<>
			<TopAppBar />
			<DotBackground />
			<ManagerReportHistoryScreen
				reportType={ReportType.SERVICE_REQUEST}
			/>
		</>
	);
}
