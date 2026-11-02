import { Task } from '../../types';
import { 
  getAllLocalTasks, 
  putLocalTask, 
  deleteLocalTask, 
  getOutboxCount, 
  getSyncMetadata 
} from './db';
import { enqueueMutation, flushOutbox } from './outbox';
import { pullDeltas, resetHighWaterMark } from './deltaSync';
import { MutationAction, SyncEngineState, SyncStateEvent } from './types';

class SyncEngine {
  private listeners: ((event: SyncStateEvent) => void)[] = [];
  private currentState: SyncEngineState = typeof navigator !== 'undefined' && navigator.onLine ? 'synced' : 'offline';

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.handleNetworkChange(true));
      window.addEventListener('offline', () => this.handleNetworkChange(false));
    }
  }

  private async handleNetworkChange(online: boolean) {
    if (online) {
      this.setState('syncing');
      try {
        await flushOutbox();
      } finally {
        this.setState('synced');
      }
    } else {
      this.setState('offline');
    }
  }

  public subscribe(callback: (event: SyncStateEvent) => void): () => void {
    this.listeners.push(callback);
    // Emit immediate current state
    this.emitState();
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  private async emitState() {
    const pendingCount = await getOutboxCount();
    const meta = await getSyncMetadata('tasks_high_water_mark');
    const event: SyncStateEvent = {
      state: this.currentState,
      pendingCount,
      lastSyncedAt: meta?.lastSyncedAt || null
    };
    this.listeners.forEach(cb => cb(event));
  }

  private setState(state: SyncEngineState) {
    this.currentState = state;
    this.emitState();
  }

  public getState(): SyncEngineState {
    return this.currentState;
  }

  public async getPendingCount(): Promise<number> {
    return getOutboxCount();
  }

  /**
   * Fast 0ms local hydration from IndexedDB
   */
  public async getLocalTasks(uid: string, role: string, deptIds: string[] = []): Promise<Task[]> {
    const all = await getAllLocalTasks();
    if (role === 'Admin') {
      return all;
    }
    // Filter for current personnel
    return all.filter(t => 
      t.assignedTo === uid || 
      t.createdBy === uid || 
      (t.assignedDepartmentId && deptIds.includes(t.assignedDepartmentId))
    );
  }

  /**
   * Perform an optimistic mutation: saves locally immediately and enqueues to Outbox
   */
  public async mutate(
    action: MutationAction,
    task: Task,
    deltaPayload?: any
  ): Promise<void> {
    const nowIso = new Date().toISOString();
    const payload = deltaPayload || { ...task, updatedAt: nowIso };

    // 1. Optimistic IndexedDB write
    if (action === 'SOFT_DELETE_TASK') {
      await deleteLocalTask(task.taskId);
    } else {
      const mergedTask: Task = { ...task, ...payload, updatedAt: nowIso, _syncStatus: 'pending' };
      await putLocalTask(mergedTask);
    }

    // 2. Enqueue mutation in Outbox
    await enqueueMutation(action, task.taskId, payload);

    if (this.currentState === 'offline') {
      this.setState('saving_local');
    } else {
      this.emitState();
    }
  }

  /**
   * Full two-way synchronization: Drains Outbox (push) and Pulls Deltas
   */
  public async sync(params: {
    uid: string;
    role: string;
    deptIds?: string[];
  }): Promise<{ outboxProcessed: number; deltasUpdated: number }> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setState('offline');
      return { outboxProcessed: 0, deltasUpdated: 0 };
    }

    this.setState('syncing');

    try {
      // 1. Push Outbox mutations first
      const { processed: outboxProcessed } = await flushOutbox();

      // 2. Pull modified deltas from Firestore
      const deltaResult = await pullDeltas(params);

      this.setState('synced');
      return {
        outboxProcessed,
        deltasUpdated: deltaResult.updatedCount
      };
    } catch (err) {
      console.warn('[SyncEngine] Sync notice:', err);
      this.setState('synced');
      return { outboxProcessed: 0, deltasUpdated: 0 };
    }
  }

  public async flushOutbox(): Promise<{ processed: number; failed: number }> {
    return flushOutbox();
  }

  public async resetHighWaterMark(): Promise<void> {
    return resetHighWaterMark();
  }
}

export const syncEngine = new SyncEngine();
export * from './types';
export * from './db';
