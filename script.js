import Cropper from 'cropperjs';
import 'cropperjs/dist/cropper.css';
import Alpine from 'alpinejs';

window.Alpine = Alpine;

function formatRelativeTime(dateInput) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(date.getTime())) return '';

    const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
    const absSeconds = Math.abs(diffSeconds);

    if (absSeconds < 45) return 'just now';

    const units = [
        { unit: 'year', seconds: 31536000 },
        { unit: 'month', seconds: 2592000 },
        { unit: 'week', seconds: 604800 },
        { unit: 'day', seconds: 86400 },
        { unit: 'hour', seconds: 3600 },
        { unit: 'minute', seconds: 60 },
    ];

    const rtf = typeof Intl !== 'undefined' && Intl.RelativeTimeFormat
        ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
        : null;

    for (const { unit, seconds } of units) {
        if (absSeconds >= seconds) {
            const value = Math.round(diffSeconds / seconds);
            if (rtf) return rtf.format(value, unit);
            const absVal = Math.abs(value);
            return `${absVal} ${unit}${absVal === 1 ? '' : 's'} ago`;
        }
    }

    return 'just now';
}

function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const value = bytes / Math.pow(1024, exponent);
    return `${value >= 100 || exponent === 0 ? Math.round(value) : value.toFixed(1)} ${units[exponent]}`;
}

async function generateHashBlob(blob) {
    const buffer = await blob.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function isValidHttpUrl(str) {
    try {
        const parsed = new URL(str.trim());
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

Alpine.data('cropperData', () => ({
    // Icons
    removeIcon: `<svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 24 24" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M12 4c-4.419 0-8 3.582-8 8s3.581 8 8 8 8-3.582 8-8-3.581-8-8-8zm3.707 10.293c.391.391.391 1.023 0 1.414-.195.195-.451.293-.707.293s-.512-.098-.707-.293l-2.293-2.293-2.293 2.293c-.195.195-.451.293-.707.293s-.512-.098-.707-.293c-.391-.391-.391-1.023 0-1.414l2.293-2.293-2.293-2.293c-.391-.391-.391-1.023 0-1.414s1.023-.391 1.414 0l2.293 2.293 2.293-2.293c.391-.391 1.023-.391 1.414 0s.391 1.023 0 1.414l-2.293 2.293 2.293 2.293z"></path></svg>`,
    closeIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
    backIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>`,
    spinnerIcon: `<svg stroke="currentColor" fill="none" stroke-width="2.5" viewBox="0 0 24 24" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor"></circle><path class="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"></path></svg>`,
    boundingBoxIcon: `<svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 16 16" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M5 2V0H0v5h2v6H0v5h5v-2h6v2h5v-5h-2V5h2V0h-5v2H5zm6 1v2h2v6h-2v2H5v-2H3V5h2V3h6zm1-2h3v3h-3V1zm3 11v3h-3v-3h3zM4 15H1v-3h3v3zM1 4V1h3v3H1z"></path></svg>`,
    computerIcon: `<svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 24 24" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M4 16H20V5H4V16ZM13 18V20H17V22H7V20H11V18H2.9918C2.44405 18 2 17.5511 2 16.9925V4.00748C2 3.45107 2.45531 3 2.9918 3H21.0082C21.556 3 22 3.44892 22 4.00748V16.9925C22 17.5489 21.5447 18 21.0082 18H13Z"></path></svg>`,
    linkIcon: `<svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 16 16" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M4.715 6.542 3.343 7.914a3 3 0 1 0 4.243 4.243l1.828-1.829A3 3 0 0 0 8.586 5.5L8 6.086a1.002 1.002 0 0 0-.154.199 2 2 0 0 1 .861 3.337L6.88 11.45a2 2 0 1 1-2.83-2.83l.793-.792a4.018 4.018 0 0 1-.128-1.287z"></path><path d="M6.586 4.672A3 3 0 0 0 7.414 9.5l.775-.776a2 2 0 0 1-.896-3.346L9.12 3.55a2 2 0 1 1 2.83 2.83l-.793.792c.112.42.155.855.128 1.287l1.372-1.372a3 3 0 1 0-4.243-4.243L6.586 4.672z"></path></svg>`,
    trashIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>`,
    uploadIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>`,
    downloadIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`,
    questionIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`,
    cropIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M6.13 1L6 16a2 2 0 0 0 2 2h15"></path><path d="M1 6.13L16 6a2 2 0 0 1 2 2v15"></path></svg>`,
    moonIcon: `<svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 16 16" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M6 .278a.768.768 0 0 1 .08.858 7.208 7.208 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277.527 0 1.04-.055 1.533-.16a.787.787 0 0 1 .81.316.733.733 0 0 1-.031.893A8.349 8.349 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.752.752 0 0 1 6 .278z"></path></svg>`,
    sunIcon: `<svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 16 16" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0zm0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13zm8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5zM3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8zm10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0zm-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0zm9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707zM4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708z"></path></svg>`,
    externalLinkIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>`,
    codeIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>`,
    rotateLeftIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path><path d="M3 3v5h5"></path></svg>`,
    rotateRightIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"></path><path d="M21 3v5h-5"></path></svg>`,
    flipHIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M8 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h3"></path><path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"></path><path d="M12 20v2"></path><path d="M12 14v2"></path><path d="M12 8v2"></path><path d="M12 2v2"></path></svg>`,
    flipVIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M21 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v3"></path><path d="M21 16v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3"></path><path d="M4 12H2"></path><path d="M10 12H8"></path><path d="M16 12h-2"></path><path d="M22 12h-2"></path></svg>`,
    zoomInIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>`,
    zoomOutIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>`,
    resetIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><polyline points="1 4 1 10 7 10"></polyline><polyline points="23 20 23 14 17 14"></polyline><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"></path></svg>`,
    copyIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`,
    checkIcon: `<svg stroke="currentColor" fill="none" stroke-width="2.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
    sparkleIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M12 3l1.912 5.813a2 2 0 0 0 1.275 1.275L21 12l-5.813 1.912a2 2 0 0 0-1.275 1.275L12 21l-1.912-5.813a2 2 0 0 0-1.275-1.275L3 12l5.813-1.912a2 2 0 0 0 1.275-1.275L12 3z"></path></svg>`,
    clipboardIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg>`,
    keyboardIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect><path d="M6 8h.001"></path><path d="M10 8h.001"></path><path d="M14 8h.001"></path><path d="M18 8h.001"></path><path d="M8 12h.001"></path><path d="M12 12h.001"></path><path d="M16 12h.001"></path><path d="M7 16h10"></path></svg>`,
    chevronDownIcon: `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><polyline points="6 9 12 15 18 9"></polyline></svg>`,

    // Core state
    cropper: null,
    _hasImage: false,
    _activeObjectUrl: null,
    _croppedPreviewUrl: null,
    _croppedCanvas: null,
    _cropRafId: null,
    _reencodeTimer: null,
    _resizeTimer: null,
    _dragCounter: 0,
    isDragging: false,
    urlInput: '',
    currentImageName: '',

    _inputImage: {
        status: 'idle', // idle | loading | error
        error: null,
        id: null,
    },

    // Live cropper transform & dimensions state
    cropMetrics: {
        width: 0,
        height: 0,
        naturalWidth: 0,
        naturalHeight: 0,
    },
    scaleX: 1,
    scaleY: 1,
    activeAspectRatio: 'Free',
    aspectRatios: [
        { label: 'Free', value: Number.NaN },
        { label: '1:1', value: 1 },
        { label: '16:9', value: 16 / 9 },
        { label: '4:3', value: 4 / 3 },
        { label: '3:2', value: 3 / 2 },
        { label: '4:5', value: 4 / 5 },
        { label: '9:16', value: 9 / 16 },
    ],

    // AI detection state
    detectObjects: {
        status: 'idle', // idle | loading_model | detecting | success | error
        objectsList: [],
        selectedIndex: null,
        panelOpen: false,
        paddingPercent: 5,
        error: null,
    },

    // Workers
    workerModel: new Worker(new URL('./workerModel.js', import.meta.url), { type: 'module' }),
    workerIndexedDB: new Worker(new URL('./workerIndexedDB.js', import.meta.url), { type: 'module' }),

    // Export / Upload state
    uploadInfo: {
        status: 'idle', // idle | loading | error
        imgur: null,
        errorMessage: null,
        copiedUrl: false,
    },

    recentImages: {
        status: 'loading',
        imagesList: [],
    },

    croppedData: {
        status: 'idle',
        modal: 'hidden', // hidden | show
        size: { width: 0, height: 0 },
        croppedBlob: null,
        fileSizeText: '',
        format: 'image/png',
        quality: 92,
        copiedImage: false,
    },

    exportFormats: [
        { label: 'PNG', mime: 'image/png', ext: 'png' },
        { label: 'JPEG', mime: 'image/jpeg', ext: 'jpg' },
        { label: 'WebP', mime: 'image/webp', ext: 'webp' },
    ],

    theme: 'light',
    showShortcuts: false,
    toasts: [],
    _toastIdCounter: 0,

    technologies: {
        show: false,
        header: { title: 'Technologies Used' },
        list: [
            {
                name: 'TensorFlow.js',
                image: 'tensorflow.svg',
                url: 'https://www.tensorflow.org/js',
                usedFor: 'Runs COCO-SSD MobileNet v2 object detection right inside your browser.',
            },
            {
                name: 'CropperJS',
                image: 'cropperjs.svg',
                url: 'https://fengyuanchen.github.io/cropperjs/',
                usedFor: 'Interactive cropping, rotation, flipping, zooming, and aspect-ratio controls.',
            },
            {
                name: 'Vite',
                image: 'vitejs.svg',
                url: 'https://vitejs.dev/',
                usedFor: 'Fast development server and optimized production bundling.',
            },
            {
                name: 'Alpine.js',
                image: 'alpinejs.svg',
                url: 'https://alpinejs.dev/',
                usedFor: 'Reactive UI state, modals, keyboard shortcuts, and smooth transitions.',
            },
            {
                name: 'Tailwind CSS',
                image: 'tailwindcss.svg',
                url: 'https://tailwindcss.com/',
                usedFor: 'Utility-first styling, responsive layout, and dark/light theming.',
            },
            {
                name: 'Web Workers',
                image: 'webworker.svg',
                url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API',
                usedFor: 'Offloads AI inference and IndexedDB operations to background threads.',
            },
            {
                name: 'IndexedDB',
                image: 'indexeddb.svg',
                url: 'https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API',
                usedFor: 'Stores recent images and thumbnails locally in your browser with full privacy.',
            },
        ],
    },

    init() {
        this.defaultUploadInfo = { ...this.uploadInfo };

        // Theme initialization (respects saved preference or OS preference)
        this.$watch('theme', (newThemeValue) => {
            document.documentElement.classList.toggle('dark', newThemeValue === 'dark');
            try {
                window.localStorage.setItem('theme', newThemeValue);
            } catch {
                // Ignore storage errors in restricted contexts
            }
        });
        const savedTheme = (() => {
            try {
                return window.localStorage.getItem('theme');
            } catch {
                return null;
            }
        })();
        const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)')?.matches;
        this.theme = savedTheme ?? (prefersDark ? 'dark' : 'light');

        // Workers
        this.workerIndexedDB.onmessage = this.handleWorkerIndexedDB.bind(this);
        this.workerModel.onmessage = this.handleWorkerModel.bind(this);
        this.workerIndexedDB.postMessage({ type: 'getImages', offset: 0, limit: 50 });

        // Load image from URL hash if present
        const initialId = window.location.hash.match(/#id=(\d+)/)?.[1];
        if (initialId) {
            this.loadImageFromId(initialId);
        }

        // Browser history navigation
        window.addEventListener('popstate', () => {
            const id = window.location.hash.match(/#id=(\d+)/)?.[1];
            if (id) {
                this.destroyCropper();
                this.loadImageFromId(id);
            } else if (this._hasImage) {
                this.removeImage(false);
            }
        });

        // Window resize handler
        window.addEventListener('resize', () => {
            if (!this.cropper || !this._hasImage) return;
            clearTimeout(this._resizeTimer);
            this._resizeTimer = setTimeout(() => {
                if (this.cropper) {
                    const currentData = this.cropper.getData();
                    this.cropper.reset();
                    if (currentData && currentData.width > 0 && currentData.height > 0) {
                        this.cropper.setData(currentData);
                    }
                }
            }, 300);
        });

        // Global paste (images or URLs)
        document.addEventListener('paste', (e) => {
            const activeTag = document.activeElement?.tagName;
            const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

            const file = e.clipboardData?.files?.[0];
            if (file && file.type.startsWith('image/')) {
                e.preventDefault();
                this.loadLocalFile(file);
                return;
            }

            if (!isTyping) {
                const text = e.clipboardData?.getData('text/plain')?.trim();
                if (text && isValidHttpUrl(text)) {
                    e.preventDefault();
                    this.urlInput = text;
                    this.loadImageFromUrl(text);
                }
            }
        });

        // Full-page drag & drop with counter to prevent flicker
        document.addEventListener('dragenter', (e) => {
            e.preventDefault();
            this._dragCounter += 1;
            this.isDragging = true;
        });

        document.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (e.dataTransfer) {
                e.dataTransfer.dropEffect = 'copy';
            }
        });

        document.addEventListener('dragleave', (e) => {
            e.preventDefault();
            this._dragCounter = Math.max(0, this._dragCounter - 1);
            if (this._dragCounter === 0) {
                this.isDragging = false;
            }
        });

        document.addEventListener('drop', (e) => {
            e.preventDefault();
            this._dragCounter = 0;
            this.isDragging = false;
            const file = e.dataTransfer?.files?.[0];
            if (!file) return;
            this.loadLocalFile(file);
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            const activeTag = document.activeElement?.tagName;
            const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
            if (isTyping) return;

            if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                this.showShortcuts = !this.showShortcuts;
                return;
            }

            if (e.key === 'Escape') {
                if (this.showShortcuts) {
                    this.showShortcuts = false;
                    return;
                }
                if (this.technologies.show) {
                    this.technologies.show = false;
                    return;
                }
                if (this.croppedData.modal === 'show') {
                    this.handleCloseCropModal();
                    return;
                }
                if (this._hasImage) {
                    this.removeImage(true);
                    return;
                }
            }

            // Shortcuts while crop modal is open
            if (this.croppedData.modal === 'show') {
                if ((e.key === 'd' || e.key === 'D') && !e.ctrlKey && !e.metaKey) {
                    e.preventDefault();
                    this.downloadCroppedImage();
                } else if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey) {
                    e.preventDefault();
                    this.copyCroppedImage();
                }
                return;
            }

            // Shortcuts inside active editor
            if (!this._hasImage || !this.cropper) return;

            if (e.key === 'Enter') {
                e.preventDefault();
                this.handleCropButton();
            } else if (e.key === 'r' || e.key === 'R') {
                e.preventDefault();
                this.resetCrop();
            } else if (e.key === '[') {
                e.preventDefault();
                this.rotate(-90);
            } else if (e.key === ']') {
                e.preventDefault();
                this.rotate(90);
            } else if (e.key === 'h' || e.key === 'H') {
                e.preventDefault();
                this.flipX();
            } else if (e.key === 'v' || e.key === 'V') {
                e.preventDefault();
                this.flipY();
            } else if (e.key === '+' || e.key === '=') {
                e.preventDefault();
                this.zoom(0.15);
            } else if (e.key === '-') {
                e.preventDefault();
                this.zoom(-0.15);
            } else if (/^[1-9]$/.test(e.key) && this.detectObjects.status === 'success') {
                const idx = Number.parseInt(e.key, 10) - 1;
                if (idx < this.detectObjects.objectsList.length) {
                    e.preventDefault();
                    this.setSelectedBox(idx);
                }
            }
        });
    },

    // Toast notification helper
    showToast(message, type = 'info', duration = 2800) {
        const id = ++this._toastIdCounter;
        this.toasts.push({ id, message, type, visible: true });
        setTimeout(() => {
            this.dismissToast(id);
        }, duration);
    },

    dismissToast(id) {
        const idx = this.toasts.findIndex((t) => t.id === id);
        if (idx !== -1) {
            this.toasts.splice(idx, 1);
        }
    },

    toggleTheme() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
    },

    loadLocalFile(file) {
        if (!file.type || !file.type.startsWith('image/')) {
            this.showToast('Please select a valid image file.', 'error');
            return;
        }
        // Clear hash when opening a fresh file so it gets saved to IndexedDB
        if (window.location.hash) {
            const url = new URL(window.location.href);
            url.hash = '';
            window.history.pushState({}, '', url);
        }
        this.currentImageName = file.name || 'image';
        const objectUrl = URL.createObjectURL(file);
        this.setImage(objectUrl, false, true);
    },

    loadImageFromId(id) {
        this._inputImage.status = 'loading';
        this._inputImage.error = null;
        this.workerIndexedDB.postMessage({
            type: 'getImage',
            id,
        });
    },

    onFileChange(event) {
        const files = event.target.files || event.dataTransfer?.files;
        if (!files || !files.length) return;
        this.loadLocalFile(files[0]);
        event.target.value = '';
    },

    loadImageFromUrl(rawUrl) {
        const trimmed = (rawUrl ?? this.urlInput ?? '').trim();
        if (!trimmed) {
            this.showToast('Please enter an image URL first.', 'error');
            return;
        }
        if (!isValidHttpUrl(trimmed)) {
            this._inputImage.status = 'error';
            this._inputImage.error = 'Please enter a valid http:// or https:// image URL.';
            return;
        }
        if (window.location.hash) {
            const url = new URL(window.location.href);
            url.hash = '';
            window.history.pushState({}, '', url);
        }
        this.currentImageName = trimmed.split('/').pop()?.split('?')[0] || 'remote-image';
        this.setImage(trimmed, true, false);
    },

    async fetchImageFromPasteButton() {
        try {
            if (navigator.clipboard?.read) {
                try {
                    const items = await navigator.clipboard.read();
                    for (const item of items) {
                        const imageType = item.types.find((t) => t.startsWith('image/'));
                        if (imageType) {
                            const blob = await item.getType(imageType);
                            this.loadLocalFile(new File([blob], 'pasted-image.png', { type: imageType }));
                            this.showToast('Image pasted from clipboard!', 'success');
                            return;
                        }
                    }
                } catch {
                    // Fall back to readText if clipboard.read permission isn't granted
                }
            }

            const text = (await navigator.clipboard.readText())?.trim();
            if (!text) {
                this.showToast('Clipboard is empty.', 'info');
                return;
            }
            this.urlInput = text;
            this.loadImageFromUrl(text);
        } catch {
            this.showToast('Clipboard access blocked. Try pressing Ctrl+V directly.', 'error');
        }
    },

    setImage(url, useProxy = false, isObjectUrl = false) {
        const finalUrl = useProxy
            ? `https://corsnova.vercel.app/${encodeURIComponent(url)}`
            : url;

        // Clean up any previous cropper & object URL
        this.destroyCropper();
        if (this._activeObjectUrl && this._activeObjectUrl !== finalUrl) {
            URL.revokeObjectURL(this._activeObjectUrl);
            this._activeObjectUrl = null;
        }
        if (isObjectUrl) {
            this._activeObjectUrl = finalUrl;
        }

        const requestId = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
        this._inputImage.status = 'loading';
        this._inputImage.error = null;
        this._inputImage.id = requestId;

        this.detectObjects.status = 'detecting';
        this.detectObjects.objectsList = [];
        this.detectObjects.selectedIndex = null;
        this.detectObjects.error = null;

        const img = this.$refs.imageRef;
        img.onload = () => {
            if (this._inputImage.id !== requestId) return;
            this.handleImageLoaded();
        };
        img.onerror = () => {
            if (this._inputImage.id !== requestId) return;
            this.handleImageError();
        };
        img.src = finalUrl;
    },

    handleImageLoaded() {
        const img = this.$refs.imageRef;
        if (!img || img.naturalWidth === 0) {
            this.handleImageError();
            return;
        }

        this.cropMetrics.naturalWidth = img.naturalWidth;
        this.cropMetrics.naturalHeight = img.naturalHeight;
        this._inputImage.status = 'idle';
        this._inputImage.error = null;
        this._hasImage = true;

        // Wait until the editor DOM container is visible and laid out
        this.$nextTick(() => {
            requestAnimationFrame(() => {
                this.initCropper();
            });
        });
    },

    handleImageError() {
        this._inputImage.status = 'error';
        this._inputImage.error = 'Could not load that image. Check the file or URL and try again.';
        this.showToast('Failed to load image.', 'error');
    },

    destroyCropper() {
        if (this._cropRafId) {
            cancelAnimationFrame(this._cropRafId);
            this._cropRafId = null;
        }
        if (this.cropper) {
            this.cropper.destroy();
            this.cropper = null;
        }
        this.scaleX = 1;
        this.scaleY = 1;
        this.activeAspectRatio = 'Free';
    },

    removeImage(pushHistory = false) {
        if (pushHistory && window.location.hash) {
            const url = new URL(window.location.href);
            url.hash = '';
            window.history.pushState({}, '', url);
        }

        this.destroyCropper();
        this.handleCloseCropModal();

        if (this.$refs.imageRef) {
            this.$refs.imageRef.onload = null;
            this.$refs.imageRef.onerror = null;
            this.$refs.imageRef.removeAttribute('src');
        }

        if (this._activeObjectUrl) {
            URL.revokeObjectURL(this._activeObjectUrl);
            this._activeObjectUrl = null;
        }

        this._hasImage = false;
        this.urlInput = '';
        this.currentImageName = '';
        this._inputImage.status = 'idle';
        this._inputImage.error = null;
        this._inputImage.id = null;

        this.detectObjects.status = 'idle';
        this.detectObjects.objectsList = [];
        this.detectObjects.selectedIndex = null;
        this.detectObjects.panelOpen = false;
        this.detectObjects.error = null;

        this.uploadInfo = { ...this.defaultUploadInfo };
        this.workerIndexedDB.postMessage({ type: 'getImages', offset: 0, limit: 50 });
    },

    initCropper() {
        const img = this.$refs.imageRef;
        const container = document.getElementById('container-image-cropper');
        if (!img || !container || !this._hasImage) return;

        this.destroyCropper();

        const rect = container.getBoundingClientRect();
        this.cropper = new Cropper(img, {
            viewMode: 1,
            dragMode: 'crop',
            zoomable: true,
            zoomOnWheel: true,
            wheelZoomRatio: 0.1,
            autoCropArea: 0.92,
            guides: true,
            center: true,
            highlight: true,
            background: true,
            responsive: true,
            minContainerWidth: Math.max(rect.width, 300),
            minContainerHeight: Math.max(rect.height, 260),
            crop: (event) => {
                if (this._cropRafId) return;
                this._cropRafId = requestAnimationFrame(() => {
                    this._cropRafId = null;
                    this.cropMetrics.width = Math.max(0, Math.round(event.detail.width));
                    this.cropMetrics.height = Math.max(0, Math.round(event.detail.height));
                });
            },
            ready: () => {
                this.runObjectDetectionAndCache();
            },
        });
    },

    runObjectDetectionAndCache(skipCache = false) {
        try {
            const imageData = this.getImageData(skipCache);
            this.detectObjects.status = 'detecting';
            this.detectObjects.error = null;
            this.workerModel.postMessage({
                type: 'detectObjects',
                image: imageData,
                imageId: this._inputImage.id,
            });
        } catch {
            this.detectObjects.status = 'error';
            this.detectObjects.error = 'Cross-origin image prevented AI inspection.';
        }
    },

    retryDetection() {
        if (!this._hasImage) return;
        this.runObjectDetectionAndCache(true);
    },

    // Transform & aspect controls
    setAspectRatio(preset) {
        if (!this.cropper) return;
        this.activeAspectRatio = preset.label;
        this.cropper.setAspectRatio(preset.value);
    },

    rotate(degrees) {
        if (!this.cropper) return;
        this.cropper.rotate(degrees);
    },

    flipX() {
        if (!this.cropper) return;
        this.scaleX = this.scaleX === 1 ? -1 : 1;
        this.cropper.scaleX(this.scaleX);
    },

    flipY() {
        if (!this.cropper) return;
        this.scaleY = this.scaleY === 1 ? -1 : 1;
        this.cropper.scaleY(this.scaleY);
    },

    zoom(delta) {
        if (!this.cropper) return;
        this.cropper.zoom(delta);
    },

    resetCrop() {
        if (!this.cropper) return;
        this.scaleX = 1;
        this.scaleY = 1;
        this.activeAspectRatio = 'Free';
        this.detectObjects.selectedIndex = null;
        this.cropper.setAspectRatio(Number.NaN);
        this.cropper.reset();
        this.showToast('Crop area reset', 'info', 1600);
    },

    setSelectedBox(index) {
        const target = this.detectObjects.objectsList[index];
        if (!target || !this.cropper) return;

        // Reset aspect ratio to Free so AI bounding box fits cleanly
        this.activeAspectRatio = 'Free';
        this.cropper.setAspectRatio(Number.NaN);

        const [rawX, rawY, rawW, rawH] = target.bbox;
        const padFactor = (this.detectObjects.paddingPercent || 0) / 100;
        const padX = rawW * padFactor;
        const padY = rawH * padFactor;

        const maxW = this.cropMetrics.naturalWidth || rawX + rawW;
        const maxH = this.cropMetrics.naturalHeight || rawY + rawH;

        const x = Math.max(0, rawX - padX);
        const y = Math.max(0, rawY - padY);
        const width = Math.min(maxW - x, rawW + padX * 2);
        const height = Math.min(maxH - y, rawH + padY * 2);

        this.detectObjects.selectedIndex = index;
        this.cropper.setData({ x, y, width, height, rotate: 0, scaleX: 1, scaleY: 1 });
        this.scaleX = 1;
        this.scaleY = 1;
    },

    updatePadding(percent) {
        this.detectObjects.paddingPercent = percent;
        if (this.detectObjects.selectedIndex !== null) {
            this.setSelectedBox(this.detectObjects.selectedIndex);
        }
    },

    // Cropping & live format/quality encoding
    handleCropButton() {
        if (!this.cropper || this.croppedData.status === 'loading') return;
        this.croppedData.status = 'loading';
        this.croppedData.copiedImage = false;
        this.uploadInfo = { ...this.defaultUploadInfo };

        requestAnimationFrame(() => {
            try {
                const canvas = this.cropper.getCroppedCanvas({
                    imageSmoothingEnabled: true,
                    imageSmoothingQuality: 'high',
                });
                if (!canvas) {
                    this.croppedData.status = 'idle';
                    this.showToast('Unable to generate cropped image.', 'error');
                    return;
                }
                this._croppedCanvas = canvas;
                this.croppedData.size = {
                    width: canvas.width,
                    height: canvas.height,
                };
                this.encodeCroppedCanvas(true);
            } catch {
                this.croppedData.status = 'idle';
                this.showToast('Failed to crop image.', 'error');
            }
        });
    },

    encodeCroppedCanvas(openModal = false) {
        if (!this._croppedCanvas) return;

        const mime = this.croppedData.format;
        const quality = mime === 'image/png' ? undefined : Math.max(0.1, Math.min(1, this.croppedData.quality / 100));

        // For JPEG, composite onto white background so transparency doesn't turn black
        let sourceCanvas = this._croppedCanvas;
        if (mime === 'image/jpeg') {
            const opaqueCanvas = document.createElement('canvas');
            opaqueCanvas.width = this._croppedCanvas.width;
            opaqueCanvas.height = this._croppedCanvas.height;
            const ctx = opaqueCanvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, opaqueCanvas.width, opaqueCanvas.height);
            ctx.drawImage(this._croppedCanvas, 0, 0);
            sourceCanvas = opaqueCanvas;
        }

        sourceCanvas.toBlob(
            (blob) => {
                this.croppedData.status = 'idle';
                if (!blob) {
                    this.showToast('Could not encode cropped image.', 'error');
                    return;
                }

                if (this._croppedPreviewUrl) {
                    URL.revokeObjectURL(this._croppedPreviewUrl);
                }
                const nextUrl = URL.createObjectURL(blob);
                this._croppedPreviewUrl = nextUrl;

                this.croppedData.croppedBlob = blob;
                this.croppedData.fileSizeText = formatBytes(blob.size);
                this.$refs.croppedImage.src = nextUrl;

                if (openModal) {
                    this.croppedData.modal = 'show';
                }
            },
            mime,
            quality
        );
    },

    setExportFormat(mime) {
        if (this.croppedData.format === mime) return;
        this.croppedData.format = mime;
        this.encodeCroppedCanvas(false);
    },

    onQualityInput() {
        clearTimeout(this._reencodeTimer);
        this._reencodeTimer = setTimeout(() => {
            this.encodeCroppedCanvas(false);
        }, 80);
    },

    handleCloseCropModal() {
        this.croppedData.modal = 'hidden';
        this.croppedData.copiedImage = false;
        this._croppedCanvas = null;
        if (this._croppedPreviewUrl) {
            URL.revokeObjectURL(this._croppedPreviewUrl);
            this._croppedPreviewUrl = null;
        }
        this.uploadInfo = { ...this.defaultUploadInfo };
    },

    async copyCroppedImage() {
        if (!this._croppedCanvas) return;

        if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
            this.showToast('Direct image copy is not supported in this browser.', 'error');
            return;
        }

        try {
            const pngBlob = await new Promise((resolve) =>
                this._croppedCanvas.toBlob(resolve, 'image/png')
            );
            if (!pngBlob) throw new Error('Encoding failed');

            await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
            this.croppedData.copiedImage = true;
            this.showToast('Cropped image copied to clipboard!', 'success');
            setTimeout(() => {
                this.croppedData.copiedImage = false;
            }, 2200);
        } catch {
            this.showToast('Could not copy image to clipboard.', 'error');
        }
    },

    downloadCroppedImage() {
        if (!this.croppedData.croppedBlob) return;
        const formatObj = this.exportFormats.find((f) => f.mime === this.croppedData.format) || this.exportFormats[0];
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;

        const url = URL.createObjectURL(this.croppedData.croppedBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `smartcrop-${stamp}.${formatObj.ext}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.showToast(`Downloaded ${formatObj.label} (${this.croppedData.fileSizeText})`, 'success');
    },

    uploadImageImgur() {
        if (!this.croppedData.croppedBlob || this.uploadInfo.status === 'loading') return;

        this.uploadInfo.status = 'loading';
        this.uploadInfo.imgur = null;
        this.uploadInfo.errorMessage = null;

        const formData = new FormData();
        const uploadBlob =
            this.croppedData.croppedBlob.size > 1024 * 1024 * 5
                ? new Blob([this.croppedData.croppedBlob], { type: 'image/gif' })
                : this.croppedData.croppedBlob;

        formData.append('image', uploadBlob);

        fetch('https://api.imgur.com/3/image', {
            method: 'POST',
            headers: {
                Authorization: 'Client-ID 33f9077a32a9ea9',
            },
            body: formData,
        })
            .then(async (response) => {
                const data = await response.json().catch(() => null);
                if (!response.ok || !data?.success || !data?.data?.link) {
                    throw new Error(data?.data?.error || `Imgur upload failed (${response.status})`);
                }
                this.uploadInfo.imgur = data.data.link;
                this.uploadInfo.status = 'idle';
                this.showToast('Uploaded to Imgur!', 'success');
            })
            .catch((error) => {
                this.uploadInfo.status = 'error';
                this.uploadInfo.imgur = null;
                this.uploadInfo.errorMessage = error?.message || 'Imgur upload failed.';
                this.showToast(this.uploadInfo.errorMessage, 'error');
            });
    },

    async copyImgurUrl() {
        if (!this.uploadInfo.imgur) return;
        try {
            await navigator.clipboard.writeText(this.uploadInfo.imgur);
            this.uploadInfo.copiedUrl = true;
            this.showToast('Imgur link copied!', 'success');
            setTimeout(() => {
                this.uploadInfo.copiedUrl = false;
            }, 2200);
        } catch {
            this.showToast('Could not copy link.', 'error');
        }
    },

    // Canvas capture & IndexedDB storage
    getImageData(skipCache = false) {
        const img = this.$refs.imageRef;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        const existingId = window.location.hash.match(/#id=(\d+)/)?.[1];
        if (!skipCache && !existingId) {
            const meta = {
                width: img.naturalWidth,
                height: img.naturalHeight,
                name: this.currentImageName || null,
            };

            canvas.toBlob(
                async (blob) => {
                    if (!blob) return;
                    try {
                        const thumbCanvas = document.createElement('canvas');
                        const thumbCtx = thumbCanvas.getContext('2d');
                        const thumbMax = 140;
                        const scale = Math.min(thumbMax / canvas.width, thumbMax / canvas.height, 1);
                        thumbCanvas.width = Math.max(1, Math.round(canvas.width * scale));
                        thumbCanvas.height = Math.max(1, Math.round(canvas.height * scale));
                        thumbCtx.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);

                        const thumbnailBlob = await new Promise((resolve) =>
                            thumbCanvas.toBlob(resolve, 'image/jpeg', 0.82)
                        );
                        const generatedID = await generateHashBlob(blob);

                        this.workerIndexedDB.postMessage({
                            type: 'addImage',
                            dataBlob: blob,
                            dataBlobThumbnail: thumbnailBlob,
                            generatedID,
                            meta,
                        });
                    } catch {
                        // Non-fatal caching failure
                    }
                },
                'image/jpeg',
                0.92
            );
        }

        return imageData;
    },

    handleRemoveImage(id) {
        this.workerIndexedDB.postMessage({
            type: 'removeImage',
            id,
        });
    },

    handleRemoveAllImages() {
        this.workerIndexedDB.postMessage({
            type: 'removeAllImages',
        });
    },

    revokeRecentThumbUrls() {
        for (const item of this.recentImages.imagesList) {
            if (item._thumbUrl) {
                URL.revokeObjectURL(item._thumbUrl);
            }
        }
    },

    // Worker message handlers
    handleWorkerModel(e) {
        const { type } = e.data ?? {};
        switch (type) {
            case 'modelStatus':
                if (e.data.status === 'loading' && this._hasImage && this.detectObjects.status === 'detecting') {
                    this.detectObjects.status = 'loading_model';
                }
                break;

            case 'detectObjects': {
                if (this._inputImage.id !== e.data.imageId) {
                    break;
                }
                const { status, predictions, error } = e.data;
                this.detectObjects.status = status;
                if (status === 'success') {
                    this.detectObjects.objectsList = predictions ?? [];
                    this.detectObjects.panelOpen = (predictions?.length ?? 0) > 0;
                } else if (status === 'error') {
                    this.detectObjects.error = error || 'Object detection failed.';
                }
                break;
            }

            default:
                break;
        }
    },

    handleWorkerIndexedDB(e) {
        const { type, result, status } = e.data ?? {};
        switch (type) {
            case 'removedAllImages':
                this.revokeRecentThumbUrls();
                this.recentImages.imagesList = [];
                this.showToast('Cleared all recent images', 'info');
                break;

            case 'addedImage':
                if (status === 'success' && result != null) {
                    const url = new URL(window.location.href);
                    url.hash = `#id=${result}`;
                    window.history.replaceState({}, '', url);
                }
                break;

            case 'removedImage':
                this.workerIndexedDB.postMessage({ type: 'getImages', offset: 0, limit: 50 });
                this.showToast('Image removed from history', 'info', 1800);
                break;

            case 'getImage':
                if (status === 'success' && result?.dataBlob) {
                    const url = new URL(window.location.href);
                    url.hash = `#id=${result.id}`;
                    window.history.pushState({}, '', url);
                    this.currentImageName = result.name || `image-${result.id}`;
                    const objectUrl = URL.createObjectURL(result.dataBlob);
                    this.setImage(objectUrl, false, true);
                } else {
                    // Invalid or deleted hash ID -> clean up hash gracefully
                    this._inputImage.status = 'idle';
                    if (window.location.hash) {
                        const url = new URL(window.location.href);
                        url.hash = '';
                        window.history.replaceState({}, '', url);
                    }
                    this.showToast('Saved image not found in local storage.', 'error');
                }
                break;

            case 'gotImages': {
                this.revokeRecentThumbUrls();
                this.recentImages.status = 'idle';
                const list = Array.isArray(result) ? result : [];
                this.recentImages.imagesList = list.map((item) => {
                    const blob = item?.dataBlobThumbnail ?? item?.dataBlob;
                    return {
                        ...item,
                        _thumbUrl: blob ? URL.createObjectURL(blob) : '',
                        create_at_moment: formatRelativeTime(item.created_at),
                        dimensionsText:
                            item.width && item.height ? `${item.width} × ${item.height}` : '',
                    };
                });
                break;
            }

            default:
                break;
        }
    },
}));

Alpine.start();
