const exact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})
const short = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

/** A film's budget as players see it: "$14 million", "$350,000", or "Not reported". */
export function formatBudget(usd: number | null): string {
  if (usd === null) return 'Not reported'
  return usd < 1_000_000 ? exact.format(usd) : `${short.format(usd / 1_000_000)} million`
}
