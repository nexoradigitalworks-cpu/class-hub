/**
 * Resilient Offline / Weak-Network Mutation Queue
 * Persists retryable user actions in localStorage when offline or on network failure,
 * automatically flushes them when connectivity returns, and notifies active views.
 */

export type QueuedActionType =
  | 'ADD_EVENT'
  | 'ADD_NOTICE'
  | 'ADD_SURVEY'
  | 'VOTE_SURVEY'
  | 'ADD_REPRESENTATION'
  | 'UPDATE_TIMETABLE_SLOT'
  | 'TOGGLE_VOLUNTEER'
  | 'SAVE_STUDENT_DETAILS';

export interface QueuedOfflineAction {
  id: string;
  type: QueuedActionType;
  label: string;
  payload: Record<string, any>;
  createdAt: string;
  attempts: number;
}

export type OfflineActionExecutor = (action: QueuedOfflineAction) => Promise<void>;

const STORAGE_KEY = 'classhub_offline_sync_queue_v1';
export const OFFLINE_SYNCED_EVENT = 'classhub-offline-synced';

type Listener = (items: QueuedOfflineAction[], syncing: boolean) => void;

const listeners = new Set<Listener>();
let executorRef: OfflineActionExecutor | null = null;
let isFlushing = false;
let initializedOnlineListener = false;

function readQueue(): QueuedOfflineAction[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(items: QueuedOfflineAction[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  } catch {
    // localStorage quota or restricted mode
  }
  notifyListeners();
}

function notifyListeners(): void {
  const items = readQueue();
  listeners.forEach((fn) => fn(items, isFlushing));
}

export function isOfflineOrNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }
  const msg = String((error as any)?.message || error || '').toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('timeout') ||
    msg.includes('connessione') ||
    msg.includes('offline')
  );
}

export function getQueuedOfflineActions(): QueuedOfflineAction[] {
  return readQueue();
}

export function getPendingQueueCount(): number {
  return readQueue().length;
}

export function subscribeOfflineQueue(listener: Listener): () => void {
  listeners.add(listener);
  listener(readQueue(), isFlushing);
  return () => {
    listeners.delete(listener);
  };
}

export function registerOfflineQueueExecutor(executor: OfflineActionExecutor): void {
  executorRef = executor;
  if (!initializedOnlineListener && typeof window !== 'undefined') {
    initializedOnlineListener = true;
    window.addEventListener('online', () => {
      void flushOfflineQueue();
    });
  }
  if (typeof navigator !== 'undefined' && navigator.onLine && readQueue().length > 0) {
    void flushOfflineQueue();
  }
}

export function enqueueOfflineAction(
  type: QueuedActionType,
  label: string,
  payload: Record<string, any>
): QueuedOfflineAction {
  const items = readQueue();
  const item: QueuedOfflineAction = {
    id: `oq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type,
    label,
    payload,
    createdAt: new Date().toISOString(),
    attempts: 0
  };
  writeQueue([...items, item]);
  return item;
}

export async function flushOfflineQueue(): Promise<{ syncedCount: number; remainingCount: number }> {
  if (isFlushing || !executorRef) {
    return { syncedCount: 0, remainingCount: readQueue().length };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { syncedCount: 0, remainingCount: readQueue().length };
  }

  const queue = readQueue();
  if (queue.length === 0) {
    return { syncedCount: 0, remainingCount: 0 };
  }

  isFlushing = true;
  notifyListeners();

  let syncedCount = 0;
  const remaining: QueuedOfflineAction[] = [];

  for (let i = 0; i < queue.length; i++) {
    const action = queue[i];
    try {
      await executorRef(action);
      syncedCount++;
    } catch (err) {
      if (isOfflineOrNetworkError(err)) {
        // Keep this and all remaining actions in order
        remaining.push({ ...action, attempts: action.attempts + 1 }, ...queue.slice(i + 1));
        break;
      }
      // Permanent / validation failure after retries: drop only after 3 attempts or keep once
      if (action.attempts < 2) {
        remaining.push({ ...action, attempts: action.attempts + 1 });
      }
    }
  }

  isFlushing = false;
  writeQueue(remaining);

  if (syncedCount > 0 && typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(OFFLINE_SYNCED_EVENT, {
        detail: { syncedCount, remainingCount: remaining.length }
      })
    );
  }

  return { syncedCount, remainingCount: remaining.length };
}

export function clearOfflineQueue(): void {
  writeQueue([]);
}
