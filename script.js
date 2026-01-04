// Initialize data structures
let items = [];
let houseConfig = {}; // { roomName: [location1, location2, ...] }
let currentPhoto = null;
let currentPage = 'setup'; // 'setup', 'inventory', or 'overview'

// Get DOM elements
const navItems = document.querySelectorAll('.nav-item');
const pages = {
    setup: document.getElementById('setupPage'),
    inventory: document.getElementById('inventoryPage'),
    overview: document.getElementById('overviewPage')
};

// Setup page elements
const newRoomInput = document.getElementById('newRoomInput');
const addRoomButton = document.getElementById('addRoomButton');
const roomsSetupList = document.getElementById('roomsSetupList');

// Inventory page elements
const roomSelect = document.getElementById('roomSelect');
const subLocationSelect = document.getElementById('subLocationSelect');
const itemInput = document.getElementById('itemInput');
const quantityInput = document.getElementById('quantityInput');
const descriptionInput = document.getElementById('descriptionInput');
const photoInput = document.getElementById('photoInput');
const photoPreview = document.getElementById('photoPreview');
const photoLabel = document.getElementById('photoLabel');
const addButton = document.getElementById('addButton');
const roomsList = document.getElementById('roomsList');

// Overview page elements
const overviewStats = document.getElementById('overviewStats');
const overviewContent = document.getElementById('overviewContent');

// Navigation functionality
navItems.forEach(navItem => {
    navItem.addEventListener('click', () => {
        const targetPage = navItem.dataset.page;
        switchPage(targetPage);
    });
});

function switchPage(pageName) {
    currentPage = pageName;
    
    // Update navigation active state
    navItems.forEach(item => {
        if (item.dataset.page === pageName) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
    
    // Update page visibility
    Object.keys(pages).forEach(key => {
        if (key === pageName) {
            pages[key].classList.add('active');
        } else {
            pages[key].classList.remove('active');
        }
    });
    
    // Render content for the current page
    if (pageName === 'overview') {
        renderOverview();
    } else if (pageName === 'inventory') {
        updateRoomDropdown();
    }
}

// Add room functionality
addRoomButton.addEventListener('click', addRoom);
newRoomInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addRoom();
    }
});

function addRoom() {
    const roomName = newRoomInput.value.trim();
    
    if (roomName === '') {
        newRoomInput.focus();
        return;
    }
    
    if (houseConfig[roomName]) {
        alert('This room already exists!');
        return;
    }
    
    houseConfig[roomName] = [];
    newRoomInput.value = '';
    newRoomInput.focus();
    renderSetupMode();
    saveToLocalStorage();
}

// Delete room
function deleteRoom(roomName) {
    if (confirm(`Are you sure you want to delete "${roomName}" and all its items?`)) {
        delete houseConfig[roomName];
        // Also delete all items in that room
        items = items.filter(item => item.room !== roomName);
        renderSetupMode();
        renderItems();
        saveToLocalStorage();
    }
}

// Add location to room
function addLocation(roomName) {
    const sanitizedName = roomName.replace(/[^a-zA-Z0-9]/g, '-');
    const input = document.getElementById(`location-input-${sanitizedName}`);
    const locationName = input.value.trim();
    
    if (locationName === '') {
        input.focus();
        return;
    }
    
    if (houseConfig[roomName].includes(locationName)) {
        alert('This location already exists in this room!');
        return;
    }
    
    houseConfig[roomName].push(locationName);
    input.value = '';
    renderSetupMode();
    saveToLocalStorage();
}

// Remove location from room
function removeLocation(roomName, locationName) {
    houseConfig[roomName] = houseConfig[roomName].filter(loc => loc !== locationName);
    // Update items that had this location
    items.forEach(item => {
        if (item.room === roomName && item.subLocation === locationName) {
            item.subLocation = '';
        }
    });
    renderSetupMode();
    renderItems();
    saveToLocalStorage();
}

// Render setup mode
function renderSetupMode() {
    const rooms = Object.keys(houseConfig);
    
    if (rooms.length === 0) {
        roomsSetupList.innerHTML = `
            <div class="empty-state">
                <p>No rooms yet. Add your first room above!</p>
            </div>
        `;
        return;
    }
    
    roomsSetupList.innerHTML = rooms.map(roomName => {
        const locations = houseConfig[roomName];
        const sanitizedRoomName = roomName.replace(/[^a-zA-Z0-9]/g, '-');
        
        return `
            <div class="room-card">
                <div class="room-card-header">
                    <h3 class="room-card-title">${escapeHtml(roomName)}</h3>
                    <div class="room-card-actions">
                        <button class="icon-button delete" onclick="deleteRoom(\`${roomName}\`)">Delete Room</button>
                    </div>
                </div>
                
                <div class="room-locations">
                    <strong>Storage Locations:</strong>
                    ${locations.length === 0 ? '<p style="color: #999; font-size: 13px; margin-top: 8px;">No locations added yet</p>' : ''}
                    ${locations.map(loc => `
                        <div class="location-item">
                            <span class="location-item-name">${escapeHtml(loc)}</span>
                            <button class="location-remove" onclick="removeLocation(\`${roomName}\`, \`${loc}\`)">&times;</button>
                        </div>
                    `).join('')}
                    
                    <div class="add-location-form">
                        <input 
                            type="text" 
                            id="location-input-${sanitizedRoomName}" 
                            placeholder="Add location (e.g., Cabinet 1, Drawer 2)..."
                            onkeypress="if(event.key==='Enter') addLocation(\`${roomName}\`)"
                        >
                        <button onclick="addLocation(\`${roomName}\`)">Add</button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Update room dropdown in inventory mode
function updateRoomDropdown() {
    const rooms = Object.keys(houseConfig);
    
    roomSelect.innerHTML = '<option value="">Select a room...</option>' + 
        rooms.map(room => `<option value="${escapeHtml(room)}">${escapeHtml(room)}</option>`).join('');
}

// Update sub-location dropdown when room is selected
roomSelect.addEventListener('change', () => {
    const selectedRoom = roomSelect.value;
    
    if (selectedRoom === '') {
        subLocationSelect.innerHTML = '<option value="">Select location (optional)...</option>';
        subLocationSelect.disabled = true;
        return;
    }
    
    const locations = houseConfig[selectedRoom] || [];
    subLocationSelect.disabled = false;
    subLocationSelect.innerHTML = '<option value="">General / Uncategorized</option>' + 
        locations.map(loc => `<option value="${escapeHtml(loc)}">${escapeHtml(loc)}</option>`).join('');
});

// Add item function
function addItem() {
    const room = roomSelect.value;
    const itemName = itemInput.value.trim();
    const quantity = parseInt(quantityInput.value) || 1;
    
    if (room === '') {
        alert('Please select a room');
        roomSelect.focus();
        return;
    }
    
    if (itemName === '') {
        itemInput.focus();
        return;
    }

    // Create item object with all fields
    const item = {
        id: Date.now(),
        room: room,
        subLocation: subLocationSelect.value,
        name: itemName,
        quantity: quantity,
        description: descriptionInput.value.trim(),
        dateAdded: new Date().toISOString(),
        photo: currentPhoto
    };

    items.push(item);
    roomSelect.value = '';
    subLocationSelect.innerHTML = '<option value="">Select location (optional)...</option>';
    subLocationSelect.disabled = true;
    itemInput.value = '';
    quantityInput.value = '1';
    descriptionInput.value = '';
    currentPhoto = null;
    clearPhotoPreview();
    roomSelect.focus();
    renderItems();
    saveToLocalStorage();
}

// Delete item function
function deleteItem(id) {
    items = items.filter(item => item.id !== id);
    renderItems();
    saveToLocalStorage();
}

// Render items function
function renderItems() {
    // Group items by room, then by sub-location
    const itemsByRoom = {};
    items.forEach(item => {
        if (!itemsByRoom[item.room]) {
            itemsByRoom[item.room] = {};
        }
        const subLoc = item.subLocation || 'General';
        if (!itemsByRoom[item.room][subLoc]) {
            itemsByRoom[item.room][subLoc] = [];
        }
        itemsByRoom[item.room][subLoc].push(item);
    });

    // Get rooms from houseConfig to maintain order
    const configuredRooms = Object.keys(houseConfig);
    
    if (items.length === 0) {
        roomsList.innerHTML = `
            <div class="empty-state">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
                <p>No items yet. Add your first item above!</p>
            </div>
        `;
    } else {
        // Render rooms that have items
        const roomsHTML = configuredRooms
            .filter(room => itemsByRoom[room])
            .map(room => {
                const subLocations = itemsByRoom[room];
                const totalItems = Object.values(subLocations).flat().length;
                
                // Sort sub-locations: configured ones first, then General
                const configuredLocs = houseConfig[room] || [];
                const sortedSubLocs = Object.keys(subLocations).sort((a, b) => {
                    if (a === 'General') return 1;
                    if (b === 'General') return -1;
                    const aIndex = configuredLocs.indexOf(a);
                    const bIndex = configuredLocs.indexOf(b);
                    if (aIndex === -1) return 1;
                    if (bIndex === -1) return -1;
                    return aIndex - bIndex;
                });
                
                const subLocsHTML = sortedSubLocs.map(subLoc => {
                    const subLocItems = subLocations[subLoc];
                    
                    return `
                        <div class="sub-location-group">
                            ${subLoc !== 'General' ? `<div class="sub-location-header">${escapeHtml(subLoc)}</div>` : ''}
                            <ul class="room-items">
                                ${subLocItems.map(item => `
                                    <li class="item">
                                        ${item.photo ? `<img src="${item.photo}" alt="${escapeHtml(item.name)}" class="item-photo">` : ''}
                                        <div class="item-content">
                                            <div class="item-name">
                                                ${escapeHtml(item.name)}
                                                ${item.quantity > 1 ? `<span class="item-quantity">×${item.quantity}</span>` : ''}
                                            </div>
                                            ${item.description ? `<div class="item-description">${escapeHtml(item.description)}</div>` : ''}
                                            <div class="item-date">Added: ${formatDate(item.dateAdded)}</div>
                                        </div>
                                        <button class="delete-btn" onclick="deleteItem(${item.id})">Delete</button>
                                    </li>
                                `).join('')}
                            </ul>
                        </div>
                    `;
                }).join('');
                
                return `
                    <div class="room-section">
                        <div class="room-header">
                            <h2>${escapeHtml(room)}</h2>
                            <span class="room-count">${totalItems} ${totalItems === 1 ? 'item' : 'items'}</span>
                        </div>
                        ${subLocsHTML}
                    </div>
                `;
            }).join('');
        
        roomsList.innerHTML = roomsHTML;
    }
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

// Local storage functions
function saveToLocalStorage() {
    localStorage.setItem('homeInventoryConfig', JSON.stringify(houseConfig));
    localStorage.setItem('homeInventoryItems', JSON.stringify(items));
}

function loadFromLocalStorage() {
    const savedConfig = localStorage.getItem('homeInventoryConfig');
    const savedItems = localStorage.getItem('homeInventoryItems');
    
    if (savedConfig) {
        houseConfig = JSON.parse(savedConfig);
    }
    
    if (savedItems) {
        items = JSON.parse(savedItems);
    }
}

// Render overview page
function renderOverview() {
    const totalRooms = Object.keys(houseConfig).length;
    const totalItems = items.length;
    const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
    
    // Render stats
    overviewStats.innerHTML = `
        <div class="stat-card">
            <h3>Total Rooms</h3>
            <p class="stat-value">${totalRooms}</p>
        </div>
        <div class="stat-card">
            <h3>Total Items</h3>
            <p class="stat-value">${totalItems}</p>
        </div>
        <div class="stat-card">
            <h3>Total Quantity</h3>
            <p class="stat-value">${totalQuantity}</p>
        </div>
    `;
    
    // Group items by room
    const itemsByRoom = {};
    items.forEach(item => {
        if (!itemsByRoom[item.room]) {
            itemsByRoom[item.room] = [];
        }
        itemsByRoom[item.room].push(item);
    });
    
    // Render room overview
    const rooms = Object.keys(houseConfig);
    
    if (rooms.length === 0) {
        overviewContent.innerHTML = `
            <div class="empty-state">
                <p>No rooms configured yet. Go to Setup to add rooms!</p>
            </div>
        `;
        return;
    }
    
    overviewContent.innerHTML = rooms.map(roomName => {
        const roomItems = itemsByRoom[roomName] || [];
        const itemCount = roomItems.length;
        const locations = houseConfig[roomName];
        
        return `
            <div class="overview-room-card">
                <div class="overview-room-header">
                    <h3 class="overview-room-title">${escapeHtml(roomName)}</h3>
                    <span class="overview-room-count">${itemCount} ${itemCount === 1 ? 'item' : 'items'}</span>
                </div>
                <div style="color: #666; font-size: 14px;">
                    <strong>Locations:</strong> ${locations.length === 0 ? 'None configured' : locations.map(loc => escapeHtml(loc)).join(', ')}
                </div>
                ${roomItems.length > 0 ? `
                    <div style="margin-top: 12px; color: #666; font-size: 14px;">
                        <strong>Items:</strong> ${roomItems.map(item => `${escapeHtml(item.name)}${item.quantity > 1 ? ` (×${item.quantity})` : ''}`).join(', ')}
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

// Initialize app
loadFromLocalStorage();
renderSetupMode();
renderItems();
updateRoomDropdown();
