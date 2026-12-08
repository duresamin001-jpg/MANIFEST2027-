// Single sequential background save queue with optimistic temp-id resolution and offline auto-retry.

export function createSaveQueue({
  onItemIdResolved,
  onServerError,
  onSyncStateChange,
  onSynced,
}) {
  const queue = [];
  const idMap = new Map();
  const patchDebounceTimers = new Map();
  const pendingDebouncedPatches = new Map();

  let running = false;
  let retryTimer = null;
  let savedFadeTimer = null;
  let currentJob = null;
  let retryAttempt = 0;

  let syncState = { status: 'idle', errorMessage: '', pendingCount: 0 };

  const emit = (patch) => {
    syncState = { ...syncState, ...patch, pendingCount: queue.length + pendingDebouncedPatches.size + (running ? 1 : 0) };
    onSyncStateChange?.(syncState);
  };

  const resolveId = (id) => idMap.get(id) || id;

  const clearTimers = () => {
    if (retryTimer) {
      window.clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (savedFadeTimer) {
      window.clearTimeout(savedFadeTimer);
      savedFadeTimer = null;
    }
  };

  const processNext = async () => {
    if (running) return;
    if (queue.length === 0) {
      if (pendingDebouncedPatches.size === 0 && syncState.status !== 'idle') {
        emit({ status: 'saved', errorMessage: '' });
        savedFadeTimer = window.setTimeout(() => {
          if (!running && queue.length === 0 && pendingDebouncedPatches.size === 0) {
            emit({ status: 'idle', errorMessage: '' });
          }
        }, 2800);
        onSynced?.();
      }
      return;
    }

    running = true;
    const job = queue[0];
    currentJob = job;
    if (savedFadeTimer) {
      window.clearTimeout(savedFadeTimer);
      savedFadeTimer = null;
    }
    emit({ status: 'saving', errorMessage: '' });

    try {
      const result = await job.run(resolveId);
      retryAttempt = 0;

      if (job.type === 'add' && job.tempId && result?.item?.id) {
        idMap.set(job.tempId, result.item.id);
        onItemIdResolved?.(job.tempId, result.item);
      }

      queue.shift();
      running = false;
      currentJob = null;
      processNext();
    } catch (err) {
      running = false;
      currentJob = null;

      // Validation / auth errors (4xx except 429/408) should not retry forever
      const status = err?.status || 0;
      const isPermanent = status >= 400 && status < 500 && status !== 408 && status !== 429;
      if (isPermanent) {
        queue.shift();
        emit({
          status: 'error',
          errorMessage: err.message || 'Could not save that change.',
        });
        onServerError?.(err.message || 'Could not save that change.', job);
        processNext();
        return;
      }

      // Network / offline / transient error: keep note on board and auto-retry with backoff
      retryAttempt += 1;
      const delayMs = Math.min(12000, 1800 * Math.pow(1.7, retryAttempt - 1));
      emit({
        status: 'retrying',
        errorMessage: 'Saved on this device · retrying when connected...',
      });
      if (retryTimer) window.clearTimeout(retryTimer);
      retryTimer = window.setTimeout(() => {
        retryTimer = null;
        processNext();
      }, delayMs);
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      if (queue.length > 0 && !running) {
        if (retryTimer) {
          window.clearTimeout(retryTimer);
          retryTimer = null;
        }
        retryAttempt = 0;
        processNext();
      }
    });
  }

  return {
    enqueueAdd(tempId, initialPayload, apiCall) {
      queue.push({
        type: 'add',
        tempId,
        payload: { ...initialPayload },
        run: () => apiCall(tempId),
      });
      emit({ status: 'saving', errorMessage: '' });
      processNext();
    },

    enqueueEdit(itemId, payload, runFn) {
      // If an unstarted 'add' for this temp item is still queued, fold edits into it
      const queuedAdd = queue.find((j) => j.type === 'add' && j.tempId === itemId && j !== currentJob);
      if (queuedAdd) {
        Object.assign(queuedAdd.payload, payload);
        emit({ status: 'saving', errorMessage: '' });
        return;
      }
      queue.push({
        type: 'edit',
        itemId,
        run: (resId) => runFn(resId(itemId), payload),
      });
      emit({ status: 'saving', errorMessage: '' });
      processNext();
    },

    enqueuePatch(itemId, patch, runFn, { debounceMs = 0 } = {}) {
      const existingTimer = patchDebounceTimers.get(itemId);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
        patchDebounceTimers.delete(itemId);
      }

      const prevEntry = pendingDebouncedPatches.get(itemId);
      const mergedPatch = { ...(prevEntry?.patch || {}), ...patch };

      const commitPatch = (finalPatch) => {
        pendingDebouncedPatches.delete(itemId);
        // Merge into an unstarted 'patch' job for same item so rapid drags/edits coalesce into 1 request
        const queuedPatch = queue.find(
          (j) => j.type === 'patch' && j.itemId === itemId && j !== currentJob
        );
        if (queuedPatch) {
          queuedPatch.patch = { ...queuedPatch.patch, ...finalPatch };
          emit({ status: 'saving', errorMessage: '' });
          return;
        }
        const job = {
          type: 'patch',
          itemId,
          patch: finalPatch,
          run: (resId) => runFn(resId(itemId), job.patch),
        };
        queue.push(job);
        emit({ status: 'saving', errorMessage: '' });
        processNext();
      };

      if (debounceMs > 0) {
        pendingDebouncedPatches.set(itemId, { patch: mergedPatch, commit: commitPatch });
        emit({ status: 'saving', errorMessage: '' });
        const t = window.setTimeout(() => {
          patchDebounceTimers.delete(itemId);
          commitPatch(mergedPatch);
        }, debounceMs);
        patchDebounceTimers.set(itemId, t);
      } else {
        commitPatch(mergedPatch);
      }
    },

    enqueueDelete(itemId, runFn) {
      const existingTimer = patchDebounceTimers.get(itemId);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
        patchDebounceTimers.delete(itemId);
      }
      pendingDebouncedPatches.delete(itemId);

      // If the 'add' hasn't even started sending yet, cancel all queued work for that temp item cleanly
      const queuedAddIdx = queue.findIndex(
        (j) => j.type === 'add' && j.tempId === itemId && j !== currentJob
      );
      if (queuedAddIdx !== -1) {
        for (let i = queue.length - 1; i >= 0; i--) {
          if (queue[i] !== currentJob && (queue[i].tempId === itemId || queue[i].itemId === itemId)) {
            queue.splice(i, 1);
          }
        }
        if (queue.length === 0 && !running) {
          emit({ status: 'idle', errorMessage: '' });
        }
        return;
      }

      // Drop any unstarted patches/edits for the deleted item
      for (let i = queue.length - 1; i >= 0; i--) {
        if (queue[i] !== currentJob && queue[i].itemId === itemId) {
          queue.splice(i, 1);
        }
      }

      queue.push({
        type: 'delete',
        itemId,
        run: (resId) => runFn(resId(itemId)),
      });
      emit({ status: 'saving', errorMessage: '' });
      processNext();
    },

    flushDebouncedAndWait(timeoutMs = 5000) {
      // Trigger any debounced tilt/resize timers immediately before leaving My Board
      for (const [itemId, t] of patchDebounceTimers.entries()) {
        window.clearTimeout(t);
        patchDebounceTimers.delete(itemId);
        const entry = pendingDebouncedPatches.get(itemId);
        if (entry) {
          entry.commit(entry.patch);
        }
      }
      return new Promise((resolve) => {
        const start = Date.now();
        const check = () => {
          if ((!running && queue.length === 0) || Date.now() - start >= timeoutMs) {
            resolve();
            return;
          }
          window.setTimeout(check, 60);
        };
        check();
      });
    },

    destroy() {
      clearTimers();
      for (const t of patchDebounceTimers.values()) window.clearTimeout(t);
      patchDebounceTimers.clear();
    },
  };
}
