const stores = [
    { id: 1, name: "Fashion Forward", category: "apparel", x: 20, y: 25 },
    { id: 2, name: "Tech Hub", category: "electronics", x: 80, y: 25 },
    { id: 3, name: "Burger Bistro", category: "dining", x: 40, y: 25 },
    { id: 4, name: "Sneaker Station", category: "apparel", x: 80, y: 75 },
    { id: 5, name: "Gamer's Paradise", category: "electronics", x: 80, y: 50 },
    { id: 6, name: "Coffee Corner", category: "dining", x: 50, y: 50 },
    { id: 7, name: "Beauty Basics", category: "services", x: 20, y: 75 },
    { id: 8, name: "Fitness Gear", category: "apparel", x: 20, y: 50 },
    { id: 9, name: "Nail Spa", category: "services", x: 50, y: 75 },
    { id: 10, name: "Pizza Planet", category: "dining", x: 60, y: 25 }
];

let currentCategory = 'all';
let currentSearch = '';
let activeStoreId = null;

// DOM Elements
const storeListEl = document.getElementById('storeList');
const searchInput = document.getElementById('searchInput');
const filterBtns = document.querySelectorAll('.filter-btn');
const pinsContainer = document.getElementById('pinsContainer');

// Map interaction state
const mapContainer = document.getElementById('mapContainer');
const mapWrapper = document.getElementById('mapWrapper');
let scale = 1;
let panning = false;
let pointX = 0;
let pointY = 0;
let startX = 0;
let startY = 0;

// Initialize
function init() {
    renderStores();
    renderPins();
    setupEventListeners();
    setupMapInteraction();
}

// Render the store list in the sidebar
function renderStores() {
    storeListEl.innerHTML = '';

    const filteredStores = stores.filter(store => {
        const matchesCategory = currentCategory === 'all' || store.category === currentCategory;
        const matchesSearch = store.name.toLowerCase().includes(currentSearch.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    if (filteredStores.length === 0) {
        storeListEl.innerHTML = '<div style="padding: 20px; text-align: center; color: #a0aab2;">No stores found.</div>';
        return;
    }

    filteredStores.forEach(store => {
        const storeEl = document.createElement('div');
        storeEl.className = `store-item ${activeStoreId === store.id ? 'active' : ''}`;
        storeEl.innerHTML = `
            <div class="store-name">${store.name}</div>
            <div class="store-category">${store.category}</div>
        `;
        storeEl.addEventListener('click', () => selectStore(store.id));
        storeListEl.appendChild(storeEl);
    });
}

// Render pins on the map
function renderPins() {
    pinsContainer.innerHTML = '';

    // We'll place pins relative to the image size
    // In a real app, these would map to exact pixel coordinates on the image

    stores.forEach(store => {
        const pin = document.createElement('div');
        pin.className = `pin ${activeStoreId === store.id ? 'active' : ''}`;
        pin.id = `pin-${store.id}`;

        // Use percentages for positioning so it scales with the image
        pin.style.left = `${store.x}%`;
        pin.style.top = `${store.y}%`;

        pinsContainer.appendChild(pin);
    });
}

// Handle store selection
function selectStore(id) {
    if (activeStoreId === id) {
        // Deselect if already selected
        activeStoreId = null;
    } else {
        activeStoreId = id;

        // Find store to center map
        const store = stores.find(s => s.id === id);
        if (store) {
            // Zoom to store location
            centerOnStore(store);
        }
    }

    renderStores();

    // Update pins
    document.querySelectorAll('.pin').forEach(pin => {
        pin.classList.remove('active');
    });

    if (activeStoreId) {
        const activePin = document.getElementById(`pin-${activeStoreId}`);
        if (activePin) activePin.classList.add('active');
    }
}

// Center map on a specific store
function centerOnStore(store) {
    scale = 2; // Zoom level when selecting a store

    // Calculate translation to center the pin
    const containerWidth = mapContainer.clientWidth;
    const containerHeight = mapContainer.clientHeight;

    const mapContent = document.getElementById('mapContent');
    const contentWidth = mapContent.clientWidth;
    const contentHeight = mapContent.clientHeight;

    // Pin position relative to the map content
    const unscaledX = contentWidth * (store.x / 100);
    const unscaledY = contentHeight * (store.y / 100);

    // mapContent is centered inside mapWrapper via flexbox
    const offsetX = (containerWidth - contentWidth) / 2;
    const offsetY = (containerHeight - contentHeight) / 2;

    // Calculate target translation
    const targetX = (containerWidth / 2) - ((offsetX + unscaledX) * scale);
    const targetY = (containerHeight / 2) - ((offsetY + unscaledY) * scale);

    // Update current translation points
    pointX = targetX;
    pointY = targetY;

    // Smooth transition
    mapWrapper.style.transition = 'transform 0.5s ease';
    setTransform(targetX, targetY, scale);

    // Remove transition after animation completes
    setTimeout(() => {
        mapWrapper.style.transition = '';
    }, 500);
}

// Setup all DOM event listeners
function setupEventListeners() {
    // Search
    searchInput.addEventListener('input', (e) => {
        currentSearch = e.target.value;
        renderStores();
    });

    // Category filters
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Remove active class from all
            filterBtns.forEach(b => b.classList.remove('active'));
            // Add to clicked
            e.target.classList.add('active');

            currentCategory = e.target.dataset.category;
            renderStores();
        });
    });

    // Map controls
    document.getElementById('zoomIn').addEventListener('click', () => {
        scale += 0.5;
        if (scale > 4) scale = 4;
        setTransform(pointX, pointY, scale);
    });

    document.getElementById('zoomOut').addEventListener('click', () => {
        scale -= 0.5;
        if (scale < 0.5) scale = 0.5;
        setTransform(pointX, pointY, scale);
    });

    document.getElementById('resetMap').addEventListener('click', () => {
        activeStoreId = null;
        renderStores();
        document.querySelectorAll('.pin').forEach(pin => pin.classList.remove('active'));

        mapWrapper.style.transition = 'transform 0.3s ease';
        scale = 1;
        pointX = 0;
        pointY = 0;
        setTransform(0, 0, 1);
        setTimeout(() => { mapWrapper.style.transition = ''; }, 300);
    });
}

// Setup Map Pan/Zoom functionality
function setupMapInteraction() {
    // Mouse events
    mapContainer.addEventListener('mousedown', (e) => {
        e.preventDefault();
        startX = e.clientX - pointX;
        startY = e.clientY - pointY;
        panning = true;
    });

    document.addEventListener('mouseup', () => {
        panning = false;
    });

    document.addEventListener('mousemove', (e) => {
        if (!panning) return;

        pointX = e.clientX - startX;
        pointY = e.clientY - startY;
        setTransform(pointX, pointY, scale);
    });

    // Touch events for kiosk/mobile
    mapContainer.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
            startX = e.touches[0].clientX - pointX;
            startY = e.touches[0].clientY - pointY;
            panning = true;
        }
    }, { passive: false });

    document.addEventListener('touchend', () => {
        panning = false;
    });

    document.addEventListener('touchmove', (e) => {
        if (!panning || e.touches.length !== 1) return;
        e.preventDefault(); // Prevent scrolling

        pointX = e.touches[0].clientX - startX;
        pointY = e.touches[0].clientY - startY;
        setTransform(pointX, pointY, scale);
    }, { passive: false });

    // Wheel event for zooming
    mapContainer.addEventListener('wheel', (e) => {
        e.preventDefault();

        const xs = (e.clientX - pointX) / scale;
        const ys = (e.clientY - pointY) / scale;

        const delta = (e.wheelDelta ? e.wheelDelta : -e.deltaY);

        if (delta > 0) {
            scale *= 1.1;
        } else {
            scale /= 1.1;
        }

        // Constrain scale
        if (scale > 4) scale = 4;
        if (scale < 0.5) scale = 0.5;

        pointX = e.clientX - xs * scale;
        pointY = e.clientY - ys * scale;

        setTransform(pointX, pointY, scale);
    }, { passive: false });
}

// Apply transform to map
function setTransform(x, y, s) {
    mapWrapper.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
}

// Start app
document.addEventListener('DOMContentLoaded', init);