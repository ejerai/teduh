import { redirect } from "next/navigation";
import { TransactionsPanel } from "@/components/transactions-panel";
import {
  getCareRecords,
  getFinancialTransactions,
  getResidents,
} from "@/lib/data";
import { getSession } from "@/lib/session";

export default async function TransactionsPage() {
  const user = await getSession();
  if (!user) redirect("/login");

  const [financials, careRecords, residents] = await Promise.all([
    getFinancialTransactions(),
    getCareRecords(),
    getResidents(),
  ]);

  return (
    <div className="mx-auto w-full max-w-[1600px]">
      <h1 className="text-2xl font-semibold tracking-tight @lg:text-3xl">
        Transaksi
      </h1>
      <p className="mt-1 text-sm text-muted-foreground @lg:text-base">
        Pencatatan transaksi keuangan panti serta layanan dan perawatan penghuni.
      </p>

      <div className="mt-6 @lg:mt-8">
        <TransactionsPanel
          financials={financials}
          careRecords={careRecords}
          residents={residents}
          userRole={user.role}
        />
      </div>
    </div>
  );
}
