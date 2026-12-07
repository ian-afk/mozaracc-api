export function formatEstimateGenId(id: number): string {
  return `EST-${String(id).padStart(3, '0')}`;
}
