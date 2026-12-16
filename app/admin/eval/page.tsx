import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import { evalAvailable } from "@/lib/eval/guard";
import { readConfig } from "@/lib/config";
import { EVAL_COOKIE, verifySessionValue } from "@/lib/eval/session";
import { EVAL_QUESTIONS } from "@/lib/eval/questions";
import { MODELS } from "@/lib/ai/models";
import EvalClient from "@/components/EvalClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Evaluation", robots: { index: false, follow: false } };

/** Protected evaluation page. Does not exist (404) unless EVAL_ENABLED is "true". Never linked. */
export default async function EvalPage() {
  if (!evalAvailable()) notFound();
  const c = readConfig();
  const jar = await cookies();
  const signedIn = verifySessionValue(jar.get(EVAL_COOKIE)?.value, Date.now(), c.evalSessionSecret);
  const models = Object.entries(MODELS).map(([id, m]) => ({ id, label: m.label }));
  return <EvalClient signedIn={signedIn} questions={EVAL_QUESTIONS} models={models} defaultModel={c.model} />;
}
