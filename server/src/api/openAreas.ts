import type { AreaId } from '@discover/shared';

// Departments the app is open on, with their big cities. The others stay collected in the database
// but are neither listed nor served: for now Détour ships with Helsinki alone (decision of 2026-12-15).
export const OPEN_DEPARTMENTS: readonly AreaId[] = ['helsinki'];

export function isOpenArea(
  area: { id: AreaId; departmentId: AreaId | null },
  open: readonly AreaId[] = OPEN_DEPARTMENTS,
): boolean {
  return open.includes(area.departmentId ?? area.id);
}
