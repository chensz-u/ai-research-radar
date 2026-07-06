import { 
  mockDashboardSummary, 
  mockPapers, 
  mockProjects, 
  mockModels, 
  mockReports 
} from "./mock-data";
import { ItemSummary, ReportSummary, ItemType } from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

// Helper to wait a short time to simulate API latency
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Perform a GET request to the API with a fallback to mock data if it fails.
 */
export async function apiGet<T>(
  path: string, 
  params?: Record<string, string | number | boolean | undefined>
): Promise<T> {
  // Construct URL with query parameters
  const url = new URL(`${API_BASE_URL}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        url.searchParams.append(key, String(val));
      }
    });
  }

  try {
    const response = await fetch(url.toString(), { 
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
      }
    });
    if (!response.ok) {
      throw new Error(`API request failed with status: ${response.status}`);
    }
    return (await response.json()) as T;
  } catch (error) {
    console.warn(`[API GET Failed] Path: ${path}. Falling back to mock data. Error:`, error);
    await delay(300); // Simulate network latency for mock data
    return getMockFallback<T>(path, params);
  }
}

/**
 * Perform a POST request to the API.
 */
export async function apiPost<T, U>(path: string, body?: U): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
      throw new Error(`API POST failed with status: ${response.status}`);
    }
    return (await response.json()) as T;
  } catch (error) {
    console.warn(`[API POST Failed] Path: ${path}. Falling back to mock response. Error:`, error);
    await delay(500);
    return getMockPostFallback<T>(path, body);
  }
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

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function getMockPostFallback<T>(path: string, body?: unknown): T {
  if (path === "/api/reports/generate") {
    // Simulate report generation
    const newReport: ReportSummary = {
      id: `report_${Date.now()}`,
      report_type: "daily",
      title: `AI Research Daily - ${new Date().toISOString().split("T")[0]}`,
      period_start: new Date().toISOString().split("T")[0],
      period_end: new Date().toISOString().split("T")[0],
      markdown_content: `# AI Research Daily (Generated Mock)\n\nThis is a mock generated report based on active database entries.\n\n## Top Papers\n- **Vision Language Models Are Blind**: Proves that modern VLMs still fail on basic geometry.\n\n## Top Projects\n- **microsoft/autogen**: Highly active multi-agent orchestration framework.`,
      item_ids: ["paper_001", "proj_001"],
      created_at: new Date().toISOString(),
    };
    return newReport as unknown as T;
  }
  throw new Error(`POST Endpoint not mock-supported: ${path}`);
}
