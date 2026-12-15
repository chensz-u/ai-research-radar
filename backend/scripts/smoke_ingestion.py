from __future__ import annotations

import argparse
import json
from dataclasses import asdict, dataclass
from typing import Callable

from sqlalchemy.orm import Session

from app.core.startup import initialize_database
from app.db.session import SessionLocal, engine
from app.services.arxiv_service import fetch_arxiv_papers
from app.services.dedup_service import upsert_normalized_items
from app.services.github_service import fetch_github_projects
from app.services.hf_service import fetch_hf_models
from app.services.ingestion_service import ensure_source
from app.services.insight_service import SYSTEM_PROMPT
from app.services.llm_provider import LLMProvider, get_llm_provider
from app.services.report_service import refresh_affected_reports


Fetcher = Callable[[int], list[dict]]


@dataclass(frozen=True)
class SourceSmokeResult:
    source: str
    fetched: int
    created: int
    skipped_duplicates: int
    skipped_invalid: int


@dataclass(frozen=True)
class SmokeRunResult:
    sources: list[SourceSmokeResult]
    insight_previews: int

    @property
    def total_fetched(self) -> int:
        return sum(source.fetched for source in self.sources)

    @property
    def total_created(self) -> int:
        return sum(source.created for source in self.sources)

    def to_dict(self) -> dict:
        data = asdict(self)
        data["total_fetched"] = self.total_fetched
        data["total_created"] = self.total_created
        return data


def default_fetchers() -> dict[str, Fetcher]:
    return {
        "arxiv": lambda max_results: fetch_arxiv_papers(max_results=max_results),
        "github": lambda max_results: fetch_github_projects(max_results=max_results),
        "huggingface": lambda max_results: fetch_hf_models(max_results=max_results),
    }


def run_smoke(
    session: Session,
    sources: list[str],
    max_results: int,
    provider: LLMProvider,
    fetchers: dict[str, Fetcher] | None = None,
) -> SmokeRunResult:
    fetchers = fetchers or default_fetchers()
    source_results: list[SourceSmokeResult] = []
    insight_previews = 0

    for source in sources:
        if source not in fetchers:
            raise ValueError(f"Unsupported smoke source: {source}")
        rows = fetchers[source](max_results)
        if rows:
            provider.generate_json(SYSTEM_PROMPT, build_preview_prompt(rows[0]))
            insight_previews += 1
            ensure_source(session, source)
        upsert_result = upsert_normalized_items(session, rows, commit=False)
        if upsert_result.created or upsert_result.updated:
            refresh_affected_reports(session, upsert_result.changed_dates)
        session.commit()
        source_results.append(
            SourceSmokeResult(
                source=source,
                fetched=len(rows),
                created=upsert_result.created,
                skipped_duplicates=upsert_result.skipped_duplicates,
                skipped_invalid=upsert_result.skipped_invalid,
            )
        )

    return SmokeRunResult(sources=source_results, insight_previews=insight_previews)


def build_preview_prompt(row: dict) -> str:
    return "\n".join(
        [
            f"Title: {row.get('title', '')}",
            f"Type: {row.get('item_type', '')}",
            f"URL: {row.get('url', '')}",
            f"Summary: {row.get('raw_summary', '')}",
        ]
    )


def parse_sources(value: str) -> list[str]:
    return [source.strip() for source in value.split(",") if source.strip()]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run a small live ingestion smoke test.")
    parser.add_argument("--sources", default="arxiv,github", help="Comma-separated sources: arxiv,github,huggingface")
    parser.add_argument("--max-results", type=int, default=2, help="Rows to fetch from each source")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    initialize_database(engine, SessionLocal)
    provider = get_llm_provider()
    with SessionLocal() as session:
        result = run_smoke(
            session,
            sources=parse_sources(args.sources),
            max_results=args.max_results,
            provider=provider,
        )
    print(json.dumps(result.to_dict(), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
