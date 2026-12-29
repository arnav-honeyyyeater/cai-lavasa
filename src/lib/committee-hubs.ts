import { AI_TOOLS, type AiToolItem } from "@/content/ai-tools";

export type CommitteeCode = "T2I" | "NPU" | "AGI" | "NLG" | "FIN" | "RAG" | "EVT";

export interface CommitteeHubMeta {
  code: CommitteeCode;
  activityTags: [string, string];
  curatedToolIds: string[];
  focusSummary: string;
}

export const COMMITTEE_HUB_META: Record<CommitteeCode, CommitteeHubMeta> = {
  T2I: {
    code: "T2I",
    activityTags: ["Visual ID", "Gen Media"],
    curatedToolIds: ["nano-banana", "recraft", "adobe-firefly", "comfyui"],
    focusSummary: "Visual identity systems, editorial design, and responsible generative media critiques.",
  },
  NPU: {
    code: "NPU",
    activityTags: ["Applied R&D", "Open Weights"],
    curatedToolIds: ["ollama", "hugging-face", "cursor", "qdrant"],
    focusSummary: "Applied AI prototypes, local inference benchmarks, and interdisciplinary student engineering.",
  },
  AGI: {
    code: "AGI",
    activityTags: ["AI Literacy", "Chapter Ops"],
    curatedToolIds: ["chatgpt", "claude", "gemini", "notebooklm"],
    focusSummary: "Cross-chapter coordination, campus-wide AI literacy, and VidyalAI outreach kits.",
  },
  NLG: {
    code: "NLG",
    activityTags: ["Dispatches", "Editorial"],
    curatedToolIds: ["perplexity", "deepl-write", "notion-ai", "gamma"],
    focusSummary: "Monthly Centre newsletters, AI news curation, and Instagram dispatch storytelling.",
  },
  FIN: {
    code: "FIN",
    activityTags: ["Budgets", "Analytics"],
    curatedToolIds: ["julius-ai", "power-bi", "chatgpt", "perplexity"],
    focusSummary: "Workshop resource planning, event budgeting, and transparent institutional accounting.",
  },
  RAG: {
    code: "RAG",
    activityTags: ["Archives", "Verification"],
    curatedToolIds: ["notebooklm", "anythingllm", "llamaindex", "chroma"],
    focusSummary: "Knowledge archives, attendance logs, citation auditing, and grounded retrieval systems.",
  },
  EVT: {
    code: "EVT",
    activityTags: ["Workshops", "VidyalAI"],
    curatedToolIds: ["canva-ai", "n8n", "gamma", "otter-ai"],
    focusSummary: "Hands-on labs, InclusiAI ideathons, speaker series, and school outreach logistics.",
  },
};

const TOOL_BY_ID = new Map(AI_TOOLS.map((tool) => [tool.id, tool]));

export function getCommitteeHubMeta(code: string): CommitteeHubMeta | null {
  const normalized = code.trim().toUpperCase() as CommitteeCode;
  return COMMITTEE_HUB_META[normalized] ?? null;
}

export function getCuratedToolsForCommittee(code: string): AiToolItem[] {
  const meta = getCommitteeHubMeta(code);
  if (!meta) return [];
  return meta.curatedToolIds
    .map((id) => TOOL_BY_ID.get(id))
    .filter((tool): tool is AiToolItem => Boolean(tool));
}
