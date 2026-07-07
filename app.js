// AuraGallery Application Logic

// ==========================================
// 1. Initial Curated Gallery Database
// ==========================================
const INITIAL_IMAGES = [
    {
        id: 'img-1',
        title: 'Bioluminescent Forest Canopy',
        description: 'A magical fantasy path leading through a bioluminescent forest. Glowing mushrooms, blue vegetation, and golden sunbeams filter through a dense canopy.',
        category: 'nature',
        tags: ['forest', 'glowing', 'fantasy', 'path'],
        url: 'images/nature_forest.jpg'
    },
    {
        id: 'img-2',
        title: 'Pastel Shoreline Sunset',
        description: 'A serene pastel sunset reflecting over a calm ocean beach. Ethereal pinks, soft golds, and gentle waves create a tranquil canvas.',
        category: 'nature',
        tags: ['ocean', 'sunset', 'beach', 'serene'],
        url: 'images/nature_ocean.jpg'
    },
    {
        id: 'img-3',
        title: 'Brutalist Concrete Contours',
        description: 'A minimalist concrete building highlighting stark geometry, deep shadows, and clean glass windows set against a clean pastel sky.',
        category: 'architecture',
        tags: ['architecture', 'concrete', 'minimalist', 'shadows'],
        url: 'images/arch_minimal.jpg'
    },
    {
        id: 'img-4',
        title: 'Neo-Tokyo Rainy Nocturne',
        description: 'A vibrant cyberpunk street gleaming with fresh rain. Neon signage in deep purple, magenta, and teal reflect off slick asphalt.',
        category: 'scifi',
        tags: ['cyberpunk', 'neon', 'city', 'rain'],
        url: 'images/scifi_cyberpunk.jpg'
    },
    {
        id: 'img-5',
        title: 'Nebula Sentinel',
        description: 'An astronaut floats weightlessly in the cosmos. In the background, a colorful nebula swirls with deep space violet, pink, and starlight.',
        category: 'scifi',
        tags: ['astronaut', 'space', 'nebula', 'cosmic'],
        url: 'images/scifi_space.jpg'
    },
    {
        id: 'img-6',
        title: 'Earthy Geometric Abstraction',
        description: 'A mid-century modern abstract composition utilizing warm organic shapes. Terracotta, cream, beige, and sage green harmonize in textured layers.',
        category: 'minimal',
        tags: ['abstract', 'geometric', 'minimalist', 'textures'],
        url: 'images/minimal_abstract.jpg'
    }
];

// ==========================================
// 2. Application State
// ==========================================
let images = [...INITIAL_IMAGES];
let favorites = new Set();
let activeFilter = 'all';
let searchQuery = '';
let filteredImages = [];
let lightboxIndex = -1;
let slideshowIntervalId = null;
let currentZoom = 1;
const ZOOM_STEP = 0.25;
const MAX_ZOOM = 3.0;
const MIN_ZOOM = 1.0;

// ==========================================
// 3. DOM Cache
// ==========================================
const DOM = {
    html: document.documentElement,
    galleryGrid: document.getElementById('gallery-grid'),
    emptyState: document.getElementById('empty-state'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    visibleCount: document.getElementById('visible-count'),
    totalCount: document.getElementById('total-count'),
    favoritesCounter: document.getElementById('favorites-counter'),
    searchInput: document.getElementById('search-input'),
    clearSearch: document.getElementById('clear-search'),
    filterTabs: document.querySelectorAll('.filter-tab'),
    themeToggle: document.getElementById('theme-toggle'),
    
    // Lightbox Elements
    lightbox: document.getElementById('lightbox'),
    lightboxImg: document.getElementById('lightbox-img'),
    lightboxImageWrapper: document.getElementById('lightbox-image-wrapper'),
    lightboxClose: document.getElementById('lightbox-close'),
    lightboxPrev: document.getElementById('lightbox-prev'),
    lightboxNext: document.getElementById('lightbox-next'),
    lightboxCategory: document.getElementById('lightbox-category'),
    lightboxTitle: document.getElementById('lightbox-title'),
    lightboxDesc: document.getElementById('lightbox-desc'),
    lightboxTags: document.getElementById('lightbox-tags'),
    lightboxFavBtn: document.getElementById('lightbox-fav-btn'),
    lightboxPlayBtn: document.getElementById('lightbox-play-btn'),
    lightboxZoomIn: document.getElementById('lightbox-zoom-in'),
    lightboxZoomOut: document.getElementById('lightbox-zoom-out'),
    zoomIndicator: document.getElementById('zoom-indicator'),
    lightboxDownloadBtn: document.getElementById('lightbox-download-btn'),
    lightboxCopyBtn: document.getElementById('lightbox-copy-btn'),
    lightboxCounter: document.getElementById('lightbox-counter'),
    
    // Upload Elements
    openUploadBtn: document.getElementById('open-upload-btn'),
    uploadModal: document.getElementById('upload-modal'),
    uploadClose: document.getElementById('upload-close'),
    uploadForm: document.getElementById('upload-form'),
    dropZone: document.getElementById('drop-zone'),
    uploadFile: document.getElementById('upload-file'),
    previewZone: document.getElementById('preview-zone'),
    previewImg: document.getElementById('upload-preview-img'),
    removePreviewBtn: document.getElementById('remove-preview-btn'),
    
    toastContainer: document.getElementById('toast-container')
};

// ==========================================
// 4. Initializer
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    loadSavedData();
    setupEventListeners();
    setTimeout(() => {
        renderGallery();
    }, 400); // Simulate network latency slightly to showcase skeleton state
});

// Load preferences from localStorage
function loadSavedData() {
    // Theme
    const savedTheme = localStorage.getItem('auragallery_theme') || 'dark';
    DOM.html.setAttribute('data-theme', savedTheme);
    
    // Favorites
    const savedFavs = localStorage.getItem('auragallery_favorites');
    if (savedFavs) {
        try {
            const parsed = JSON.parse(savedFavs);
            favorites = new Set(parsed);
        } catch (e) {
            console.error('Error parsing favorites', e);
        }
    }
    updateFavoritesCounter();
    
    // Loaded Uploads
    const savedUploads = localStorage.getItem('auragallery_uploads');
    if (savedUploads) {
        try {
            const parsed = JSON.parse(savedUploads);
            // Append saved uploads to database
            images = [...parsed, ...INITIAL_IMAGES];
        } catch (e) {
            console.error('Error parsing custom uploads', e);
        }
    }
}

// Save favorites & uploads to localStorage
function saveFavorites() {
    localStorage.setItem('auragallery_favorites', JSON.stringify([...favorites]));
    updateFavoritesCounter();
}

function saveUploads(customImages) {
    localStorage.setItem('auragallery_uploads', JSON.stringify(customImages));
}

function updateFavoritesCounter() {
    DOM.favoritesCounter.textContent = favorites.size;
}

// ==========================================
// 5. Gallery Rendering
// ==========================================
function renderGallery() {
    DOM.galleryGrid.innerHTML = '';
    
    // Filter logic
    filteredImages = images.filter(img => {
        // Category check
        let matchesCategory = false;
        if (activeFilter === 'all') {
            matchesCategory = true;
        } else if (activeFilter === 'favorites') {
            matchesCategory = favorites.has(img.id);
        } else {
            matchesCategory = img.category === activeFilter;
        }
        
        // Search query check
        let matchesSearch = true;
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            const inTitle = img.title.toLowerCase().includes(query);
            const inDesc = img.description.toLowerCase().includes(query);
            const inCategory = img.category.toLowerCase().includes(query);
            const inTags = img.tags.some(tag => tag.toLowerCase().includes(query));
            matchesSearch = inTitle || inDesc || inCategory || inTags;
        }
        
        return matchesCategory && matchesSearch;
    });
    
    // Update stats
    DOM.visibleCount.textContent = filteredImages.length;
    DOM.totalCount.textContent = images.length;
    
    if (filteredImages.length === 0) {
        DOM.galleryGrid.style.display = 'none';
        DOM.emptyState.style.display = 'flex';
        return;
    }
    
    DOM.galleryGrid.style.display = 'grid';
    DOM.emptyState.style.display = 'none';
    
    // Build Fragment for performance
    const fragment = document.createDocumentFragment();
    
    filteredImages.forEach((img, idx) => {
        const card = createArtCard(img, idx);
        fragment.appendChild(card);
    });
    
    DOM.galleryGrid.appendChild(fragment);
    
    // Smooth Entry Animation
    requestAnimationFrame(() => {
        const cards = DOM.galleryGrid.querySelectorAll('.art-card');
        cards.forEach((card, index) => {
            setTimeout(() => {
                card.classList.add('loaded');
            }, index * 40); // Staggered entrance
        });
    });
}

function createArtCard(img, index) {
    const card = document.createElement('article');
    card.className = 'art-card';
    card.dataset.index = index;
    card.dataset.id = img.id;
    
    const isFav = favorites.has(img.id);
    
    card.innerHTML = `
        <button class="card-fav-btn ${isFav ? 'is-fav' : ''}" aria-label="Add to favorites">
            <svg class="heart-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
        </button>
        <div class="art-card-img-wrapper">
            <img src="${img.url}" alt="${img.title}" loading="lazy">
        </div>
        <div class="art-card-overlay">
            <span class="art-card-category">${img.category}</span>
            <h3 class="art-card-title">${img.title}</h3>
            <p class="art-card-desc">${img.description}</p>
        </div>
    `;
    
    // Quick fav click handler
    const favBtn = card.querySelector('.card-fav-btn');
    favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavoriteImage(img.id);
        favBtn.classList.toggle('is-fav', favorites.has(img.id));
    });
    
    // Lightbox open click handler
    card.addEventListener('click', () => {
        openLightbox(index);
    });
    
    return card;
}

// ==========================================
// 6. Navigation & Filtering Event Listeners
// ==========================================
function setupEventListeners() {
    // Search Functionality
    DOM.searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        DOM.clearSearch.style.display = searchQuery ? 'flex' : 'none';
        renderGallery();
    });
    
    DOM.clearSearch.addEventListener('click', () => {
        DOM.searchInput.value = '';
        searchQuery = '';
        DOM.clearSearch.style.display = 'none';
        DOM.searchInput.focus();
        renderGallery();
    });
    
    // Category Tabs Filtering
    DOM.filterTabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            const currentActive = document.querySelector('.filter-tab.active');
            if (currentActive) currentActive.classList.remove('active');
            
            tab.classList.add('active');
            activeFilter = tab.dataset.filter;
            renderGallery();
        });
    });
    
    // Reset Filters Empty State Button
    DOM.resetFiltersBtn.addEventListener('click', () => {
        DOM.searchInput.value = '';
        searchQuery = '';
        DOM.clearSearch.style.display = 'none';
        
        const allTab = document.querySelector('.filter-tab[data-filter="all"]');
        if (allTab) allTab.click();
    });
    
    // Theme Toggle
    DOM.themeToggle.addEventListener('click', () => {
        const currentTheme = DOM.html.getAttribute('data-theme');
        const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
        DOM.html.setAttribute('data-theme', nextTheme);
        localStorage.setItem('auragallery_theme', nextTheme);
        showToast(`Switched to ${nextTheme} canvas mode`, 'info');
    });
    
    // ------------------------------------------
    // Lightbox Event Listeners
    // ------------------------------------------
    DOM.lightboxClose.addEventListener('click', closeLightbox);
    DOM.lightboxPrev.addEventListener('click', () => navigateLightbox(-1));
    DOM.lightboxNext.addEventListener('click', () => navigateLightbox(1));
    
    DOM.lightboxFavBtn.addEventListener('click', () => {
        if (lightboxIndex !== -1) {
            const activeImg = filteredImages[lightboxIndex];
            toggleFavoriteImage(activeImg.id);
            updateLightboxFavoriteState(activeImg.id);
            
            // Re-render gallery card state behind lightbox
            renderGallery();
        }
    });
    
    DOM.lightboxPlayBtn.addEventListener('click', togglePlaySlideshow);
    DOM.lightboxZoomIn.addEventListener('click', () => zoomLightbox(1));
    DOM.lightboxZoomOut.addEventListener('click', () => zoomLightbox(-1));
    DOM.lightboxDownloadBtn.addEventListener('click', downloadLightboxImage);
    DOM.lightboxCopyBtn.addEventListener('click', copyLightboxUrl);
    
    // Close lightbox on click outside the image panel
    DOM.lightbox.addEventListener('click', (e) => {
        if (e.target === DOM.lightbox || e.target === DOM.lightboxViewer) {
            closeLightbox();
        }
    });
    
    // Keyboard support
    document.addEventListener('keydown', (e) => {
        if (DOM.lightbox.classList.contains('active')) {
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowLeft') navigateLightbox(-1);
            if (e.key === 'ArrowRight') navigateLightbox(1);
            if (e.key === ' ') {
                e.preventDefault();
                togglePlaySlideshow();
            }
        }
        if (DOM.uploadModal.classList.contains('active')) {
            if (e.key === 'Escape') closeUploadModal();
        }
    });
    
    // ------------------------------------------
    // Upload Modal Event Listeners
    // ------------------------------------------
    DOM.openUploadBtn.addEventListener('click', openUploadModal);
    DOM.uploadClose.addEventListener('click', closeUploadModal);
    
    // Drag and drop events
    DOM.dropZone.addEventListener('click', () => DOM.uploadFile.click());
    
    DOM.dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        DOM.dropZone.classList.add('dragover');
    });
    
    DOM.dropZone.addEventListener('dragleave', () => {
        DOM.dropZone.classList.remove('dragover');
    });
    
    DOM.dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        DOM.dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            handleUploadedFile(e.dataTransfer.files[0]);
        }
    });
    
    DOM.uploadFile.addEventListener('change', (e) => {
        if (e.target.files.length) {
            handleUploadedFile(e.target.files[0]);
        }
    });
    
    DOM.removePreviewBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetUploadPreview();
    });
    
    DOM.uploadForm.addEventListener('submit', handleUploadSubmit);
}

// ==========================================
// 7. Lightbox Controller
// ==========================================
function openLightbox(index) {
    if (index < 0 || index >= filteredImages.length) return;
    
    lightboxIndex = index;
    const img = filteredImages[index];
    
    DOM.lightboxImg.style.opacity = '0';
    
    // Load image src and update details
    DOM.lightboxImg.src = img.url;
    DOM.lightboxImg.alt = img.title;
    
    DOM.lightboxCategory.textContent = img.category;
    DOM.lightboxTitle.textContent = img.title;
    DOM.lightboxDesc.textContent = img.description;
    
    // Generate tags HTML
    DOM.lightboxTags.innerHTML = '';
    img.tags.forEach(tag => {
        const span = document.createElement('span');
        span.className = 'tag-badge';
        span.textContent = `#${tag}`;
        DOM.lightboxTags.appendChild(span);
    });
    
    updateLightboxFavoriteState(img.id);
    updateLightboxCounter();
    resetZoom();
    
    DOM.lightbox.classList.add('active');
    DOM.lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden'; // Lock background scroll
    
    DOM.lightboxImg.onload = () => {
        DOM.lightboxImg.style.opacity = '1';
    };
}

function closeLightbox() {
    DOM.lightbox.classList.remove('active');
    DOM.lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    stopSlideshow();
    lightboxIndex = -1;
}

function navigateLightbox(direction) {
    if (filteredImages.length === 0) return;
    
    let nextIndex = lightboxIndex + direction;
    if (nextIndex >= filteredImages.length) nextIndex = 0;
    if (nextIndex < 0) nextIndex = filteredImages.length - 1;
    
    // Smooth transition between slides
    DOM.lightboxImg.style.opacity = '0';
    setTimeout(() => {
        openLightbox(nextIndex);
    }, 150);
}

function updateLightboxFavoriteState(id) {
    const isFav = favorites.has(id);
    DOM.lightboxFavBtn.classList.toggle('is-fav', isFav);
}

function updateLightboxCounter() {
    DOM.lightboxCounter.textContent = `${lightboxIndex + 1} of ${filteredImages.length}`;
}

// Slideshow
function togglePlaySlideshow() {
    if (slideshowIntervalId) {
        stopSlideshow();
        showToast('Slideshow paused', 'info');
    } else {
        DOM.lightboxPlayBtn.classList.add('playing');
        DOM.lightboxPlayBtn.querySelector('span').textContent = 'Pause';
        DOM.lightboxPlayBtn.querySelector('.play-icon').style.display = 'none';
        DOM.lightboxPlayBtn.querySelector('.pause-icon').style.display = 'block';
        
        slideshowIntervalId = setInterval(() => {
            navigateLightbox(1);
        }, 3000);
        
        showToast('Slideshow started', 'success');
    }
}

function stopSlideshow() {
    if (slideshowIntervalId) {
        clearInterval(slideshowIntervalId);
        slideshowIntervalId = null;
    }
    DOM.lightboxPlayBtn.classList.remove('playing');
    DOM.lightboxPlayBtn.querySelector('span').textContent = 'Slideshow';
    DOM.lightboxPlayBtn.querySelector('.play-icon').style.display = 'block';
    DOM.lightboxPlayBtn.querySelector('.pause-icon').style.display = 'none';
}

// Zoom functionality
function zoomLightbox(direction) {
    if (direction === 1) {
        currentZoom = Math.min(currentZoom + ZOOM_STEP, MAX_ZOOM);
    } else {
        currentZoom = Math.max(currentZoom - ZOOM_STEP, MIN_ZOOM);
    }
    applyZoom();
}

function applyZoom() {
    DOM.lightboxImageWrapper.style.transform = `scale(${currentZoom})`;
    DOM.zoomIndicator.textContent = `${Math.round(currentZoom * 100)}%`;
    
    // Style adjustments based on zoom state
    if (currentZoom > 1) {
        DOM.lightboxViewer.style.overflow = 'auto';
        DOM.lightboxImg.style.cursor = 'zoom-out';
    } else {
        DOM.lightboxViewer.style.overflow = 'hidden';
        DOM.lightboxImg.style.cursor = 'default';
    }
}

function resetZoom() {
    currentZoom = 1.0;
    applyZoom();
}

// Download image action
function downloadLightboxImage() {
    if (lightboxIndex === -1) return;
    const img = filteredImages[lightboxIndex];
    
    const link = document.createElement('a');
    link.href = img.url;
    link.download = `${img.title.toLowerCase().replace(/\s+/g, '_')}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast(`Downloading "${img.title}"`, 'success');
}

// Copy URL / Share Action
function copyLightboxUrl() {
    if (lightboxIndex === -1) return;
    const img = filteredImages[lightboxIndex];
    
    // Resolve absolute path (for browser environment compatibility)
    const absoluteUrl = new URL(img.url, window.location.href).href;
    
    navigator.clipboard.writeText(absoluteUrl).then(() => {
        DOM.lightboxCopyBtn.querySelector('.copy-icon').style.display = 'none';
        DOM.lightboxCopyBtn.querySelector('.check-icon').style.display = 'block';
        DOM.lightboxCopyBtn.querySelector('span').textContent = 'Copied!';
        
        showToast('Image link copied to clipboard', 'success');
        
        setTimeout(() => {
            DOM.lightboxCopyBtn.querySelector('.copy-icon').style.display = 'block';
            DOM.lightboxCopyBtn.querySelector('.check-icon').style.display = 'none';
            DOM.lightboxCopyBtn.querySelector('span').textContent = 'Copy Link';
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy text: ', err);
        showToast('Failed to copy link', 'danger');
    });
}

// Favoriting
function toggleFavoriteImage(id) {
    if (favorites.has(id)) {
        favorites.delete(id);
        showToast('Removed from favorites', 'info');
    } else {
        favorites.add(id);
        showToast('Added to favorites', 'success');
    }
    saveFavorites();
}

// ==========================================
// 8. Custom Session Upload Manager
// ==========================================
let uploadedImageSrc = '';

function openUploadModal() {
    DOM.uploadModal.classList.add('active');
    DOM.uploadModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

function closeUploadModal() {
    DOM.uploadModal.classList.remove('active');
    DOM.uploadModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    DOM.uploadForm.reset();
    resetUploadPreview();
}

function handleUploadedFile(file) {
    if (!file.type.match('image.*')) {
        showToast('Only image files are supported', 'danger');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
        uploadedImageSrc = e.target.result;
        DOM.previewImg.src = uploadedImageSrc;
        DOM.previewZone.style.display = 'flex';
        DOM.dropZone.style.borderColor = 'var(--color-success)';
    };
    reader.readAsDataURL(file);
}

function resetUploadPreview() {
    uploadedImageSrc = '';
    DOM.previewImg.src = '';
    DOM.previewZone.style.display = 'none';
    DOM.uploadFile.value = '';
    DOM.dropZone.style.borderColor = 'var(--border-color)';
}

function handleUploadSubmit(e) {
    e.preventDefault();
    
    if (!uploadedImageSrc) {
        showToast('Please select or upload an image canvas', 'danger');
        return;
    }
    
    const title = document.getElementById('upload-title').value.trim();
    const category = document.getElementById('upload-category').value;
    const desc = document.getElementById('upload-desc').value.trim();
    const rawTags = document.getElementById('upload-tags').value;
    
    // Tags separation
    const tags = rawTags
        .split(',')
        .map(tag => tag.trim().toLowerCase())
        .filter(tag => tag.length > 0);
        
    if (tags.length === 0) {
        tags.push('upload');
    }
    
    const newImageObj = {
        id: `custom-${Date.now()}`,
        title: title,
        description: desc,
        category: category,
        tags: tags,
        url: uploadedImageSrc // Saved as local dataURL
    };
    
    // Add to state and save custom upload to cache
    images = [newImageObj, ...images];
    
    // Filter custom items and cache to local storage
    const customOnly = images.filter(img => img.id.startsWith('custom-'));
    saveUploads(customOnly);
    
    closeUploadModal();
    
    // Switch to category uploaded to or "all" to show it instantly
    const filterTab = document.querySelector(`.filter-tab[data-filter="${category}"]`);
    if (filterTab) {
        filterTab.click();
    } else {
        renderGallery();
    }
    
    showToast(`"${title}" added successfully`, 'success');
}

// ==========================================
// 9. Toast Notification System
// ==========================================
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let typeIcon = '';
    if (type === 'success') {
        typeIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    } else if (type === 'danger') {
        typeIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
    } else {
        typeIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }
    
    toast.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;">
            ${typeIcon}
            <span>${message}</span>
        </div>
        <button class="toast-close-btn" aria-label="Dismiss Notification">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
    `;
    
    // Close button click
    const closeBtn = toast.querySelector('.toast-close-btn');
    closeBtn.addEventListener('click', () => {
        toast.classList.remove('active');
        setTimeout(() => toast.remove(), 400);
    });
    
    DOM.toastContainer.appendChild(toast);
    
    // Force browser reflow to trigger CSS transition
    toast.offsetHeight;
    toast.classList.add('active');
    
    // Auto dismiss after 3 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.classList.remove('active');
            setTimeout(() => toast.remove(), 400);
        }
    }, 3000);
}
