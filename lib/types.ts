export type User = {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  role: "admin" | "student" | "researcher" | "teacher" | null;
  /** True until the current privacy notice version is accepted (contract C4). */
  consent_required: boolean;
  avatar_url: string | null;
  profile_completed_at: string | null;
  faculty: string | null;
  department: string | null;
  student_id: string | null;
  employee_id: string | null;
  research_affiliation: string | null;
  created_at: string;
  updated_at: string;
};

export type Overview = {
  intro?: string;
  analogy?: string;
  research_basis?: string;
  expert?: string;
};

export type GraphNode = {
  label: string;
  color: string;
  type: "topic" | "faculty" | "course" | "bcg_pillar";
};

export type GraphEdge = {
  from: string;
  to: string;
  type: string;
  /** Absent = hand-curated. "derived" = computed from document metadata, "ai_suggested" = a draft nobody has reviewed. */
  origin?: "derived" | "ai_suggested";
};

export type KnowledgeGraph = {
  center: GraphNode;
  description?: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
};

/**
 * Thai text an LLM produced from English-only source text. The original fields stay untouched next to the
 * `*_ai_th` ones, and the UI must label whatever it shows from them.
 */
export type AiTranslation = {
  model: string;
  prompt_version?: string;
  translated_at?: string;
  reviewed?: boolean;
};

export type LearningModule = {
  title: string;
  /** AI Thai translations of the fields above; present only when the source text has no Thai. */
  title_ai_th?: string;
  abstract_ai_th?: string;
  /** Same order as `keywords`. */
  keywords_ai_th?: string[];
  ai_translation?: AiTranslation;
  hours?: string | null;
  desc: string;
  /** Concept ids this module teaches / needs first (lib/learningConcepts.json). Absent when the module has no concept data. */
  teaches?: string[];
  needs?: string[];
  /** 1 foundation, 2 intermediate, 3 advanced. */
  difficulty?: 1 | 2 | 3;
  /** "ai" = a draft nobody has confirmed, shown as a suggestion. Absent is treated as curated. */
  concept_source?: "curated" | "ai";
  /** Source document link. Absent on LLM-synthesized modules, which have no single source. */
  url?: string;
  /** Per-document fields the topic detail page renders. Absent on synthesized modules. */
  abstract?: string;
  authors?: string[];
  year?: string;
  source?: string;
  keywords?: string[];
  /**
   * KU Forest project details, all Thai. That source publishes no abstract, so
   * these are the only body content its documents have. Absent elsewhere.
   */
  category?: string;
  project_nature?: string;
  budget_year?: string;
  funding?: string;
  department?: string;
};

export type LearningPhase = {
  name: string;
  intro?: string;
  modules: LearningModule[];
};

export type LearningPath = {
  /** Null/empty when the sources carry no real hours; the UI hides the badge then. */
  estimated_hours?: string | null;
  subtitle?: string;
  phases: LearningPhase[];
};

export type EvidenceItem = {
  title: string;
  source: "KUKR" | "KU_Forest" | "KU_MOOC" | "KU_NonDegree" | "UNKNOWN";
  url: string;
  snippet?: string;
  title_ai_th?: string;
  snippet_ai_th?: string;
  ai_translation?: AiTranslation;
};

export type GraphRagMeta = {
  reason?: string;
  calls: number;
  mode?: "fast" | "ai";
  models?: { router?: string; sub?: string; synth?: string };
  docs_retrieved?: number;
  relations_retrieved?: number;
};

export type GraphRagResult = {
  title: string;
  overview: Overview;
  knowledge_graph: KnowledgeGraph;
  learning_path: LearningPath;
  evidence: EvidenceItem[];
  tier?: "basic" | "intermediate" | "advanced";
  /** Contract C1. Absent on results stored before the backend shipped it. */
  tags?: { bcg_pillars: string[]; faculties: string[] };
  /** Contract C2, on `data.result` of both POST /api/search and GET /api/search/history/{id}. Absent means ready. */
  status?: "pending" | "ready";
  _meta?: GraphRagMeta;
};

export type SearchHistory = {
  id: number;
  user_id: number;
  query: string;
  result: GraphRagResult | null;
  created_at: string;
  updated_at: string;
};

/** One personalized recommendation from GET /api/smart-picks. */
export type SmartPick = {
  title: string;
  /** Real document facts — year · topic · keyword count. */
  info: string;
  source: string;
  /** 0–100, relative to the strongest candidate in this response. */
  match: number;
  /** Why this was recommended, citing the signal that fired. */
  reasons: string[];
  keywords: string[];
  url: string;
  /** Search term that re-runs this pick as a roadmap. */
  query: string;
};

export type SmartPicks = {
  headline: string;
  /** How the whole set was derived — shown in the info box. */
  reason: string;
  generated_at: string;
  items: SmartPick[];
};

/** One completed module, addressed the same way a card links to its detail page. */
export type CompletedModule = { phase: number; card: number };

/**
 * GET/PUT /api/search/history/{id}/progress — completion state of one roadmap.
 * `total` counts the modules in the stored result, so `percent` is server-derived.
 */
export type LearningProgressState = {
  completed: CompletedModule[];
  completed_count: number;
  total: number;
  percent: number;
};

/** One row of GET /api/progress. Roadmaps with no modules are left out by the server. */
export type ProgressRow = {
  id: number;
  query: string;
  title: string | null;
  completed_count: number;
  total: number;
  percent: number;
  created_at: string;
};

/** GET /api/progress — the user's roadmaps, newest first, max 50. */
export type ProgressList = { data: ProgressRow[] };

/** GET /api/search/recent — sidebar list. Max 10, newest first. */
export type RecentSearch = {
  id: number;
  query: string;
  created_at: string;
};

/** GET /api/search/history/{id} — replays a cached result without re-running the pipeline. */
export type SearchHistoryDetail = {
  id: number;
  query: string;
  tab: "overview" | "graph" | "learning";
  result: GraphRagResult | null;
  created_at: string;
};
