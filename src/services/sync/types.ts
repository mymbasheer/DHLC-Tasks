// Delta Sync & Outbox Types for DHLC-Tasks

export type MutationAction = 
  | 'CREATE_TASK'
  | 'UPDATE_TASK'
  | 'UPDATE_STATUS'
  | 'ADD_COMMENT'
  | 'TRANSFER_TASK'
  | 'UPDATE_CHECKLIST'
  | 'UPDATE_FOLLOWUP'
  | 'ADMIN_TASK_ACTION'
  | 'SOFT_DELETE_TASK';

export interface OutboxMutation {
  mutationId: string;
  taskId: string;
  action: MutationAction;
  payload: any;
  clientTimestamp: string;
  retryCount: number;
  status: 'pending' | 'in_flight' | 'failed';
  lastError?: string;
}

export interface SyncMetadata {
  key: string;
  lastSyncedAt: string;
  lastFullSyncAt?: string;
  inFlight: boolean;
}

export interface DeltaSyncResult {
  updatedCount: number;
  deletedCount: number;
  newHighWaterMark: string;
}

export type SyncEngineState = 'synced' | 'saving_local' | 'syncing' | 'offline';

export interface SyncStateEvent {
  state: SyncEngineState;
  pendingCount: number;
  lastSyncedAt: string | null;
}
