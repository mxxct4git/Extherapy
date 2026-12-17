export type ActivityCategory = "event" | "course" | "workshop" | "reading" | "community";
export type ActivityFormat = "online" | "offline" | "hybrid";
export type ActivityScheduleType = "single" | "multiple" | "recurring";

export interface Activity {
  id: string;
  title_zh: string;
  title_en: string | null;
  eyebrow_zh: string | null;
  eyebrow_en: string | null;
  description_zh: string | null;
  description_en: string | null;
  category: ActivityCategory;
  tags: string[];
  tags_en: string[];
  format: ActivityFormat;
  schedule_type: ActivityScheduleType;
  start_date: string | null;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  timezone: string;
  schedule_text_zh: string | null;
  schedule_text_en: string | null;
  location_name_zh: string | null;
  location_name_en: string | null;
  address_zh: string | null;
  address_en: string | null;
  online_url: string | null;
  registration_url: string | null;
  poster_path: string | null;
  poster_path_en: string | null;
  use_same_poster: boolean;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type ActivityInput = Omit<
  Activity,
  "created_at" | "updated_at" | "published_at" | "poster_path" | "poster_path_en"
> & {
  poster_path?: string | null;
  poster_path_en?: string | null;
};
