import { Pencil, Plus } from "lucide-react";
import { deleteCheckupAction, deleteConditionAction } from "@/app/actions/medical";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import { CheckupDialog, ConditionDialog } from "@/components/medical-dialogs";
import { ConditionStatusBadge } from "@/components/medical-badges";
import { Button } from "@/components/ui/button";
import { formatDate, formatMonthYear } from "@/lib/format";
import {
  bloodPressureText,
  bloodPressureTone,
  bloodSugarTone,
  cholesterolTone,
  num,
  pulseTone,
  toneClass,
  uricAcidTone,
  type Tone,
} from "@/lib/medical";
import { cn } from "@/lib/utils";
import type { MedicalCheckup, MedicalCondition } from "@/types/medical";
import type { Gender } from "@/types/resident";

function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-sm @lg:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Vital({
  label,
  value,
  unit,
  tone,
}: {
  label: string;
  value: string | null;
  unit: string;
  tone: Tone | null;
}) {
  return (
    <div className="rounded-2xl bg-muted/60 px-3 py-2.5">
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <p className={cn("mt-0.5 text-base font-semibold tabular-nums", tone && toneClass[tone])}>
        {value ?? "-"}
        {value && <span className="ml-1 text-[11px] font-normal text-muted-foreground">{unit}</span>}
      </p>
    </div>
  );
}

export function ResidentMedical({
  residentId,
  gender,
  conditions,
  checkups,
  canEdit,
}: {
  residentId: string;
  gender: Gender;
  conditions: MedicalCondition[];
  checkups: MedicalCheckup[];
  canEdit: boolean;
}) {
  const latest = checkups[0];

  return (
    <div className="mt-4 grid items-start gap-4 @4xl:grid-cols-2">
      {/* Riwayat penyakit */}
      <Panel
        title="Riwayat penyakit"
        action={
          canEdit && (
            <ConditionDialog
              residentId={residentId}
              trigger={
                <Button type="button" variant="outline" className="h-9 rounded-xl px-3">
                  <Plus className="size-4" />
                  Tambah
                </Button>
              }
            />
          )
        }
      >
        {conditions.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
            Belum ada riwayat penyakit yang dicatat.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {conditions.map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="break-words text-[15px] font-medium">{c.name}</p>
                    <ConditionStatusBadge status={c.status} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {c.diagnosedAt ? `Sejak ${formatMonthYear(c.diagnosedAt)}` : "Tahun diagnosis belum dicatat"}
                    {c.medication && ` · Obat: ${c.medication}`}
                  </p>
                  {c.notes && <p className="mt-1 text-sm">{c.notes}</p>}
                </div>
                {canEdit && (
                  <div className="flex shrink-0 items-center">
                    <ConditionDialog
                      residentId={residentId}
                      condition={c}
                      trigger={
                        <Button type="button" variant="ghost" size="icon-sm" aria-label="Ubah penyakit">
                          <Pencil className="size-4" />
                        </Button>
                      }
                    />
                    <ConfirmDeleteDialog
                      title="Hapus riwayat penyakit?"
                      description={`Catatan "${c.name}" akan dihapus dari penghuni ini.`}
                      onConfirm={deleteConditionAction.bind(null, c.id)}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* Medical check-up */}
      <Panel
        title="Medical check-up"
        action={
          canEdit && (
            <CheckupDialog
              residentId={residentId}
              trigger={
                <Button type="button" variant="outline" className="h-9 rounded-xl px-3">
                  <Plus className="size-4" />
                  Catat
                </Button>
              }
            />
          )
        }
      >
        {!latest ? (
          <p className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
            Belum ada hasil check-up yang dicatat.
          </p>
        ) : (
          <>
            <p className="text-xs font-medium text-muted-foreground">
              Terakhir: {formatDate(latest.checkupDate)}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 @2xl:grid-cols-3">
              <Vital
                label="Tekanan darah"
                value={bloodPressureText(latest)}
                unit="mmHg"
                tone={bloodPressureTone(latest.systolic, latest.diastolic)}
              />
              <Vital label="Nadi" value={latest.pulse != null ? num(latest.pulse) : null} unit="/menit" tone={pulseTone(latest.pulse)} />
              <Vital label="Berat badan" value={latest.weightKg != null ? num(latest.weightKg, 1) : null} unit="kg" tone={null} />
              <Vital label="Gula darah" value={latest.bloodSugar != null ? num(latest.bloodSugar) : null} unit="mg/dL" tone={bloodSugarTone(latest.bloodSugar)} />
              <Vital label="Kolesterol" value={latest.cholesterol != null ? num(latest.cholesterol) : null} unit="mg/dL" tone={cholesterolTone(latest.cholesterol)} />
              <Vital label="Asam urat" value={latest.uricAcid != null ? num(latest.uricAcid, 1) : null} unit="mg/dL" tone={uricAcidTone(latest.uricAcid, gender)} />
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Warna kuning = di atas batas umum, biru = di bawah. Hanya panduan membaca angka, bukan diagnosis.
            </p>

            {checkups.length > 0 && (
              <ul className="mt-5 divide-y divide-border border-t border-border">
                {checkups.map((c) => (
                  <li key={c.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{formatDate(c.checkupDate)}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {[c.facility, c.doctorName].filter(Boolean).join(" · ") || "Tempat belum dicatat"}
                      </p>
                      {c.conclusion && <p className="mt-1 text-sm">{c.conclusion}</p>}
                    </div>
                    {canEdit && (
                      <div className="flex shrink-0 items-center">
                        <CheckupDialog
                          residentId={residentId}
                          checkup={c}
                          trigger={
                            <Button type="button" variant="ghost" size="icon-sm" aria-label="Ubah check-up">
                              <Pencil className="size-4" />
                            </Button>
                          }
                        />
                        <ConfirmDeleteDialog
                          title="Hapus hasil check-up?"
                          description={`Hasil check-up tanggal ${formatDate(c.checkupDate)} akan dihapus.`}
                          onConfirm={deleteCheckupAction.bind(null, c.id)}
                        />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Panel>
    </div>
  );
}
