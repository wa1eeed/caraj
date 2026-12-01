import { describe, expect, it } from 'vitest';
import { assertTransition, canTransition, isTerminal, nextStates, ORDER_STATUSES, TERMINAL, CANCELLABLE } from './order-state';

describe('order state machine', () => {
  it('covers the full lifecycle happy path', () => {
    const path = ['draft', 'pending_provider', 'accepted', 'assigned', 'in_progress', 'delivered', 'completed'] as const;
    for (let i = 0; i < path.length - 1; i++) {
      expect(canTransition(path[i]!, path[i + 1]!)).toBe(true);
    }
  });

  it('rejects illegal jumps', () => {
    expect(canTransition('draft', 'completed')).toBe(false);
    expect(canTransition('accepted', 'delivered')).toBe(false);
    expect(canTransition('completed', 'in_progress')).toBe(false);
    expect(() => assertTransition('pending_provider', 'completed')).toThrow(/illegal order transition/);
  });

  it('company approval + manual-confirm branches reach pending_provider', () => {
    expect(canTransition('draft', 'awaiting_approval')).toBe(true);
    expect(canTransition('awaiting_approval', 'pending_provider')).toBe(true);
    expect(canTransition('draft', 'awaiting_customer')).toBe(true);
    expect(canTransition('awaiting_customer', 'pending_provider')).toBe(true);
  });

  it('terminal states have no exits', () => {
    for (const s of TERMINAL) {
      expect(nextStates(s)).toHaveLength(0);
      expect(isTerminal(s)).toBe(true);
    }
  });

  it('cancellable only before pickup; in_progress and delivered are not cancellable', () => {
    expect(CANCELLABLE.has('assigned')).toBe(true);
    expect(CANCELLABLE.has('in_progress')).toBe(false);
    expect(CANCELLABLE.has('delivered')).toBe(false);
    for (const s of CANCELLABLE) expect(canTransition(s, 'cancelled')).toBe(true);
  });

  it('every status is reachable in the transition table', () => {
    const targets = new Set(ORDER_STATUSES.flatMap((s) => nextStates(s)));
    // draft is the entry; every other status is some transition's target
    for (const s of ORDER_STATUSES) {
      if (s !== 'draft') expect(targets.has(s)).toBe(true);
    }
  });
});
