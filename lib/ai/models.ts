/**
 * Allowed models. Prices in USD per million tokens, verified on 16 Dec 2026 against
 * https://platform.claude.com/docs/en/about-claude/pricing.
 * Thinking-off settings verified against https://platform.claude.com/docs/en/build-with-claude/effort:
 *  - Sonnet 5.5: thinking {type: "between_tools"} answers without thinking (valid at low/medium/high effort).
 *  - Haiku 5.5: thinking is ON by default; {type: "disabled"} switches it off (valid at high effort or below).
 * Haiku prices are its prompt-length tier up to 100,000 tokens; the 10,000-token input cap keeps every request there.
 * Changing ANTHROPIC_MODEL to anything not listed here turns the assistant off safely.
 */
export const MODELS = {
  "claude-sonnet-5-5": {
    label: "Claude Sonnet 5.5",
    prices: { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
    thinking: { type: "between_tools" as const },
  },
  "claude-haiku-5-5": {
    label: "Claude Haiku 5.5",
    prices: { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
    thinking: { type: "disabled" as const },
  },
} as const;

export type ModelId = keyof typeof MODELS;
export type Prices = { input: number; output: number; cacheWrite: number; cacheRead: number };

export const isAllowedModel = (m: string): m is ModelId => Object.prototype.hasOwnProperty.call(MODELS, m);
