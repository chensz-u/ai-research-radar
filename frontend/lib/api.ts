import { 
  mockDashboardSummary, 
  mockPapers, 
  mockProjects, 
  mockModels, 
  mockReports 
} from "./mock-data";
import { ItemSummary, ItemType } from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

// The demo catalogue is an explicit read-only mode. Never substitute it for a failed request.
export const demoMode = process.env.NEXT_PUBLIC_RADAR_DEMO === "true";

async function request<T>(url: URL, init: RequestInit): Promise<T> {
  const response = await fetch(url, {cache: "no-store", ...init});
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    const detail = typeof error?.detail === "string" ? error.detail : error?.detail?.message;
    throw new Error(detail || "Request failed (HTTP " + response.status + ")");
  }
  return response.json();
}

export async function apiGet<T>(
  path: string,
  params?: Record<string, string | number | boolean | undefined>
): Promise<T> {
  if (demoMode) return getMockFallback<T>(path, params);
  const url = new URL(API_BASE_URL + path);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return request<T>(url, {});
}

export async function apiPost<T, U = unknown>(path: string, body?: U): Promise<T> {
  if (demoMode) throw new Error("Demo mode is read-only.");
  return request<T>(new URL(API_BASE_URL + path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/**
 * Local mock data router and filtering engine.
 */
function getMockFallback<T>(
  path: string, 
  params?: Record<string, string | number | boolean | undefined>
): T {
  // 1. Dashboard summary
  if (path === "/api/dashboard/summary") {
    return mockDashboardSummary as unknown as T;
  }

  // 2. Items list endpoint
  if (path === "/api/items") {
    const type = params?.type as ItemType | undefined;
    const tag = params?.tag as string | undefined;
    const q = params?.q as string | undefined;
    const sort = params?.sort as string | undefined;
    const order = params?.order as string | undefined;
    const page = Number(params?.page ?? 1);
    const pageSize = Number(params?.page_size ?? 20);

    // Get source items based on type
    let items: ItemSummary[] = [];
    if (type === "paper") {
      items = [...mockPapers];
    } else if (type === "project") {
      items = [...mockProjects];
    } else if (type === "model") {
      items = [...mockModels];
    } else {
      items = [...mockPapers, ...mockProjects, ...mockModels];
    }

    // Filter by tag
    if (tag) {
      const lowerTag = tag.toLowerCase();
      items = items.filter(
        (item) => 
          item.insight?.tags?.some((t) => t.toLowerCase() === lowerTag)
      );
    }

    // Filter by query (q)
    if (q) {
      const lowerQ = q.toLowerCase();
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(lowerQ) ||
          item.raw_summary.toLowerCase().includes(lowerQ) ||
          item.insight?.one_line_summary?.toLowerCase().includes(lowerQ)
      );
    }

    // Sort items
    if (sort) {
      items.sort((a, b) => {
        let valA: string | number = "";
        let valB: string | number = "";

        if (sort === "published_at") {
          valA = a.published_at ?? "";
          valB = b.published_at ?? "";
        } else if (sort === "impact_score") {
          valA = a.insight?.impact_score ?? 0;
          valB = b.insight?.impact_score ?? 0;
        } else if (sort === "maturity_score") {
          valA = a.insight?.maturity_score ?? 0;
          valB = b.insight?.maturity_score ?? 0;
        } else if (sort === "title") {
          valA = a.title;
          valB = b.title;
        }

        if (valA < valB) return order === "asc" ? -1 : 1;
        if (valA > valB) return order === "asc" ? 1 : -1;
        return 0;
      });
    }

    // Paginate
    const total = items.length;
    const startIndex = (page - 1) * pageSize;
    const paginatedItems = items.slice(startIndex, startIndex + pageSize);

    return {
      items: paginatedItems,
      total: total,
    } as unknown as T;
  }

  // 3. Item Detail
  const itemDetailMatch = path.match(/^\/api\/items\/([^/]+)$/);
  if (itemDetailMatch) {
    const id = itemDetailMatch[1];
    const allItems = [...mockPapers, ...mockProjects, ...mockModels];
    const found = allItems.find((item) => item.id === id);
    if (!found) {
      throw new Error("ITEM_NOT_FOUND");
    }
    return found as unknown as T;
  }

  // 4. Reports list
  if (path === "/api/reports") {
    return mockReports as unknown as T;
  }

  // 5. Latest report
  if (path === "/api/reports/latest") {
    if (mockReports.length === 0) {
      return null as unknown as T;
    }
    // Return newest report
    const sorted = [...mockReports].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    return sorted[0] as unknown as T;
  }

  // 6. Report Detail
  const reportDetailMatch = path.match(/^\/api\/reports\/([^/]+)$/);
  if (reportDetailMatch) {
    const id = reportDetailMatch[1];
    const found = mockReports.find((r) => r.id === id);
    if (!found) {
      throw new Error("REPORT_NOT_FOUND");
    }
    return found as unknown as T;
  }

  throw new Error(`Endpoint not mock-supported: ${path}`);
}
