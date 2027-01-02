export const FREE_PLANNER_LIST_LIMIT = 1;
export const FREE_PLANNER_ITEMS_PER_LIST = 5;

export interface PlannerAccess {
  unlimited: boolean;
  maxLists: number;
  maxItemsPerList: number;
  canCreateList: (currentCount: number) => boolean;
  canAddItem: (currentItemCount: number) => boolean;
}

// Standalone commercial gate ready to wire into feat/monetization entitlements.
export function resolvePlannerAccess(hasFullAccess: boolean): PlannerAccess {
  if (hasFullAccess) {
    return {
      unlimited: true,
      maxLists: Number.POSITIVE_INFINITY,
      maxItemsPerList: Number.POSITIVE_INFINITY,
      canCreateList: () => true,
      canAddItem: () => true,
    };
  }
  return {
    unlimited: false,
    maxLists: FREE_PLANNER_LIST_LIMIT,
    maxItemsPerList: FREE_PLANNER_ITEMS_PER_LIST,
    canCreateList: (count) => count < FREE_PLANNER_LIST_LIMIT,
    canAddItem: (count) => count < FREE_PLANNER_ITEMS_PER_LIST,
  };
}

export function usePlannerAccess(hasFullAccess = true): PlannerAccess {
  return resolvePlannerAccess(hasFullAccess);
}
