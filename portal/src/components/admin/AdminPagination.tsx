import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

interface AdminPaginationProps {
  summary: string;
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}

export function AdminPagination({ summary, page, pageCount, onPageChange }: AdminPaginationProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-3 border-t border-primary/10 bg-[#f7f9f8] px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-foreground/50">{summary}</p>
      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <Button type="button" variant="outline" size="sm" disabled={page === 1} onClick={() => onPageChange(page - 1)} className="gap-1.5 border-primary/15 bg-white text-primary hover:bg-secondary">
          <ChevronLeft className="h-4 w-4" />{t("admin.pagination.previous")}
        </Button>
        <span className="min-w-20 text-center text-xs font-medium text-foreground/55">{t("admin.pagination.page", { page, pages: pageCount })}</span>
        <Button type="button" variant="outline" size="sm" disabled={page === pageCount} onClick={() => onPageChange(page + 1)} className="gap-1.5 border-primary/15 bg-white text-primary hover:bg-secondary">
          {t("admin.pagination.next")}<ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
