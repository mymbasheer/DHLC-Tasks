import { 
  db, 
  collection, 
  query, 
  where, 
  orderBy, 
  limit, 
  getDocs 
} from '../../firebase';
import { Task } from '../../types';
import { 
  getSyncMetadata, 
  setSyncMetadata, 
  bulkPutLocalTasks, 
  deleteLocalTask 
} from './db';
import { DeltaSyncResult } from './types';

const SYNC_METADATA_KEY = 'tasks_high_water_mark';
const DEFAULT_BOOTSTRAP_WINDOW_DAYS = 30;

function getDefaultCheckpoint(): string {
  const d = new Date();
  d.setDate(d.getDate() - DEFAULT_BOOTSTRAP_WINDOW_DAYS);
  return d.toISOString();
}

export async function pullDeltas(params: {
  uid: string;
  role: string;
  deptIds?: string[];
}): Promise<DeltaSyncResult> {
  const { uid, role, deptIds = [] } = params;

  // Retrieve current high-water mark timestamp
  const meta = await getSyncMetadata(SYNC_METADATA_KEY);
  let lastSyncedAt = meta?.lastSyncedAt || getDefaultCheckpoint();

  let updatedCount = 0;
  let deletedCount = 0;
  let maxUpdatedAt = lastSyncedAt;

  const tasksToUpsert: Task[] = [];
  const taskIdsToDelete: string[] = [];

  try {
    const queryPromises: Promise<any>[] = [];

    if (role === 'Admin') {
      // Admin: Pull all delta updates across organization
      const q = query(
        collection(db, 'tasks'),
        where('updatedAt', '>', lastSyncedAt),
        orderBy('updatedAt', 'asc'),
        limit(100)
      );
      queryPromises.push(getDocs(q));
    } else {
      // Personnel: Pull only scoped tasks (assignedTo, createdBy, departments)
      const assignedQ = query(
        collection(db, 'tasks'),
        where('assignedTo', '==', uid),
        where('updatedAt', '>', lastSyncedAt),
        orderBy('updatedAt', 'asc'),
        limit(100)
      );
      queryPromises.push(getDocs(assignedQ));

      const createdQ = query(
        collection(db, 'tasks'),
        where('createdBy', '==', uid),
        where('updatedAt', '>', lastSyncedAt),
        orderBy('updatedAt', 'asc'),
        limit(100)
      );
      queryPromises.push(getDocs(createdQ));

      if (deptIds.length > 0) {
        const deptQ = deptIds.length === 1
          ? query(
              collection(db, 'tasks'),
              where('assignedDepartmentId', '==', deptIds[0]),
              where('updatedAt', '>', lastSyncedAt),
              orderBy('updatedAt', 'asc'),
              limit(100)
            )
          : query(
              collection(db, 'tasks'),
              where('assignedDepartmentId', 'in', deptIds.slice(0, 10)),
              where('updatedAt', '>', lastSyncedAt),
              orderBy('updatedAt', 'asc'),
              limit(100)
            );
        queryPromises.push(getDocs(deptQ));
      }
    }

    const snapshots = await Promise.all(queryPromises);

    for (const snap of snapshots) {
      for (const d of snap.docs) {
        const data = d.data() as Task;
        const task: Task = { ...data, taskId: d.id };

        if (task.updatedAt && task.updatedAt > maxUpdatedAt) {
          maxUpdatedAt = task.updatedAt;
        }

        // Check for tombstone / soft deletion
        if ((task as any)._deleted || task.status === 'Cancelled') {
          taskIdsToDelete.push(task.taskId);
          deletedCount++;
        } else {
          tasksToUpsert.push(task);
          updatedCount++;
        }
      }
    }

    // Apply delta batch to local IndexedDB
    if (tasksToUpsert.length > 0) {
      await bulkPutLocalTasks(tasksToUpsert);
    }
    for (const id of taskIdsToDelete) {
      await deleteLocalTask(id);
    }

    // Advance high-water mark if deltas were pulled
    if (maxUpdatedAt > lastSyncedAt) {
      await setSyncMetadata({
        key: SYNC_METADATA_KEY,
        lastSyncedAt: maxUpdatedAt,
        inFlight: false
      });
    }

    return {
      updatedCount,
      deletedCount,
      newHighWaterMark: maxUpdatedAt
    };
  } catch (err) {
    console.warn('[DeltaSync] Delta pull notice:', err);
    return {
      updatedCount: 0,
      deletedCount: 0,
      newHighWaterMark: lastSyncedAt
    };
  }
}

export async function resetHighWaterMark(): Promise<void> {
  await setSyncMetadata({
    key: SYNC_METADATA_KEY,
    lastSyncedAt: getDefaultCheckpoint(),
    inFlight: false
  });
}
