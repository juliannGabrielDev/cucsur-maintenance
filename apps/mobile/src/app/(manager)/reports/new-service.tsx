import NewReportForm from '@/components/reports/new-report-form';
import { DotBackground } from '@/components/ui/dot-background';
import TopAppBar from '@/components/ui/top-app-bar';
import { ReportType } from '@/types/domain.types';

export default function NewServiceScreen() {
  return (
    <>
      <TopAppBar />
      <DotBackground />
      <NewReportForm reportType={ReportType.SERVICE_REQUEST} />
    </>
  );
}
