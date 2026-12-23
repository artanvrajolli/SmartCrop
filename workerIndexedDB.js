class StoreIndexedDB {
    db = null;
    dbError = null;
    queueJobs = [];

    constructor() {
        this.init();
    }

    init() {
        try {
            const request = indexedDB.open('indexStorage', 3);

            request.onupgradeneeded = (event) => {
                this.initIndexedDB('upgrade', event);
            };

            request.onsuccess = (event) => {
                this.initIndexedDB('success', event);
            };

            request.onerror = (event) => {
                this.dbError = event.target?.error || new Error('Failed to open IndexedDB');
                this._flushQueueWithError();
            };
        } catch (err) {
            this.dbError = err;
            this._flushQueueWithError();
        }
    }

    initIndexedDB(type, event) {
        if (!['upgrade', 'success'].includes(type)) {
            throw new Error(`Invalid type: ${type}`);
        }

        if (type === 'upgrade') {
            this.db = event.target.result;
            if (this.db.objectStoreNames.contains('images')) {
                this.db.deleteObjectStore('images');
            }
            this.db.createObjectStore('images', {
                keyPath: 'id',
                autoIncrement: true,
            });
            return;
        }

        if (type === 'success') {
            this.db = event.target.result;
            this._runQueueJobs();
        }
    }

    _flushQueueWithError() {
        while (this.queueJobs.length > 0) {
            const { args } = this.queueJobs.shift();
            const callback = args[args.length - 1];
            if (typeof callback === 'function') {
                callback(null, 'error');
            }
        }
    }

    _runQueueJobs() {
        while (this.queueJobs.length > 0) {
            const { type, args } = this.queueJobs.shift();
            this[type](...args);
        }
    }

    addImage(dataBlob, generatedID, dataBlobThumbnail, meta = {}, callback = () => {}) {
        if (this.dbError) {
            callback(null, 'error');
            return;
        }
        if (!this.db) {
            this.queueJobs.push({
                type: 'addImage',
                args: [dataBlob, generatedID, dataBlobThumbnail, meta, callback],
            });
            return;
        }

        const transaction = this.db.transaction(['images'], 'readwrite');
        let settled = false;
        const finish = (result, status) => {
            if (settled) return;
            settled = true;
            callback(result, status);
        };

        transaction.onerror = () => {
            finish(null, 'error');
        };

        const objectStore = transaction.objectStore('images');
        const cursorRequest = objectStore.openCursor();

        cursorRequest.onerror = () => {
            finish(null, 'error');
        };

        cursorRequest.onsuccess = (event) => {
            const cursor = event.target.result;
            if (cursor) {
                if (generatedID && cursor.value?.generatedID === generatedID) {
                    // Image already stored; update timestamp and return existing id
                    const updatedRecord = {
                        ...cursor.value,
                        created_at: new Date(),
                        width: meta.width ?? cursor.value.width,
                        height: meta.height ?? cursor.value.height,
                        name: meta.name ?? cursor.value.name,
                    };
                    const updateReq = cursor.update(updatedRecord);
                    updateReq.onsuccess = () => finish(cursor.value.id, 'success');
                    updateReq.onerror = () => finish(cursor.value.id, 'success');
                    return;
                }
                cursor.continue();
            } else {
                // Not found after full scan -> insert new image
                const addRequest = objectStore.add({
                    created_at: new Date(),
                    dataBlob,
                    generatedID,
                    dataBlobThumbnail,
                    width: meta.width ?? null,
                    height: meta.height ?? null,
                    name: meta.name ?? null,
                });

                addRequest.onsuccess = (e) => {
                    finish(e.target.result, 'success');
                };

                addRequest.onerror = () => {
                    finish(null, 'error');
                };
            }
        };
    }

    getImageId(getID, callback = () => {}) {
        if (this.dbError) {
            callback(null, 'error');
            return;
        }
        if (!this.db) {
            this.queueJobs.push({
                type: 'getImageId',
                args: [getID, callback],
            });
            return;
        }

        const numericId = Number.parseInt(getID, 10);
        if (Number.isNaN(numericId)) {
            callback(null, 'not_found');
            return;
        }

        const transaction = this.db.transaction(['images'], 'readonly');
        const objectStore = transaction.objectStore('images');
        const request = objectStore.get(numericId);

        request.onerror = () => {
            callback(null, 'error');
        };

        request.onsuccess = (event) => {
            const data = event.target.result ?? null;
            callback(data, data ? 'success' : 'not_found');
        };
    }

    getImages(offset, limit, callback = () => {}) {
        if (this.dbError) {
            callback([], 'error');
            return;
        }
        if (!this.db) {
            this.queueJobs.push({
                type: 'getImages',
                args: [offset, limit, callback],
            });
            return;
        }

        const transaction = this.db.transaction(['images'], 'readonly');
        const objectStore = transaction.objectStore('images');
        const request = objectStore.openCursor(null, 'prev');
        const results = [];

        request.onerror = () => {
            callback([], 'error');
        };

        request.onsuccess = (event) => {
            const cursor = event.target.result;
            if (cursor && results.length < limit) {
                if (offset > 0) {
                    cursor.advance(offset);
                    offset = 0;
                } else {
                    results.push(cursor.value);
                    cursor.continue();
                }
            } else {
                // Sort most recently used/added first
                results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                callback(results, 'success');
            }
        };
    }

    removeAllImages(callback = () => {}) {
        if (this.dbError) {
            callback(null, 'error');
            return;
        }
        if (!this.db) {
            this.queueJobs.push({
                type: 'removeAllImages',
                args: [callback],
            });
            return;
        }

        const transaction = this.db.transaction(['images'], 'readwrite');
        const objectStore = transaction.objectStore('images');
        const request = objectStore.clear();

        request.onerror = () => {
            callback(null, 'error');
        };

        request.onsuccess = () => {
            callback(null, 'success');
        };
    }

    removeImage(id, callback = () => {}) {
        if (this.dbError) {
            callback(null, 'error');
            return;
        }
        if (!this.db) {
            this.queueJobs.push({
                type: 'removeImage',
                args: [id, callback],
            });
            return;
        }

        const transaction = this.db.transaction(['images'], 'readwrite');
        const objectStore = transaction.objectStore('images');
        const request = objectStore.delete(id);

        request.onerror = () => {
            callback(null, 'error');
        };

        request.onsuccess = () => {
            callback(id, 'success');
        };
    }

    getImagesCount(callback = () => {}) {
        if (this.dbError) {
            callback(0, 'error');
            return;
        }
        if (!this.db) {
            this.queueJobs.push({
                type: 'getImagesCount',
                args: [callback],
            });
            return;
        }

        const transaction = this.db.transaction(['images'], 'readonly');
        const objectStore = transaction.objectStore('images');
        const request = objectStore.count();

        request.onerror = () => {
            callback(0, 'error');
        };

        request.onsuccess = (event) => {
            callback(event.target.result, 'success');
        };
    }
}

const sIDB = new StoreIndexedDB();

onmessage = function (event) {
    const { type } = event?.data ?? { type: 'none' };

    switch (type) {
        case 'ping':
            sIDB.getImagesCount((result, status) => {
                postMessage({ type: 'ping', result, status });
            });
            break;

        case 'removeAllImages':
            sIDB.removeAllImages((result, status) => {
                postMessage({ type: 'removedAllImages', result, status });
            });
            break;

        case 'removeImage': {
            const { id } = event?.data ?? { id: null };
            sIDB.removeImage(id, (result, status) => {
                postMessage({ type: 'removedImage', result, status });
            });
            break;
        }

        case 'getImages': {
            const { offset = 0, limit = 50 } = event?.data ?? {};
            sIDB.getImages(offset, limit, (result, status) => {
                postMessage({ type: 'gotImages', result, status });
            });
            break;
        }

        case 'addImage': {
            const { dataBlob = null, generatedID = null, dataBlobThumbnail = null, meta = {} } = event?.data ?? {};
            sIDB.addImage(dataBlob, generatedID, dataBlobThumbnail, meta, (result, status) => {
                postMessage({ type: 'addedImage', result, status });
            });
            break;
        }

        case 'getImage': {
            const { id = null } = event?.data ?? {};
            sIDB.getImageId(id, (result, status) => {
                postMessage({ type: 'getImage', result, status, requestedId: id });
            });
            break;
        }

        default:
            break;
    }
};
