import { db, doc, setDoc, updateDoc, arrayUnion } from '../../firebase';
import { 
  saveOutboxMutation, 
  getPendingMutations, 
  removeOutboxMutation, 
  getOutboxCount 
} from './db';
import { OutboxMutation, MutationAction } from './types';

let isFlushing = false;

export function isOutboxFlushing(): boolean {
  return isFlushing;
}

export async function enqueueMutation(
  action: MutationAction,
  taskId: string,
  payload: any
): Promise<OutboxMutation> {
  const mutation: OutboxMutation = {
    mutationId: 'mut_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
    taskId,
    action,
    payload,
    clientTimestamp: new Date().toISOString(),
    retryCount: 0,
    status: 'pending'
  };

  await saveOutboxMutation(mutation);

  // If online, immediately trigger background flush
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    flushOutbox().catch(err => console.warn('[Outbox] Auto-flush non-critical error:', err));
  }

  return mutation;
}

export async function flushOutbox(
  onProgress?: (pendingRemaining: number) => void
): Promise<{ processed: number; failed: number }> {
  if (isFlushing) {
    return { processed: 0, failed: 0 };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { processed: 0, failed: 0 };
  }

  isFlushing = true;
  let processed = 0;
  let failed = 0;

  try {
    const queue = await getPendingMutations();

    for (const mutation of queue) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        // Paused due to disconnect
        break;
      }

      try {
        const taskRef = doc(db, 'tasks', mutation.taskId);

        switch (mutation.action) {
          case 'CREATE_TASK':
            await setDoc(taskRef, mutation.payload);
            break;

          case 'UPDATE_TASK':
          case 'UPDATE_STATUS':
          case 'TRANSFER_TASK':
          case 'UPDATE_CHECKLIST':
          case 'UPDATE_FOLLOWUP':
          case 'ADMIN_TASK_ACTION':
            await setDoc(taskRef, mutation.payload, { merge: true });
            break;

          case 'ADD_COMMENT':
            if (mutation.payload.comment) {
              try {
                // Atomic append so concurrent comments are never overwritten
                await updateDoc(taskRef, {
                  comments: arrayUnion(mutation.payload.comment),
                  updatedAt: mutation.payload.updatedAt || new Date().toISOString()
                });
              } catch {
                // Fallback to setDoc merge if document was local-only
                await setDoc(taskRef, {
                  comments: arrayUnion(mutation.payload.comment),
                  updatedAt: mutation.payload.updatedAt || new Date().toISOString()
                }, { merge: true });
              }
            }
            break;

          case 'SOFT_DELETE_TASK':
            await setDoc(taskRef, {
              _deleted: true,
              deletedAt: mutation.payload.deletedAt || new Date().toISOString(),
              updatedAt: mutation.payload.updatedAt || new Date().toISOString(),
              status: 'Cancelled'
            }, { merge: true });
            break;

          default:
            await setDoc(taskRef, mutation.payload, { merge: true });
            break;
        }

        // Successfully synchronized to cloud
        await removeOutboxMutation(mutation.mutationId);
        processed++;

        if (onProgress) {
          const remaining = await getOutboxCount();
          onProgress(remaining);
        }
      } catch (err: any) {
        console.error(`[Outbox] Error syncing mutation ${mutation.mutationId}:`, err);
        failed++;

        mutation.retryCount = (mutation.retryCount || 0) + 1;
        mutation.status = 'failed';
        mutation.lastError = err?.message || String(err);
        await saveOutboxMutation(mutation);

        // If network connectivity dropped, abort remainder of queue
        if (!navigator.onLine || err?.code === 'unavailable') {
          break;
        }
      }
    }
  } finally {
    isFlushing = false;
  }

  return { processed, failed };
}
