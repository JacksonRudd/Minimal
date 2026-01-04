// Initialize items array (will be replaced by backend later)
let items = [];
let currentPhoto = null;

// Get DOM elements
const itemInput = document.getElementById('itemInput');
const descriptionInput = document.getElementById('descriptionInput');
const photoInput = document.getElementById('photoInput');
const photoPreview = document.getElementById('photoPreview');
const photoLabel = document.getElementById('photoLabel');
const addButton = document.getElementById('addButton');
const itemsList = document.getElementById('itemsList');
const itemCount = document.getElementById('itemCount');

// Add item function
function addItem() {
    const itemName = itemInput.value.trim();
    
    if (itemName === '') {
        itemInput.focus();
        return;
    }

    // Create item object with unique ID, description, timestamp, and photo
    const item = {
        id: Date.now(),
        name: itemName,
        description: descriptionInput.value.trim(),
        dateAdded: new Date().toISOString(),
        photo: currentPhoto
    };

    items.push(item);
    itemInput.value = '';
    descriptionInput.value = '';
    currentPhoto = null;
    clearPhotoPreview();
    itemInput.focus();
    renderItems();
}

// Delete item function
function deleteItem(id) {
    items = items.filter(item => item.id !== id);
    renderItems();
}

// Render items function
function renderItems() {
    if (items.length === 0) {
        itemsList.innerHTML = `
            <div class="empty-state">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
                <p>No items yet. Add your first item above!</p>
            </div>
        `;
    } else {
        itemsList.innerHTML = items.map(item => `
            <li class="item">
                ${item.photo ? `<img src="${item.photo}" alt="${escapeHtml(item.name)}" class="item-photo">` : ''}
                <div class="item-content">
                    <div class="item-name">${escapeHtml(item.name)}</div>
                    ${item.description ? `<div class="item-description">${escapeHtml(item.description)}</div>` : ''}
                    <div class="item-date">Added: ${formatDate(item.dateAdded)}</div>
                </div>
                <button class="delete-btn" onclick="deleteItem(${item.id})">Delete</button>
            </li>
        `).join('');
    }

    // Update item count
    itemCount.textContent = items.length === 1 ? '1 item' : `${items.length} items`;
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Format date for display
function formatDate(isoString) {
    const date = new Date(isoString);
    const options = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleDateString('en-US', options);
}

// Handle photo selection
function handlePhotoSelect(e) {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
            currentPhoto = event.target.result;
            showPhotoPreview(currentPhoto);
        };
        reader.readAsDataURL(file);
    }
}

// Show photo preview
function showPhotoPreview(photoData) {
    photoPreview.innerHTML = `
        <img src="${photoData}" alt="Preview">
        <button class="photo-preview-remove" onclick="clearPhotoPreview()" type="button">&times;</button>
    `;
    photoPreview.classList.add('has-image');
    photoLabel.textContent = 'Photo selected ✓';
}

// Clear photo preview
function clearPhotoPreview() {
    photoPreview.innerHTML = '';
    photoPreview.classList.remove('has-image');
    photoInput.value = '';
    currentPhoto = null;
    photoLabel.textContent = 'Choose Photo (optional)';
}

// Event listeners
addButton.addEventListener('click', addItem);
itemInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addItem();
    }
});
descriptionInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
        addItem();
    }
});
photoInput.addEventListener('change', handlePhotoSelect);

// Initial render
renderItems();
