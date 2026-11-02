import { Task } from '../../types';
import { OutboxMutation, SyncMetadata } from './types';

const DB_NAME = 'DHLC_Local_DB_v1';
const DB_VERSION = 1;

let dbInstance: IDBDatabase | null = null;

export async function getLocalDB(): Promise<IDBDatabase> {
  if (dbInstance) return dbInstance;

  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB not supported in this environment'));
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('[IndexedDB] Failed to open database:', request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      dbInstance.onversionchange = () => {
        dbInstance?.close();
        dbInstance = null;
      };
      resolve(dbInstance);
    };

    request.onupgradeneeded = (e: IDBVersionChangeEvent) => {
      const db = (e.target as IDBOpenDBRequest).result;

      // 1. Tasks Store (Persistent Offline Cache)
      if (!db.objectStoreNames.contains('tasks')) {
        const taskStore = db.createObjectStore('tasks', { keyPath: 'taskId' });
        taskStore.createIndex('dateKey', 'dateKey', { unique: false });
        taskStore.createIndex('assignedTo', 'assignedTo', { unique: false });
        taskStore.createIndex('assignedDepartmentId', 'assignedDepartmentId', { unique: false });
        taskStore.createIndex('status', 'status', { unique: false });
        taskStore.createIndex('updatedAt', 'updatedAt', { unique: false });
        taskStore.createIndex('_deleted', '_deleted', { unique: false });
      }

      // 2. Outbox Store (Pending Offline Mutations Queue)
      if (!db.objectStoreNames.contains('outbox')) {
        const outboxStore = db.createObjectStore('outbox', { keyPath: 'mutationId' });
        outboxStore.createIndex('status', 'status', { unique: false });
        outboxStore.createIndex('clientTimestamp', 'clientTimestamp', { unique: false });
        outboxStore.createIndex('taskId', 'taskId', { unique: false });
      }

      // 3. Sync Metadata Store (High-Water Mark & Checkpoints)
      if (!db.objectStoreNames.contains('sync_metadata')) {
        db.createObjectStore('sync_metadata', { keyPath: 'key' });
      }
    };
  });
}

// ----------------- Tasks Store Operations -----------------

export async function getAllLocalTasks(): Promise<Task[]> {
  const db = await getLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('tasks', 'readonly');
    const store = tx.objectStore('tasks');
    const request = store.getAll();

    request.onsuccess = () => {
      const all: any[] = request.result || [];
      // Filter out tombstones locally
      const activeTasks = all.filter(t => !t._deleted) as Task[];
      resolve(activeTasks);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function putLocalTask(task: Task): Promise<void> {
  const db = await getLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('tasks', 'readwrite');
    const store = tx.objectStore('tasks');
    const request = store.put(task);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function bulkPutLocalTasks(tasks: Task[]): Promise<void> {
  if (tasks.length === 0) return;
  const db = await getLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('tasks', 'readwrite');
    const store = tx.objectStore('tasks');

    tasks.forEach(task => {
      if ((task as any)._deleted) {
        store.delete(task.taskId);
      } else {
        store.put(task);
      }
    });

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteLocalTask(taskId: string): Promise<void> {
  const db = await getLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('tasks', 'readwrite');
    const store = tx.objectStore('tasks');
    const request = store.delete(taskId);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

// ----------------- Outbox Store Operations -----------------

export async function saveOutboxMutation(mutation: OutboxMutation): Promise<void> {
  const db = await getLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('outbox', 'readwrite');
    const store = tx.objectStore('outbox');
    const request = store.put(mutation);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getPendingMutations(): Promise<OutboxMutation[]> {
  const db = await getLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('outbox', 'readonly');
    const store = tx.objectStore('outbox');
    const request = store.getAll();

    request.onsuccess = () => {
      const results: OutboxMutation[] = request.result || [];
      // Sort chronologically (FIFO)
      results.sort((a, b) => new Date(a.clientTimestamp).getTime() - new Date(b.clientTimestamp).getTime());
      resolve(results);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function removeOutboxMutation(mutationId: string): Promise<void> {
  const db = await getLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('outbox', 'readwrite');
    const store = tx.objectStore('outbox');
    const request = store.delete(mutationId);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getOutboxCount(): Promise<number> {
  const db = await getLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('outbox', 'readonly');
    const store = tx.objectStore('outbox');
    const request = store.count();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ----------------- Sync Metadata Operations -----------------

export async function getSyncMetadata(key: string): Promise<SyncMetadata | null> {
  const db = await getLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('sync_metadata', 'readonly');
    const store = tx.objectStore('sync_metadata');
    const request = store.get(key);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function setSyncMetadata(meta: SyncMetadata): Promise<void> {
  const db = await getLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('sync_metadata', 'readwrite');
    const store = tx.objectStore('sync_metadata');
    const request = store.put(meta);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
