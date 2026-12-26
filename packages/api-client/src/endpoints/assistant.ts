/**
 * The dashboard's assistant (backend: src/modules/assistant).
 *
 * POST /workspaces/:workspaceId/assistant: any member may ask; the answer
 * draws only on what their own permissions open, and changes nothing. The
 * conversation is kept by the caller and sent whole with each question.
 *
 * Notable codes: FEATURE_UNAVAILABLE (404, ASSISTANT_ENABLED off),
 * ASSISTANT_LIMIT (429, the store's questions for the day),
 * ASSISTANT_UNAVAILABLE (503).
 */
import type { ApiClient } from "../client";

export interface AssistantTurn {
  from: "me" | "bot";
  text: string;
}

export interface AssistantQuestion {
  question: string;
  /** Oldest first, at most 20 turns of 4000 characters. */
  history: AssistantTurn[];
  locale: "ar" | "en";
  /** The dashboard page the member is on, without its query. */
  page: string;
  /** The help guides whose pages are switched on in this dashboard. */
  guides: string[];
}

export interface AssistantAnswer {
  /** Plain text: short paragraphs, "- " lists and **bold** only. */
  text: string;
  /** A help guide to show under the answer. */
  guide: string | null;
  /** Dashboard pages worth opening. */
  links: { label: string; to: string }[];
  /** Questions they might ask next. */
  next: string[];
  /** The assistant could not answer: a person should. */
  support: boolean;
}

export async function askAssistant(client: ApiClient, workspaceId: string, body: AssistantQuestion, signal?: AbortSignal): Promise<AssistantAnswer> {
  const { answer } = await client.request<{ answer: AssistantAnswer }>(`/workspaces/${workspaceId}/assistant`, { method: "POST", body, signal });
  return answer;
}
