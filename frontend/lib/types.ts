export type ItemType = "paper" | "project" | "model" | "article";

export interface SourceSummary {
  id: string;
  name: string;
  type: string;
  url: string | null;
}

export interface AiInsight {
  one_line_summary: string;
  key_points: string[];
  tags: string[];
  impact_score: number | null;
  maturity_score: number | null;
  risk_notes: string[];
  target_audience: string[];
  llm_provider: string;
  llm_model: string;
  generated_at: string;
}

export interface ItemSummary {
  data_origin?: "seed" | "collected" | "unknown";
  id: string;
  item_type: ItemType;
  title: string;
  url: string;
  external_id: string | null;
  published_at: string | null;
  raw_summary: string;
  language: string;
  source: SourceSummary;
  insight: AiInsight | null;
}

export interface DashboardSummary {
  reference_date?: string;
  data_origins?: {seed: number; collected: number; unknown: number};
  paper_count_today: number;
  project_count_today: number;
  model_count_today: number;
  total_items: number;
  top_tags: { tag: string; count: number }[];
  hot_projects: {
    id: string;
    title: string;
    url: string;
    stars: number | null;
    star_delta_7d: number | null;
    language: string | null;
  }[];
  latest_report_id: string | null;
}

export interface ReportSummary {
  version?: number;
  data_scope?: "preview" | "collected" | null;
  status?: "legacy" | "ready" | "partial" | "pending" | "empty" | "failed";
  source_statuses?: Record<string, "success" | "failed" | "pending">;
  id: string;
  report_type: "daily" | "weekly" | "topic";
  title: string;
  period_start: string;
  period_end: string;
  markdown_content: string;
  item_ids: string[];
  created_at: string;
}
