/** MEDDPICC workspace logic for the fictional illustrative deal. Pure and unit-tested. */
export type Status = "c" | "p" | "g"; // confirmed, partial, gap

export const DEFAULT_STATUSES: Record<string, Status> = {
  M: "c", E: "p", DC: "c", DP: "p", PP: "g", I: "c", CH: "p", CO: "g",
};

export function assess(statuses: Record<string, Status>, keys: string[]) {
  const confirmed = keys.filter((k) => statuses[k] === "c").length;
  const health =
    confirmed >= 7 ? "Well qualified." : confirmed >= 4 ? "Progressing, with gaps to close before forecasting." : "Early stage; not yet forecastable.";
  const core = ["E", "DP", "PP", "CH"].every((k) => statuses[k] === "c");
  const category = core && confirmed >= 7 ? "Commit candidate" : confirmed >= 5 ? "Best case" : "Pipeline";
  const gapsFirst = [...keys.filter((k) => statuses[k] === "g"), ...keys.filter((k) => statuses[k] === "p")];
  return { confirmed, health, category, nextKeys: gapsFirst.slice(0, 4) };
}
