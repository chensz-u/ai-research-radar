import { DashboardSummary, ItemSummary, ReportSummary } from "./types";

export const mockDashboardSummary: DashboardSummary = {
  paper_count_today: 12,
  project_count_today: 8,
  model_count_today: 3,
  total_items: 233,
  top_tags: [
    { tag: "VLM", count: 28 },
    { tag: "Agent", count: 24 },
    { tag: "RAG", count: 19 },
    { tag: "Benchmark", count: 15 },
    { tag: "LLM", count: 12 }
  ],
  hot_projects: [
    {
      id: "proj_001",
      title: "microsoft/autogen",
      url: "https://github.com/microsoft/autogen",
      stars: 28400,
      star_delta_7d: 850,
      language: "Python"
    },
    {
      id: "proj_002",
      title: "lanchain-ai/langchain",
      url: "https://github.com/langchain-ai/langchain",
      stars: 89100,
      star_delta_7d: 620,
      language: "Python"
    },
    {
      id: "proj_003",
      title: "deepseek-ai/DeepSeek-V3",
      url: "https://github.com/deepseek-ai/DeepSeek-V3",
      stars: 12500,
      star_delta_7d: 1100,
      language: "Python"
    }
  ],
  latest_report_id: "report_2026_07_04"
};

export const mockPapers: ItemSummary[] = [
  {
    id: "paper_001",
    item_type: "paper",
    title: "Vision Language Models Are Blind",
    url: "https://arxiv.org/abs/2407.06581",
    external_id: "2407.06581",
    published_at: "2024-07-08T00:00:00Z",
    raw_summary: "Multimodal LLMs have shown impressive progress but still exhibit unexpected failures in simple visual tasks. This paper proposes a benchmark to test the visual limits of VLMs, showing they are blind to certain geometric configurations.",
    language: "en",
    source: {
      id: "src_arxiv",
      name: "arXiv",
      type: "paper_api",
      url: "https://arxiv.org"
    },
    insight: {
      one_line_summary: "VLMs fail on basic visual relation and geometry tasks.",
      key_points: [
        "Identifies a systematic visual failure pattern in modern VLMs.",
        "Introduces a new benchmark specifically testing spatial relation reasoning.",
        "Proposes training adjustments to mitigate 'visual blindness' in multimodal LLMs."
      ],
      tags: ["VLM", "Benchmark", "Spatial Reasoning"],
      impact_score: 85,
      maturity_score: 70,
      risk_notes: ["Benchmarks are synthetic and might not match complex real-world imagery."],
      target_audience: ["Multimodal Researchers", "Benchmark Creators"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "paper_002",
    item_type: "paper",
    title: "GSM-Symbolic: Understanding the Limitations of Mathematical Reasoning in LLMs",
    url: "https://arxiv.org/abs/2410.01234",
    external_id: "2410.01234",
    published_at: "2024-10-02T00:00:00Z",
    raw_summary: "We present GSM-Symbolic, a symbolic template-based dataset designed to evaluate LLMs on mathematical reasoning. Our analysis reveals that LLMs struggle with variable symbol manipulation and domain distribution shifts.",
    language: "en",
    source: {
      id: "src_arxiv",
      name: "arXiv",
      type: "paper_api",
      url: "https://arxiv.org"
    },
    insight: {
      one_line_summary: "LLMs struggle with robust mathematical reasoning under symbolic variation.",
      key_points: [
        "Evaluates LLMs beyond static benchmarks using symbolic parameter templates.",
        "Finds that accuracy drops significantly when changing names or values in word problems.",
        "Suggests that current LLM reasoning relies heavily on pattern replication rather than formal logic."
      ],
      tags: ["LLM", "Reasoning", "Mathematics"],
      impact_score: 90,
      maturity_score: 65,
      risk_notes: ["Primarily evaluates GPT-4 class models; local models might behave differently."],
      target_audience: ["Reasoning Evaluators", "Cognitive AI Researchers"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "paper_003",
    item_type: "paper",
    title: "Improved Visual-Spatial Reasoning via R1-Zero-Like Training",
    url: "https://arxiv.org/abs/2501.05322",
    external_id: "2501.05322",
    published_at: "2025-01-12T00:00:00Z",
    raw_summary: "Inspired by DeepSeek-R1-Zero, we apply pure reinforcement learning with rule-based verification to visual-spatial reasoning tasks. Models develop emergent thinking chains to solve geometric puzzle problems.",
    language: "en",
    source: {
      id: "src_arxiv",
      name: "arXiv",
      type: "paper_api",
      url: "https://arxiv.org"
    },
    insight: {
      one_line_summary: "RL with rule verifiers induces visual-spatial thinking chains.",
      key_points: [
        "Applies R1-Zero style training to multimodal vision LLMs.",
        "Discovers emergent spatial 'thinking processes' in the model output.",
        "Improves accuracy on key spatial reasoning datasets by over 25%."
      ],
      tags: ["RL", "VLM", "Spatial Reasoning", "R1"],
      impact_score: 95,
      maturity_score: 60,
      risk_notes: ["Training is highly unstable and computationally expensive."],
      target_audience: ["RL Engineers", "VLM Developers"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "paper_004",
    item_type: "paper",
    title: "Interleaved-Modal Chain-of-Thought",
    url: "https://arxiv.org/abs/2502.09912",
    external_id: "2502.09912",
    published_at: "2025-02-18T00:00:00Z",
    raw_summary: "Existing multimodal CoT is mostly text-only. We propose Interleaved-Modal Chain-of-Thought where the model alternately generates textual thoughts and plans virtual visual steps in a canvas representation.",
    language: "en",
    source: {
      id: "src_arxiv",
      name: "arXiv",
      type: "paper_api",
      url: "https://arxiv.org"
    },
    insight: {
      one_line_summary: "Generating interleaved text and image tokens improves visual problem solving.",
      key_points: [
        "Introduces interleaved-modal token generation for reasoning.",
        "Demonstrates improved performance on science QA and geometry.",
        "Provides a dataset of 50k annotated multimodal reasoning steps."
      ],
      tags: ["VLM", "CoT", "Reasoning"],
      impact_score: 88,
      maturity_score: 55,
      risk_notes: ["Requires specialised decoding parameters and model architectures."],
      target_audience: ["Architects", "NLP Researchers"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "paper_005",
    item_type: "paper",
    title: "Visually Prompted Benchmarks Are Surprisingly Fragile",
    url: "https://arxiv.org/abs/2503.01122",
    external_id: "2503.01122",
    published_at: "2025-03-02T00:00:00Z",
    raw_summary: "Visual prompting, like drawing bounding boxes or red circles on input images, is widely used. This study evaluates how minor perturbations to visual prompts (thickness, hue, location shifts) affect VLM outputs.",
    language: "en",
    source: {
      id: "src_arxiv",
      name: "arXiv",
      type: "paper_api",
      url: "https://arxiv.org"
    },
    insight: {
      one_line_summary: "VLM performance drops with slight alterations in visual prompts.",
      key_points: [
        "Highlights the sensitivity of visual prompt tuning in VLMs.",
        "Shows a 15-30% performance gap when changing box colors or line thickness.",
        "Proposes standardizing prompt parameters for reliable benchmarks."
      ],
      tags: ["VLM", "Prompting", "Robustness"],
      impact_score: 80,
      maturity_score: 75,
      risk_notes: ["Only tested on top proprietary models (GPT-4o, Claude 3.5 Sonnet)."],
      target_audience: ["Application Engineers", "Benchmark Builders"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "paper_006",
    item_type: "paper",
    title: "VRIQ: Benchmarking and Analyzing Visual-Reasoning IQ of VLMs",
    url: "https://arxiv.org/abs/2504.00900",
    external_id: "2504.00900",
    published_at: "2025-04-01T00:00:00Z",
    raw_summary: "We present VRIQ, a dataset derived from human cognitive IQ tests consisting of spatial patterns, matrix reasoning, and visual analogies, designed to stress-test the visual intelligence of VLMs.",
    language: "en",
    source: {
      id: "src_arxiv",
      name: "arXiv",
      type: "paper_api",
      url: "https://arxiv.org"
    },
    insight: {
      one_line_summary: "A new cognitive IQ benchmark for visual reasoning in VLMs.",
      key_points: [
        "Designs 2,000 non-verbal visual reasoning tasks.",
        "Compares human performance directly with state-of-the-art vision models.",
        "Shows that reasoning models (R1/o1 equivalents) perform better but still fall short of human median."
      ],
      tags: ["VLM", "Benchmark", "Cognitive AI"],
      impact_score: 87,
      maturity_score: 70,
      risk_notes: ["Requires high resolution input; lower resolution pipelines fail completely."],
      target_audience: ["Evaluation Leads", "Multimodal researchers"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  }
];

export const mockProjects: ItemSummary[] = [
  {
    id: "proj_001",
    item_type: "project",
    title: "microsoft/autogen",
    url: "https://github.com/microsoft/autogen",
    external_id: "microsoft/autogen",
    published_at: "2023-10-01T00:00:00Z",
    raw_summary: "AutoGen is a framework that enables the development of LLM applications using multiple agents that can converse with each other to solve tasks. AutoGen agents are customizable, conversable, and seamlessly allow human participation.",
    language: "en",
    source: {
      id: "src_github",
      name: "GitHub",
      type: "project_api",
      url: "https://github.com"
    },
    insight: {
      one_line_summary: "Multi-agent framework for collaborative LLM application development.",
      key_points: [
        "Provides customizable agents supporting conversation, tools, and code execution.",
        "Facilitates complex workflows through agent-to-agent interactions.",
        "Active ecosystem with extensive community support."
      ],
      tags: ["Agent", "Framework", "Multi-Agent"],
      impact_score: 95,
      maturity_score: 85,
      risk_notes: ["Infinite loops in conversations can cause high API consumption costs."],
      target_audience: ["Software Developers", "AI Architects"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "proj_002",
    item_type: "project",
    title: "langchain-ai/langchain",
    url: "https://github.com/langchain-ai/langchain",
    external_id: "langchain-ai/langchain",
    published_at: "2022-10-25T00:00:00Z",
    raw_summary: "LangChain is a framework for developing applications powered by language models. It provides composable components, integrations, and template orchestrations for building advanced LLM systems.",
    language: "en",
    source: {
      id: "src_github",
      name: "GitHub",
      type: "project_api",
      url: "https://github.com"
    },
    insight: {
      one_line_summary: "The industry standard framework for building LLM applications.",
      key_points: [
        "Massive integration catalog covering vector DBs, LLMs, and memory stores.",
        "Offers LangGraph for cyclical/stateful multi-agent workflows.",
        "Large learning curve due to frequent API updates."
      ],
      tags: ["Framework", "LLM", "RAG"],
      impact_score: 98,
      maturity_score: 90,
      risk_notes: ["Abstractions are sometimes complex, leading to debugging difficulties."],
      target_audience: ["AI Developers", "Enterprise Architects"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "proj_003",
    item_type: "project",
    title: "deepseek-ai/DeepSeek-V3",
    url: "https://github.com/deepseek-ai/DeepSeek-V3",
    external_id: "deepseek-ai/DeepSeek-V3",
    published_at: "2024-12-26T00:00:00Z",
    raw_summary: "DeepSeek-V3 is a strong Mixture-of-Experts (MoE) language model. It utilizes Multi-head Latent Attention (MLA) and DeepSeekMoE to achieve high training efficiency and inference performance.",
    language: "en",
    source: {
      id: "src_github",
      name: "GitHub",
      type: "project_api",
      url: "https://github.com"
    },
    insight: {
      one_line_summary: "High-performance MoE model code and weights repository.",
      key_points: [
        "Includes inference code, model configuration, and weight conversion tools.",
        "Uses Multi-head Latent Attention (MLA) for efficient context handling.",
        "Requires significant GPU setup for local hosting."
      ],
      tags: ["LLM", "MoE", "Weights"],
      impact_score: 97,
      maturity_score: 80,
      risk_notes: ["Primarily a model weight launch; application framework must be configured separately."],
      target_audience: ["Infrastructure Engineers", "Model Researchers"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "proj_004",
    item_type: "project",
    title: "run-llama/llama_index",
    url: "https://github.com/run-llama/llama_index",
    external_id: "run-llama/llama_index",
    published_at: "2022-11-10T00:00:00Z",
    raw_summary: "LlamaIndex is a data framework for your LLM applications. It provides data connectors, index structures, query engines, and agent setups for connecting private data to LLMs.",
    language: "en",
    source: {
      id: "src_github",
      name: "GitHub",
      type: "project_api",
      url: "https://github.com"
    },
    insight: {
      one_line_summary: "Data-centric framework specializing in search, retrieval, and RAG.",
      key_points: [
        "Strongest ecosystem for parsing and indexing private data documents.",
        "Supports advanced RAG (query rewriting, reranking, hybrid search).",
        "Includes integrations with LlamaHub datasets and APIs."
      ],
      tags: ["RAG", "Data-Framework", "Search"],
      impact_score: 93,
      maturity_score: 88,
      risk_notes: ["Documentation can sometimes be fragmented between legacy and new APIs."],
      target_audience: ["RAG Engineers", "Knowledge Graph Developers"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "proj_005",
    item_type: "project",
    title: "ollama/ollama",
    url: "https://github.com/ollama/ollama",
    external_id: "ollama/ollama",
    published_at: "2023-07-15T00:00:00Z",
    raw_summary: "Ollama is a lightweight, extensible framework for building and running language models locally. It supports macOS, Linux, and Windows, offering a simple CLI and REST API.",
    language: "en",
    source: {
      id: "src_github",
      name: "GitHub",
      type: "project_api",
      url: "https://github.com"
    },
    insight: {
      one_line_summary: "Easiest tool to run LLMs locally with simple setup and model management.",
      key_points: [
        "Converts weights to GGUF format and serves them with llama.cpp behind the scenes.",
        "Simplifies model downloading, updating, and running via CLI.",
        "Provides OpenAI-compatible REST endpoints for local projects."
      ],
      tags: ["Local-LLM", "Inference", "CLI"],
      impact_score: 96,
      maturity_score: 92,
      risk_notes: ["Limited custom layer slicing configuration for advanced multi-GPU setups."],
      target_audience: ["Local AI Hobbyists", "Offline App Developers"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "proj_006",
    item_type: "project",
    title: "meta-llama/llama-agentic-system",
    url: "https://github.com/meta-llama/llama-agentic-system",
    external_id: "meta-llama/llama-agentic-system",
    published_at: "2024-09-24T00:00:00Z",
    raw_summary: "Llama Agentic System is a set of APIs and templates designed for building agentic applications around Llama models. It implements standard protocols for tool calling, execution, and loops.",
    language: "en",
    source: {
      id: "src_github",
      name: "GitHub",
      type: "project_api",
      url: "https://github.com"
    },
    insight: {
      one_line_summary: "Official Meta framework for building agent architectures around Llama.",
      key_points: [
        "Implements Llama 3/3.1 specific token formatting and tool-use templates.",
        "Ensures high reliability for tool execution loops using official guidelines.",
        "Less generalized to other models; primarily optimized for Meta weights."
      ],
      tags: ["Agent", "Meta-Llama", "Tool-Calling"],
      impact_score: 89,
      maturity_score: 75,
      risk_notes: ["Strict dependency on Llama model family behaviors for token parser success."],
      target_audience: ["Llama App Developers", "Agent System Designers"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  }
];

export const mockModels: ItemSummary[] = [
  {
    id: "model_001",
    item_type: "model",
    title: "Qwen/Qwen2.5-VL-7B-Instruct",
    url: "https://huggingface.co/Qwen/Qwen2.5-VL-7B-Instruct",
    external_id: "Qwen/Qwen2.5-VL-7B-Instruct",
    published_at: "2025-01-25T00:00:00Z",
    raw_summary: "Qwen2.5-VL-7B-Instruct is the instruction-tuned version of the 7B parameter Qwen2.5-VL model. It features state-of-the-art vision-language capabilities, including understanding high-res images and video sequences.",
    language: "en",
    source: {
      id: "src_hf",
      name: "Hugging Face",
      type: "model_api",
      url: "https://huggingface.co"
    },
    insight: {
      one_line_summary: "SOTA open-source vision-language model with video and high-res image support.",
      key_points: [
        "Supports dynamic resolution visual inputs without resizing artifacts.",
        "Capable of complex chart reading, visual grounding, and document parsing.",
        "Permissive license allows commercial applications."
      ],
      tags: ["VLM", "Qwen", "Open-Weights"],
      impact_score: 94,
      maturity_score: 85,
      risk_notes: ["High memory consumption during long video context inference."],
      target_audience: ["VLM Integrators", "Web/PDF Parser Developers"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "model_002",
    item_type: "model",
    title: "deepseek-ai/DeepSeek-R1",
    url: "https://huggingface.co/deepseek-ai/DeepSeek-R1",
    external_id: "deepseek-ai/DeepSeek-R1",
    published_at: "2025-01-20T00:00:00Z",
    raw_summary: "DeepSeek-R1 is a reasoning model trained using reinforcement learning. It features a generated thinking chain prefix before response generation, excelling at math, code, and logical reasoning.",
    language: "en",
    source: {
      id: "src_hf",
      name: "Hugging Face",
      type: "model_api",
      url: "https://huggingface.co"
    },
    insight: {
      one_line_summary: "Open reasoning model rivaling proprietary o1 models in math and coding.",
      key_points: [
        "Produces structured `<think>` tags showing intermediate logical steps.",
        "Employs RL training without supervised fine-tuning in the core 'Zero' variant.",
        "Releases distilled variants (8B, 14B, 32B, 70B) based on Qwen and Llama."
      ],
      tags: ["Reasoning", "RL", "DeepSeek", "Open-Weights"],
      impact_score: 99,
      maturity_score: 88,
      risk_notes: ["The full 671B model requires massive infrastructure; distillation models lose some edge cases."],
      target_audience: ["Reasoning Developers", "Research Teams"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "model_003",
    item_type: "model",
    title: "meta-llama/Llama-3.3-70B-Instruct",
    url: "https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct",
    external_id: "meta-llama/Llama-3.3-70B-Instruct",
    published_at: "2024-12-06T00:00:00Z",
    raw_summary: "Llama-3.3-70B-Instruct is a state-of-the-art instruction-tuned model. It features a 128k context length and supports advanced tool use, multilingual conversation, and safety filters.",
    language: "en",
    source: {
      id: "src_hf",
      name: "Hugging Face",
      type: "model_api",
      url: "https://huggingface.co"
    },
    insight: {
      one_line_summary: "Standard 70B open weights model for general agentic tasks and system integration.",
      key_points: [
        "128k context window allows reading long documents and project folders.",
        "Highly optimized for multi-turn dialogue and complex JSON outputs.",
        "Standardized tool calling schema supported by LangChain/LlamaIndex."
      ],
      tags: ["LLM", "Meta-Llama", "Open-Weights"],
      impact_score: 92,
      maturity_score: 90,
      risk_notes: ["Large weights file; requires quantized versions for consumer GPUs."],
      target_audience: ["Enterprise AI Engineers", "Chatbot Developers"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  },
  {
    id: "model_004",
    item_type: "model",
    title: "google/Genius-V1-Pro",
    url: "https://huggingface.co/google/Genius-V1-Pro",
    external_id: "google/Genius-V1-Pro",
    published_at: "2025-03-10T00:00:00Z",
    raw_summary: "Genius-V1-Pro is Google's open weights model optimizing for high-density token memory. It features long-context retention and advanced sequence memory lookup algorithms.",
    language: "en",
    source: {
      id: "src_hf",
      name: "Hugging Face",
      type: "model_api",
      url: "https://huggingface.co"
    },
    insight: {
      one_line_summary: "Open weights model specializing in super long sequence matching.",
      key_points: [
        "Optimized for 256k sequence contexts.",
        "Demonstrates near-perfect needle-in-a-haystack retrieval accuracy.",
        "Permissive research and commercial use license."
      ],
      tags: ["LLM", "Long-Context", "Google"],
      impact_score: 86,
      maturity_score: 75,
      risk_notes: ["Requires customized attention kernels for peak performance."],
      target_audience: ["Document Analysis Teams", "NLP Academics"],
      llm_provider: "mock",
      llm_model: "mock-llm",
      generated_at: "2026-07-04T12:00:00Z"
    }
  }
];

export const mockReports: ReportSummary[] = [
  {
    id: "report_2026_07_04",
    report_type: "daily",
    title: "AI Research Daily - 2026-07-04",
    period_start: "2026-07-04",
    period_end: "2026-07-04",
    markdown_content: `# AI Research Daily - 2026-07-04

## Executive Summary
Today saw key updates in reasoning and vision models. DeepSeek-R1 and Qwen2.5-VL dominate the model landscape, while new papers target spatial-visual limitations of VLMs.

## Top Papers
1. **[Vision Language Models Are Blind](https://arxiv.org/abs/2407.06581)**: Demonstrates limitations in geometric representation.
2. **[GSM-Symbolic](https://arxiv.org/abs/2410.01234)**: Discovers math fragility in top LLMs.

## Top GitHub Projects
1. **[microsoft/autogen](https://github.com/microsoft/autogen)**: Large upgrades to multi-agent loops.
2. **[deepseek-ai/DeepSeek-V3](https://github.com/deepseek-ai/DeepSeek-V3)**: Released weights inference codebase.

## Model Releases
1. **[Qwen/Qwen2.5-VL-7B-Instruct](https://huggingface.co/Qwen/Qwen2.5-VL-7B-Instruct)**: Dynamic high-res vision capabilities.
2. **[deepseek-ai/DeepSeek-R1](https://huggingface.co/deepseek-ai/DeepSeek-R1)**: Thinking-chain model for logic tasks.

## Emerging Tags
- **Spatial Reasoning**: Up by 15% in publication volume.
- **Reinforcement Learning**: High interest due to R1 style reasoning.

## Sources
- arXiv RSS feed
- GitHub API
- Hugging Face model cards
`,
    item_ids: ["paper_001", "paper_002", "proj_001", "proj_003", "model_001", "model_002"],
    created_at: "2026-07-04T20:00:00Z"
  },
  {
    id: "report_2026_06_27",
    report_type: "weekly",
    title: "AI Research Weekly - Week 26, 2026",
    period_start: "2026-06-20",
    period_end: "2026-06-27",
    markdown_content: `# AI Research Weekly - Week 26, 2026

## Executive Summary
A major week for multimodal training and reasoning benchmarks. Multiple open weights models were released, alongside framework updates.

## Top Papers
1. **[Improved Visual-Spatial Reasoning via R1-Zero-Like Training](https://arxiv.org/abs/2501.05322)**: Applying RL to vision.
2. **[Interleaved-Modal Chain-of-Thought](https://arxiv.org/abs/2502.09912)**: Step-by-step canvas execution.

## Top GitHub Projects
1. **[langchain-ai/langchain](https://github.com/langchain-ai/langchain)**: Release of LangGraph features.
2. **[ollama/ollama](https://github.com/ollama/ollama)**: Native support for reasoning models.

## Model Releases
- **[meta-llama/Llama-3.3-70B-Instruct](https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct)**: Standard 70B weights.

## Sources
- arXiv API search
- GitHub Trending mirror
- Hugging Face Hub
`,
    item_ids: ["paper_003", "paper_004", "proj_002", "proj_005", "model_003"],
    created_at: "2026-06-27T18:00:00Z"
  }
];
