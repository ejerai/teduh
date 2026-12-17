import { ReportActivity } from "@/components/report-activity";
import { ReportExport } from "@/components/report-export";
import { ReportPanel } from "@/components/report-panel";
import { getHistory, getResidents } from "@/lib/data";
import { getMedicalRoomReport } from "@/lib/report-data";

export default async function ReportsPage() {
  const [residents, report, history] = await Promise.all([
    getResidents(),
    getMedicalRoomReport(),
    getHistory(5000),
  ]);

  return (
    <div className="mx-auto w-full max-w-[1600px]">
      <h1 className="text-2xl font-semibold tracking-tight @lg:text-3xl">
        Laporan
      </h1>
      <p className="mt-1 text-sm text-muted-foreground @lg:text-base">
        Pratinjau data penghuni, kamar, dan medis, serta ekspor laporan.
      </p>

      <div className="mt-6 @lg:mt-8">
        <ReportPanel residents={residents} />
      </div>

      <ReportExport entries={history} />

      <ReportActivity report={report} />
    </div>
  );
}