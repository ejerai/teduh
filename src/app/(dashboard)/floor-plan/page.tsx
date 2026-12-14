import { redirect } from "next/navigation";
import { FloorPlanView } from "@/components/floor-plan-view";
import { getResidents, getRooms } from "@/lib/data";
import { getSession } from "@/lib/session";

export default async function FloorPlanPage() {
  const user = await getSession();
  if (!user) redirect("/login");

  const [rooms, residents] = await Promise.all([getRooms(), getResidents()]);

  return (
    <div className="mx-auto w-full max-w-[1600px]">
      <h1 className="text-2xl font-semibold tracking-tight @lg:text-3xl">
        Denah Panti
      </h1>
      <p className="mt-1 text-sm text-muted-foreground @lg:text-base">
        Peta tata letak kamar, kapasitas tempat tidur, dan penempatan penghuni.
      </p>

      <div className="mt-6 @lg:mt-8">
        <FloorPlanView
          rooms={rooms}
          residents={residents}
          userRole={user.role}
        />
      </div>
    </div>
  );
}
