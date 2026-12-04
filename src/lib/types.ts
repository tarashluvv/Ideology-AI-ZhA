export type Role = "system" | "user" | "assistant";

export interface Attachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  /** data URL, for images */
  dataUrl?: string;
  /** extracted plain text, for text-like documents */
  text?: string;
}

export interface SourceRef {
  chunkId: string;
  docId: string;
  docName: string;
  text: string;
  score: number;
}

export interface Usage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cost?: number;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  reasoning?: string;
  createdAt: number;
  model?: string;
  attachments?: Attachment[];
  sources?: SourceRef[];
  feedback?: "up" | "down";
  usage?: Usage;
  error?: string;
  adapterId?: string;
}

export interface RagConfig {
  enabled: boolean;
  docIds: string[];
  topK: number;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  model: string;
  systemPrompt: string;
  temperature: number;
  adapterId?: string;
  rag: RagConfig;
  messages: Message[];
  pinned?: boolean;
}

export interface ConversationSummary {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  model: string;
  messageCount: number;
  preview: string;
  pinned?: boolean;
}

export interface KnowledgeDoc {
  id: string;
  name: string;
  source: string;
  type: string;
  size: number;
  createdAt: number;
  status: "processing" | "ready" | "error";
  chunkCount: number;
  tokens: number;
  error?: string;
  preview: string;
}

export interface Chunk {
  id: string;
  docId: string;
  docName: string;
  index: number;
  text: string;
  tokens: number;
  embedding: number[];
}

export type ExampleRole = "system" | "user" | "assistant";

export interface DatasetExample {
  id: string;
  messages: { role: ExampleRole; content: string }[];
  source?: string;
  tags?: string[];
}

export interface Dataset {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  examples: DatasetExample[];
}

export type TrainMethod = "sft" | "lora" | "dpo";

export interface TrainingConfig {
  baseModel: string;
  method: TrainMethod;
  epochs: number;
  learningRate: number;
  batchSize: number;
  loraRank: number;
}

export interface JobLog {
  at: number;
  level: "info" | "warn" | "error" | "success";
  message: string;
}

export type JobStatus = "queued" | "running" | "completed" | "failed";

export interface TrainingMetrics {
  trainExamples: number;
  valExamples: number;
  tokens: number;
  loss: number;
  valLoss: number;
  durationMs: number;
}

export interface TrainingJob {
  id: string;
  name: string;
  datasetId: string;
  datasetName: string;
  config: TrainingConfig;
  status: JobStatus;
  progress: number;
  stage: string;
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  logs: JobLog[];
  metrics?: TrainingMetrics;
  artifact?: { dir: string; trainFile: string; valFile: string; manifestFile: string; sizeBytes: number };
  adapterId?: string;
  error?: string;
}

export interface AdapterExemplar {
  id: string;
  embedding: number[];
  user: string;
  assistant: string;
}

export interface AdapterProfile {
  keywords: string[];
  styleNotes: string[];
  exemplars: AdapterExemplar[];
}

export interface Adapter {
  id: string;
  name: string;
  jobId: string;
  datasetName: string;
  baseModel: string;
  createdAt: number;
  exampleCount: number;
  profile: AdapterProfile;
}

export interface AdapterContext {
  styleNotes: string[];
  shots: { user: string; assistant: string }[];
}
