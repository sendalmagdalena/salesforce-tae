/**
 * Thin wrapper around the Anthropic SDK. Server-side only.
 * Automatic retries are switched OFF (the SDK default is 2), so every call is exactly one
 * request that the budget has already reserved for.
 */
import Anthropic from "@anthropic-ai/sdk";
import { MODELS, type ModelId } from "./models";
import type { Effort } from "../config";
import type { Turn } from "../security/request";

export type LlmUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens: number | null;
  cache_read_input_tokens: number | null;
  thinking_tokens: number;
};
export type LlmResult = { text: string; stopReason: string | null; usage: LlmUsage };

export interface LlmClient {
  countTokens(model: ModelId, system: string, messages: Turn[]): Promise<number>;
  create(args: { model: ModelId; system: string; messages: Turn[]; maxTokens: number; effort: Effort; timeoutMs: number }): Promise<LlmResult>;
}

export class AnthropicClient implements LlmClient {
  private client: Anthropic;
  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey, maxRetries: 0 });
  }

  async countTokens(model: ModelId, system: string, messages: Turn[]) {
    const r = await this.client.messages.countTokens(
      { model, system, messages, thinking: MODELS[model].thinking },
      { maxRetries: 0, timeout: 10_000 },
    );
    return r.input_tokens;
  }

  async create(a: { model: ModelId; system: string; messages: Turn[]; maxTokens: number; effort: Effort; timeoutMs: number }) {
    const msg = await this.client.messages.create(
      {
        model: a.model,
        max_tokens: a.maxTokens,
        system: [{ type: "text", text: a.system, cache_control: { type: "ephemeral" } }],
        messages: a.messages,
        thinking: MODELS[a.model].thinking,
        output_config: { effort: a.effort },
      },
      { maxRetries: 0, timeout: a.timeoutMs },
    );
    const text = msg.content
      .filter((b): b is Extract<typeof b, { type: "text" }> => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();
    const u = msg.usage;
    return {
      text,
      stopReason: msg.stop_reason ?? null,
      usage: {
        input_tokens: u.input_tokens,
        output_tokens: u.output_tokens,
        cache_creation_input_tokens: u.cache_creation_input_tokens ?? 0,
        cache_read_input_tokens: u.cache_read_input_tokens ?? 0,
        thinking_tokens: u.output_tokens_details?.thinking_tokens ?? 0,
      },
    };
  }
}
