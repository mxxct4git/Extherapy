import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { scheduleTypes, type ActivityScheduleType } from "@/types/activity";
import { Check, CircleQuestionMark } from "lucide-react";
import { useTranslation } from "react-i18next";

export function ActivityScheduleGuide({ selected }: { selected: ActivityScheduleType }) {
  const { t } = useTranslation();
  const rows = [
    ["category", "shown", "shown", "shown"],
    ["format", "shown", "shown", "shown"],
    ["scheduleType", "shown", "shown", "shown"],
    ["endDate", "required", "required", "optional"],
    ["ongoing", "hidden", "hidden", "shown"],
  ];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5">
          <CircleQuestionMark className="h-4 w-4" />{t("admin.activities.guide.title")}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto rounded-2xl border-0 bg-white p-4 sm:rounded-3xl sm:p-7">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle className="font-serif text-xl text-primary">{t("admin.activities.guide.title")}</DialogTitle>
          <DialogDescription className="leading-6 text-foreground/65">{t("admin.activities.guide.description")}</DialogDescription>
        </DialogHeader>
        <div className="overflow-hidden rounded-xl border border-primary/10">
          <table className="w-full table-fixed text-center text-xs leading-5 [overflow-wrap:anywhere] sm:text-sm">
            <thead className="bg-[#f4f7f5] text-primary">
              <tr>
                <th scope="col" className="w-[30%] px-2 py-3 text-left sm:px-4">{t("admin.activities.guide.field")}</th>
                {scheduleTypes.map((type) => (
                  <th key={type} scope="col" className={type === selected ? "bg-primary px-1 text-white" : "px-1"}>{t(`admin.activities.scheduleTypes.${type}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([field, ...cells]) => (
                <tr key={field} className="border-t border-primary/10">
                  <th scope="row" className="px-2 py-2 text-left font-medium sm:px-4">{t(`admin.activities.fields.${field}`)}</th>
                  {cells.map((cell, i) => (
                    <td key={scheduleTypes[i]} className={scheduleTypes[i] === selected ? "bg-primary/5 font-semibold text-primary" : "text-foreground/75"}>
                      {cell === "shown" ? <Check aria-label={t("admin.activities.guide.shown")} className="mx-auto h-4 w-4 text-emerald-700" />
                        : t(`admin.activities.guide.${cell}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm leading-6 text-foreground/65">{t("admin.activities.archiveHint")}</p>
        <DialogClose asChild><Button className="justify-self-end">{t("admin.common.close")}</Button></DialogClose>
      </DialogContent>
    </Dialog>
  );
}
