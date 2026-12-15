import type { RestaurantSnapshot } from '../types.js';

const emptyReportSummary: RestaurantSnapshot['reportSummary'] = {
  period: '',
  sales: 0,
  profit: 0,
  averageTicket: 0,
  bestBranch: '',
  bestSeller: '',
};

/** Snapshot completo para el front: evita campos undefined que rompen componentes compartidos. */
export function buildKioskBootstrapSnapshot(
  snapshot: RestaurantSnapshot,
  branchId: number,
): RestaurantSnapshot {
  const tables = snapshot.tables
    .filter((table) => table.branchId === branchId)
    .map(({ id, code, area, capacity, status, sortOrder, branchId: tableBranchId }) => ({
      id,
      code,
      area,
      capacity,
      status,
      sortOrder,
      branchId: tableBranchId,
    }));

  const branches = snapshot.branches.filter((branch) => branch.id === branchId);

  return {
    brand: snapshot.brand,
    branches,
    menuCategories: snapshot.menuCategories,
    menuProducts: snapshot.menuProducts,
    tables,
    tableAreas: snapshot.tableAreas ?? [],
    dashboardMetrics: [],
    salesTrend: [],
    topProducts: [],
    activeOrders: [],
    unassignedCounterOrders: [],
    kitchenOrders: [],
    barOrders: [],
    pastryOrders: [],
    inventoryItems: [],
    inventoryMovements: [],
    purchaseReceipts: [],
    wasteRecords: [],
    customers: [],
    deliveryOrders: [],
    reportSummary: emptyReportSummary,
    cashShift: null,
    cashMovements: [],
  };
}