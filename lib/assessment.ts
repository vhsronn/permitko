// PK-21 and PK-22: an application's assessed fees, as computed by the
// database function compute_assessment.

export type AssessmentItem = { fee: string; basis: string; amount: number };
export type Assessment = { items: AssessmentItem[]; total: number; computedAt: string };

export function toAssessment(row: { breakdown: unknown; total_amount: number | string; computed_at: string } | null): Assessment | null {
  if (!row) return null;
  const items = (Array.isArray(row.breakdown) ? row.breakdown : []) as { fee: string; basis: string; amount: number | string }[];
  return {
    items: items.map((i) => ({ fee: i.fee, basis: i.basis, amount: Number(i.amount) })),
    total: Number(row.total_amount),
    computedAt: row.computed_at,
  };
}

export const peso = (n: number) => `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
