/** One AI service. Add a file that implements this, and list it in index.ts. */
export type AiRequest = {
  system: string;
  prompt: string;
  /** JSON Schema the reply must follow */
  schema: Record<string, unknown>;
  audio?: { mimeType: string; data: string };
};
export type AiProvider = {
  /** Shown to people, e.g. in "Draft sent to Google Gemini" */
  label: string;
  model: string;
  configured: boolean;
  /** Can it transcribe a recording? */
  audio: boolean;
  /** Returns the reply text, which should be JSON. Throws an AppError. */
  complete: (request: AiRequest) => Promise<string>;
};
