const corePoints: Record<string, number> = {
  'BOOKKEEPING & RECONCILIATION': 10,
  'MONTH END ADJUSTING/ACCRUALS': 10,
  'AR PROCESSING': 5,
  'AP PROCESSING': 5,
  'PAYROLL PROCESSING': 25,
};

const cfoPoints: Record<string, number> = {
  'STRATEGIC PLANNING & ADVISORY': 4,
  'FINANCIAL MODELING & FORECASTING': 1,
  '13 WEEK ROLLING CASH FLOW ENGINE': 3,
  'KPI & EXECUTIVE DASHBOARD BUILD': 2,
};

const cfoTiers: Record<string, { name: string; baseFee: number }> = {
  'UNDER 5 MILLION': { name: 'Bronze', baseFee: 3450 },
  '$5 MILLION TO $15 MILLION': { name: 'Silver', baseFee: 5350 },
  '$15 MILLION TO $30 MILLION': { name: 'Gold', baseFee: 7250 },
  'OVER $30M': { name: 'Diamond', baseFee: 9150 },
};

function servicePoints(
  services: string[] | null,
  weights: Record<string, number>,
) {
  const selections = new Set(
    (services ?? []).map((service) =>
      service
        .trim()
        .toUpperCase()
        .replace(/^13[-–]WEEK /, '13 WEEK '),
    ),
  );

  let points = 0;
  for (const service of selections) {
    const weight = weights[service];
    if (weight === undefined) return null;
    points += weight;
  }

  return points;
}

type PricingInput = {
  coreServices: string[] | null;
  cfoServices: string[] | null;
  clientAnnualRev: string | null;
  noOfTransaction: number | string | null;
};

export function calculateEstimatePricing(estimate: PricingInput) {
  const coreWeight = servicePoints(estimate.coreServices, corePoints);
  const cfoWeight = servicePoints(estimate.cfoServices, cfoPoints);
  if (coreWeight === null || cfoWeight === null) return null;

  const transactions = Number(estimate.noOfTransaction ?? 0);
  if (
    coreWeight > 0 &&
    (!Number.isSafeInteger(transactions) || transactions < 0)
  ) {
    return null;
  }

  const coreTiers = [
    {
      name: 'Starter',
      minPoints: 1,
      baseFee: 450,
      threshold: 144,
      surcharge: 350,
      divisor: 240,
    },
    {
      name: 'Essentials',
      minPoints: 15,
      baseFee: 950,
      threshold: 270,
      surcharge: 350,
      divisor: 450,
    },
    {
      name: 'Enterprise',
      minPoints: 35,
      baseFee: 1350,
      threshold: 390,
      surcharge: 400,
      divisor: 650,
    },
  ];
  const coreTier = coreTiers.findLast((tier) => coreWeight >= tier.minPoints);
  const core = coreTier
    ? {
        name: coreTier.name,
        cents:
          coreTier.baseFee * 100 +
          (transactions > coreTier.threshold
            ? Math.round(
                (coreTier.surcharge * 100 * transactions) / coreTier.divisor,
              )
            : 0),
      }
    : null;

  const revenueBand = estimate.clientAnnualRev?.trim().toUpperCase() ?? '';
  const cfoTier =
    estimate.cfoServices != null ? cfoTiers[revenueBand] : undefined;
  if (cfoWeight > 0 && !cfoTier) return null;

  const cfo = cfoTier
    ? {
        name: cfoTier.name,
        cents: (cfoTier.baseFee + (cfoWeight >= 2 ? 135 * cfoWeight : 0)) * 100,
      }
    : null;

  const selectedPlan = cfo ?? core;
  if (!selectedPlan) return null;

  return {
    core,
    cfo,
    plan: selectedPlan.name,
    totalCents: (core?.cents ?? 0) + (cfo?.cents ?? 0),
  };
}
