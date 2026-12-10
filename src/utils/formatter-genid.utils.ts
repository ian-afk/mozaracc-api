export function formatGenId(init: string, id: number): string {
  return `${init}-${String(id).padStart(4, '0')}`;
}
