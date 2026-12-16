/**
 * Pipe generation simulator. Pure functions, unit-tested.
 * All default inputs are illustrative planning assumptions, not Salesforce targets or data.
 *
 * Denominators:
 *  - Deals to close        = motion ACV / average deal size (rounded up)
 *  - Qualified opportunities = deals to close / win rate (rounded up),
 *    where win rate = deals won / qualified opportunities that reached a decision (won or lost)
 *  - Pipe at target coverage = ACV quota x coverage target
 *  - Coverage these win rates need = sum(motion ACV / motion win rate) / quota
 */
export type SimInputs = {
  quota: number;
  netNewSharePct: number;
  netNewDeal: number;
  expansionDeal: number;
  netNewWinPct: number;
  expansionWinPct: number;
  coverage: number;
};

export const DEFAULT_INPUTS: SimInputs = {
  quota: 600000,
  netNewSharePct: 60,
  netNewDeal: 30000,
  expansionDeal: 20000,
  netNewWinPct: 25,
  expansionWinPct: 40,
  coverage: 3,
};

export type SimResult = {
  netNewAcv: number;
  expansionAcv: number;
  netNewDeals: number;
  expansionDeals: number;
  netNewQualified: number;
  expansionQualified: number;
  totalDeals: number;
  totalQualified: number;
  pipeAtTarget: number;
  pipeNeeded: number;
  impliedCoverage: number;
  gap: number; // positive = shortfall against what the win rates need
  quarterly: {
    netNewQualified: number;
    expansionQualified: number;
    totalQualified: number;
    netNewDeals: number;
    expansionDeals: number;
    totalDeals: number;
    netNewAcv: number;
    expansionAcv: number;
    totalAcv: number;
  };
};

const ceilDiv = (value: number, by: number) => (value > 0 && by > 0 ? Math.ceil(value / by - 1e-9) : 0);

export function simulate(i: SimInputs): SimResult {
  const share = Math.min(Math.max(i.netNewSharePct, 0), 100) / 100;
  const netNewAcv = i.quota * share;
  const expansionAcv = i.quota - netNewAcv;
  const netNewDeals = ceilDiv(netNewAcv, i.netNewDeal);
  const expansionDeals = ceilDiv(expansionAcv, i.expansionDeal);
  const netNewQualified = ceilDiv(netNewDeals, i.netNewWinPct / 100);
  const expansionQualified = ceilDiv(expansionDeals, i.expansionWinPct / 100);
  const pipeNeeded =
    (i.netNewWinPct > 0 ? netNewAcv / (i.netNewWinPct / 100) : 0) +
    (i.expansionWinPct > 0 ? expansionAcv / (i.expansionWinPct / 100) : 0);
  const pipeAtTarget = i.quota * i.coverage;
  const q = (n: number) => Math.ceil(n / 4 - 1e-9);
  return {
    netNewAcv,
    expansionAcv,
    netNewDeals,
    expansionDeals,
    netNewQualified,
    expansionQualified,
    totalDeals: netNewDeals + expansionDeals,
    totalQualified: netNewQualified + expansionQualified,
    pipeAtTarget,
    pipeNeeded,
    impliedCoverage: i.quota > 0 ? pipeNeeded / i.quota : 0,
    gap: pipeNeeded - pipeAtTarget,
    quarterly: {
      netNewQualified: q(netNewQualified),
      expansionQualified: q(expansionQualified),
      totalQualified: q(netNewQualified + expansionQualified),
      netNewDeals: q(netNewDeals),
      expansionDeals: q(expansionDeals),
      totalDeals: q(netNewDeals + expansionDeals),
      netNewAcv: netNewAcv / 4,
      expansionAcv: expansionAcv / 4,
      totalAcv: i.quota / 4,
    },
  };
}

export const formatEur = (n: number) => "€" + Math.round(n).toLocaleString("en-IE");
