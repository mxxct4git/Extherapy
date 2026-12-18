import { AdminPagination } from "@/components/admin/AdminPagination";
import { DetailValue } from "@/components/admin/DetailValue";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  applicationPageSize,
  getMembershipApplicationDetails,
  getMembershipFile,
  listMembershipApplications,
} from "@/lib/adminMembershipApi";
import { cn } from "@/lib/utils";
import { applicationStatuses, type MembershipApplicationDetails, type MembershipApplicationSummary } from "@/types/membership";
import { ClipboardList, FileText, Loader2, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const badgeColors = {
  submitted: "bg-sky-50 text-sky-700",
  under_review: "bg-amber-50 text-amber-800",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
  withdrawn: "bg-stone-100 text-stone-600",
  pending: "bg-amber-50 text-amber-800",
  proof_submitted: "bg-sky-50 text-sky-700",
  confirmed: "bg-emerald-50 text-emerald-700",
  waived: "bg-stone-100 text-stone-600",
};

function StatusBadge({ value }: { value: keyof typeof badgeColors }) {
  const { t } = useTranslation();
  const group = applicationStatuses.some((status) => status === value) ? "statuses" : "payments";
  return (
    <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", badgeColors[value])}>
      {t(`admin.applications.${group}.${value}`)}
    </span>
  );
}

function useDateTime() {
  const { i18n } = useTranslation();
  return new Intl.DateTimeFormat(i18n.resolvedLanguage === "en" ? "en-AU" : "zh-CN", {
    timeZone: "Australia/Melbourne",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function applicantName(application: MembershipApplicationSummary, language?: string) {
  return language === "en" ? application.name_english : application.name_chinese || application.name_english;
}

function MembershipFile({ path, signature = false }: { path: string; signature?: boolean }) {
  const { t } = useTranslation();
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;
    void getMembershipFile(signature ? "membership-signatures" : "membership-payment-receipts", path)
      .then((file) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);
      })
      .catch(() => { if (active) setFailed(true); });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path, signature]);

  if (failed) return <span className="text-red-700">{t("admin.applications.fileError")}</span>;
  if (!url) return <Loader2 className="h-5 w-5 animate-spin text-primary" />;
  return signature ? (
    <img src={url} alt={t("application.signature.savedAlt")} className="max-h-28 max-w-full object-contain" onError={() => setFailed(true)} />
  ) : (
    <a href={url} target="_blank" rel="noreferrer" className="text-primary underline">{t("admin.applications.receipt")}</a>
  );
}

function ApplicationDetails({ application, onClose }: { application: MembershipApplicationSummary; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const dateTime = useDateTime();
  const [details, setDetails] = useState<MembershipApplicationDetails | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void getMembershipApplicationDetails(application.id, controller.signal)
      .then(setDetails)
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [application.id]);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[94vh] w-[calc(100%-1.5rem)] max-w-3xl gap-0 overflow-y-auto rounded-2xl border-0 bg-[#f7f9f8] p-0 [overflow-wrap:anywhere] sm:rounded-3xl">
        <DialogHeader className="border-b border-primary/10 bg-white px-5 py-5 pr-14 text-left sm:px-7">
          <div className="mb-2 flex flex-wrap gap-2">
            <StatusBadge value={application.status} />
            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
              {t(`application.membershipType.${application.membership_type}.title`)}
            </span>
          </div>
          <DialogTitle className="font-serif text-2xl leading-tight text-primary">
            {applicantName(application, i18n.resolvedLanguage)}
          </DialogTitle>
          <DialogDescription className="flex flex-wrap gap-x-4 gap-y-1">
            <span>{application.reference_number}</span>
            <span>{t("application.success.submittedAt")} {dateTime.format(new Date(application.submitted_at))}</span>
          </DialogDescription>
        </DialogHeader>

        {failed ? (
          <p className="p-6 text-sm text-red-700" role="alert">{t("admin.applications.loadError")}</p>
        ) : !details ? (
          <Loader2 className="mx-auto my-16 h-7 w-7 animate-spin text-primary" role="status" />
        ) : (
          <div className="space-y-5 p-5 sm:p-7">
            <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
              <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("application.sections.personal")}</h3>
              <div className="grid gap-5 sm:grid-cols-2">
                <DetailValue label={t("application.fields.nameChinese")}>{application.name_chinese}</DetailValue>
                <DetailValue label={t("application.fields.nameEnglish")}>{application.name_english}</DetailValue>
                <DetailValue label={t("application.fields.gender")}>{t(`application.gender.${details.gender}`)}</DetailValue>
                <DetailValue label={t("application.fields.dateOfBirth")}>{details.date_of_birth}</DetailValue>
                <DetailValue label={t("application.fields.contactNumber")}>{details.contact_number}</DetailValue>
                <DetailValue label={t("application.fields.email")}>{details.email}</DetailValue>
                <DetailValue label={t("application.fields.residentialAddress")}>{details.residential_address}</DetailValue>
                <DetailValue label={t("application.fields.mailingAddress")}>{details.mailing_address}</DetailValue>
                <DetailValue label={t("admin.applications.preferredLanguage")}>{details.preferred_language === "zh" ? "中文" : "English"}</DetailValue>
                <DetailValue className="whitespace-pre-wrap sm:col-span-2" label={t("application.fields.professionalBackground")}>{details.professional_background}</DetailValue>
              </div>
            </section>
            <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
              <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("admin.applications.reviewAndPayment")}</h3>
              <div className="grid gap-5 sm:grid-cols-2">
                <DetailValue label={t("admin.applications.payment")}><StatusBadge value={application.payment_status} /></DetailValue>
                <DetailValue label={t("admin.applications.paymentReference")}>{details.payment_reference}</DetailValue>
                {details.reviewed_at && <DetailValue label={t("admin.applications.reviewedAt")}>{dateTime.format(new Date(details.reviewed_at))}</DetailValue>}
                {details.approved_at && <DetailValue label={t("admin.applications.approvedAt")}>{dateTime.format(new Date(details.approved_at))}</DetailValue>}
                {details.payment_receipt_storage_path && <MembershipFile path={details.payment_receipt_storage_path} />}
              </div>
            </section>
            <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
              <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("application.sections.declaration")}</h3>
              <div className="grid gap-5 sm:grid-cols-2">
                <DetailValue label={t("application.declaration.title")}>{t(details.declaration_accepted ? "admin.applications.accepted" : "admin.applications.notAccepted")}</DetailValue>
                <DetailValue label={t("admin.applications.declarationVersion")}>{details.declaration_version}</DetailValue>
                <DetailValue label={t("application.signature.title")}><MembershipFile path={details.signature_storage_path} signature /></DetailValue>
                <DetailValue label={t("application.signature.date")}>{dateTime.format(new Date(details.signed_at))}</DetailValue>
              </div>
            </section>
          </div>
        )}
        <div className="sticky bottom-0 flex justify-end border-t border-primary/10 bg-white/95 px-5 py-4 backdrop-blur sm:px-7">
          <DialogClose asChild><Button variant="outline">{t("admin.common.close")}</Button></DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function AdminApplications() {
  const { t, i18n } = useTranslation();
  const dateTime = useDateTime();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState({ page: 1, search: "", status: "all", membershipType: "all" });
  const [result, setResult] = useState<Awaited<ReturnType<typeof listMembershipApplications>> | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<MembershipApplicationSummary | null>(null);

  useEffect(() => {
    if (search.trim() === query.search) return;
    const timer = window.setTimeout(() => {
      setQuery((current) => ({ ...current, page: 1, search: search.trim() }));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, query.search]);

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setFailed(false);
    void listMembershipApplications(query, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        if (query.page > 1 && data.applications.length === 0) {
          setQuery({ ...query, page: 1 });
          return;
        }
        setResult(data);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (query.page > 1 && error.code === "PGRST103") setQuery({ ...query, page: 1 });
        else setFailed(true);
      });
    return () => controller.abort();
  }, [query]);

  const filtered = query.search || query.status !== "all" || query.membershipType !== "all";
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="grid gap-3 rounded-2xl border border-primary/10 bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_14rem_14rem]">
        <div className="relative sm:col-span-2 xl:col-span-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary/45" />
          <Input type="search" value={search} onChange={(event) => setSearch(event.target.value)} className="pl-10"
            aria-label={t("admin.applications.search")} placeholder={t("admin.applications.search")} maxLength={120} />
        </div>
        <Select value={query.membershipType} onValueChange={(membershipType) => setQuery({ ...query, membershipType, page: 1 })}>
          <SelectTrigger aria-label={t("application.membershipType.label")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.applications.allTypes")}</SelectItem>
            <SelectItem value="ordinary">{t("application.membershipType.ordinary.title")}</SelectItem>
            <SelectItem value="professional">{t("application.membershipType.professional.title")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={query.status} onValueChange={(status) => setQuery({ ...query, status, page: 1 })}>
          <SelectTrigger aria-label={t("admin.applications.status")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.applications.allStatuses")}</SelectItem>
            {applicationStatuses.map((status) => (
              <SelectItem key={status} value={status}>{t(`admin.applications.statuses.${status}`)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {failed ? (
        <div role="alert" className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {t("admin.applications.loadError")}
          <Button variant="outline" size="sm" onClick={() => setQuery({ ...query })}>{t("admin.applications.retry")}</Button>
        </div>
      ) : !result ? (
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-primary/10 bg-white" role="status">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        </div>
      ) : result.applications.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-primary/15 bg-white px-6 text-center">
          <ClipboardList className="h-10 w-10 text-primary/25" />
          <p className="mt-4 font-serif text-xl text-primary">{t(filtered ? "admin.applications.noResults" : "admin.applications.empty")}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-primary/10 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full table-fixed border-collapse text-left text-sm md:min-w-[900px] md:table-auto">
              <thead className="border-b border-primary/10 bg-[#f7f9f8] text-xs font-semibold uppercase tracking-wide text-foreground/45">
                <tr>
                  <th className="px-5 py-4">{t("admin.applications.applicant")}</th>
                  <th className="hidden px-4 py-4 md:table-cell">{t("application.membershipType.label")}</th>
                  <th className="hidden px-4 py-4 md:table-cell">{t("admin.applications.status")}</th>
                  <th className="hidden px-4 py-4 md:table-cell">{t("admin.applications.payment")}</th>
                  <th className="hidden px-4 py-4 md:table-cell">{t("application.success.submittedAt")}</th>
                  <th className="w-24 px-3 py-4 text-right md:w-auto md:px-5">{t("admin.common.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/8">
                {result.applications.map((application) => {
                  const submittedAt = dateTime.format(new Date(application.submitted_at));
                  const type = t(`application.membershipType.${application.membership_type}.title`);
                  return (
                    <tr key={application.id} className="transition-colors hover:bg-primary/[0.025]">
                      <td className="py-4 pl-5 md:pr-5">
                        <button type="button" onClick={() => setSelected(application)} className="block max-w-full truncate font-semibold text-dark hover:text-primary hover:underline md:max-w-56">
                          {applicantName(application, i18n.resolvedLanguage)}
                        </button>
                        <p className="mt-1 break-words text-xs text-foreground/55 md:whitespace-nowrap">{application.reference_number}</p>
                        <div className="mt-2 space-y-2 md:hidden">
                          <p className="text-xs text-foreground/60">{type} · {submittedAt}</p>
                          <div className="flex flex-wrap gap-1.5">
                            <StatusBadge value={application.status} />
                            <StatusBadge value={application.payment_status} />
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-4 py-4 md:table-cell">
                        <span className="inline-flex whitespace-nowrap rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
                          {type}
                        </span>
                      </td>
                      <td className="hidden px-4 py-4 md:table-cell"><StatusBadge value={application.status} /></td>
                      <td className="hidden px-4 py-4 md:table-cell"><StatusBadge value={application.payment_status} /></td>
                      <td className="hidden whitespace-nowrap px-4 py-4 text-foreground/60 md:table-cell">{submittedAt}</td>
                      <td className="px-3 py-4 text-right md:px-5">
                        <Button variant="ghost" size="sm" onClick={() => setSelected(application)} className="h-8 gap-1.5 rounded-lg px-2.5 text-primary hover:bg-primary/8 hover:text-primary">
                          <FileText className="h-3.5 w-3.5" />{t("admin.common.details")}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <AdminPagination
            summary={t("admin.applications.summary", { count: result.total })}
            page={query.page}
            pageCount={Math.ceil(result.total / applicationPageSize)}
            onPageChange={(page) => setQuery({ ...query, page })}
          />
        </div>
      )}

      {selected && <ApplicationDetails application={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
