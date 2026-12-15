import type { RestaurantOrder, RestaurantTable } from '@/types/restaurant';

export function waiterOrderForTable(table: RestaurantTable, orderByTableCode: Map<string, RestaurantOrder>) {
  if (!table.code) {
    return null;
  }
  return orderByTableCode.get(table.code) ?? null;
}

export function hasDualOrderSources(table: RestaurantTable, orderByTableCode: Map<string, RestaurantOrder>) {
  return Boolean(table.counterHold && waiterOrderForTable(table, orderByTableCode));
}