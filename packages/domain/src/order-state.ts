/**
 * Order lifecycle (wf-04, docs/03-workflows.md). The canonical state set is the
 * `order_status` enum in db/migrations/0001_foundation.sql; the granular tracking
 * sub-states of the workflow doc (en_route_pickup, at_pickup, picked_up, at_stop,
 * at_final) live inside `in_progress` and are tracked on transport_stops/handovers.
 */
export type OrderStatus =
  | 'draft'
  | 'awaiting_approval'
  | 'awaiting_customer'
  | 'pending_provider'
  | 'accepted'
  | 'assigned'
  | 'in_progress'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'rejected'
  | 'expired';

export const ORDER_STATUSES: readonly OrderStatus[] = [
  'draft',
  'awaiting_approval',
  'awaiting_customer',
  'pending_provider',
  'accepted',
  'assigned',
  'in_progress',
  'delivered',
  'completed',
  'cancelled',
  'rejected',
  'expired',
];

/** Allowed forward transitions. Terminal states map to an empty set. */
const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  draft: ['awaiting_approval', 'awaiting_customer', 'pending_provider', 'cancelled'],
  awaiting_approval: ['pending_provider', 'rejected', 'cancelled'],
  awaiting_customer: ['pending_provider', 'rejected', 'cancelled'],
  pending_provider: ['accepted', 'rejected', 'expired', 'cancelled'],
  accepted: ['assigned', 'cancelled'],
  assigned: ['in_progress', 'cancelled'],
  in_progress: ['delivered', 'cancelled'],
  delivered: ['completed'],
  completed: [],
  cancelled: [],
  rejected: [],
  expired: [],
};

/** States from which the customer/provider may still cancel (before pickup). */
export const CANCELLABLE: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  'draft',
  'awaiting_approval',
  'awaiting_customer',
  'pending_provider',
  'accepted',
  'assigned',
]);

export const TERMINAL: ReadonlySet<OrderStatus> = new Set<OrderStatus>(['completed', 'cancelled', 'rejected', 'expired']);

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

/** Throws when the transition is not allowed (use at every state-changing boundary). */
export function assertTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`illegal order transition ${from} → ${to}`);
  }
}

export function nextStates(from: OrderStatus): readonly OrderStatus[] {
  return TRANSITIONS[from] ?? [];
}

export function isTerminal(s: OrderStatus): boolean {
  return TERMINAL.has(s);
}
