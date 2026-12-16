/**
 * Cost arithmetic in micro-dollars (1 USD = 1,000,000 micro-dollars) to avoid floating-point drift.
 * A price of P USD per million tokens equals P micro-dollars per token.
 */
import type { Prices } from "./models";

export const usdToMicro = (usd: number) => Math.round(usd * 1_000_000);
export const microToUsd = (micro: number) => micro / 1_000_000;

/**
 * Worst-case reservation for one request: every counted input token (plus the safety margin)
 * at the 5-minute cache-write price, which is the highest input price in use, plus a full
 * max_tokens answer at the output price. Real cost can only be lower.
 */
export function reservationMicro(countedInputTokens: number, margin: number, maxOutputTokens: number, p: Prices): number {
  const inputPrice = Math.max(p.input, p.cacheWrite, p.cacheRead);
  return Math.ceil(countedInputTokens * margin * inputPrice + maxOutputTokens * p.output);
}

export type UsageLike = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

/** Actual cost from the API's usage report. input_tokens excludes cached tokens, per Anthropic's docs. */
export function actualCostMicro(u: UsageLike, p: Prices): number {
  return Math.ceil(
    (u.input_tokens || 0) * p.input +
      (u.cache_creation_input_tokens || 0) * p.cacheWrite +
      (u.cache_read_input_tokens || 0) * p.cacheRead +
      (u.output_tokens || 0) * p.output,
  );
}

/** Conservative local estimate used only if the free token-counting endpoint is unavailable. */
export const estimateTokens = (text: string) => Math.ceil(text.length / 3);
