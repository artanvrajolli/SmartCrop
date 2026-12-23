import 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@3.9.0/dist/tf.min.js';
import 'https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd';

let loadedModel = null;
let modelLoadFailed = false;
let modelLoadingPromise = null;
let pendingRequest = null;
let isDetecting = false;

function loadModel() {
    if (loadedModel) return Promise.resolve(loadedModel);
    if (modelLoadingPromise) return modelLoadingPromise;

    modelLoadFailed = false;
    postMessage({ type: 'modelStatus', status: 'loading' });

    modelLoadingPromise = cocoSsd
        .load({ base: 'mobilenet_v2' })
        .then((model) => {
            loadedModel = model;
            modelLoadingPromise = null;
            postMessage({ type: 'modelStatus', status: 'ready' });
            processPending();
            return model;
        })
        .catch((err) => {
            modelLoadingPromise = null;
            modelLoadFailed = true;
            const message = err?.message || 'Failed to load object detection model.';
            postMessage({ type: 'modelStatus', status: 'error', error: message });

            if (pendingRequest) {
                const { imageId } = pendingRequest;
                pendingRequest = null;
                postMessage({
                    type: 'detectObjects',
                    status: 'error',
                    imageId,
                    error: message,
                });
            }
            return null;
        });

    return modelLoadingPromise;
}

// Start warming up the model immediately
loadModel();

async function processPending() {
    if (isDetecting || !pendingRequest) return;

    if (!loadedModel) {
        if (modelLoadFailed) {
            loadModel();
        }
        return;
    }

    const request = pendingRequest;
    pendingRequest = null;
    isDetecting = true;

    postMessage({
        type: 'detectObjects',
        status: 'detecting',
        imageId: request.imageId,
    });

    try {
        const minScore = request.minScore ?? 0.35;
        const rawPredictions = await loadedModel.detect(request.image, 80, minScore);
        const predictions = rawPredictions
            .slice()
            .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

        postMessage({
            type: 'detectObjects',
            status: 'success',
            predictions,
            imageId: request.imageId,
        });
    } catch (err) {
        postMessage({
            type: 'detectObjects',
            status: 'error',
            imageId: request.imageId,
            error: err?.message || 'Object detection failed.',
        });
    } finally {
        isDetecting = false;
        if (pendingRequest) {
            processPending();
        }
    }
}

onmessage = function (e) {
    const { type } = e?.data ?? { type: 'none' };

    switch (type) {
        case 'ping':
            postMessage({
                type: 'ping',
                modelReady: Boolean(loadedModel),
            });
            break;

        case 'detectObjects':
            // Always keep only the latest image detection request
            pendingRequest = {
                image: e.data.image,
                imageId: e.data.imageId,
                minScore: e.data.minScore,
            };

            if (!loadedModel) {
                postMessage({
                    type: 'detectObjects',
                    status: 'loading_model',
                    imageId: e.data.imageId,
                });
                if (modelLoadFailed) {
                    loadModel();
                }
                return;
            }

            processPending();
            break;

        default:
            break;
    }
};
