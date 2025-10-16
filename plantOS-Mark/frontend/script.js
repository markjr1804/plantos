// Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// Global state
let currentTable = '';
let currentData = [];
let filteredData = [];
let currentPage = 1;
let currentPageType = null; // Track if we're on a dashboard page
let selectMode = false;
let selectedItems = new Set();
let editingItem = null;
const itemsPerPage = 50;

// Table configurations for forms
const tableConfigs = {
    suppliers: {
        fields: [
            { name: 'name', label: 'Supplier Name', type: 'text', required: true },
            { name: 'website_url', label: 'Website URL', type: 'url' }
        ]
    },
    seed_products: {
        fields: [
            { name: 'name', label: 'Product Name', type: 'text', required: true },
            { name: 'supplier_id', label: 'Supplier', type: 'select', required: true, options: 'suppliers' },
            { name: 'compatible_mediums', label: 'Compatible Grow Mediums', type: 'checkbox', options: 'grow_mediums' },
            { name: 'supplier_sku', label: 'Supplier SKU', type: 'text' },
            { name: 'supplier_url', label: 'Supplier URL', type: 'text' },
            { name: 'cost_per_oz_usd', label: 'Cost per oz (USD)', type: 'number', step: '0.0001', required: true },
            { name: 'oz_per_sqft', label: 'Oz per Square Foot', type: 'number', step: '0.001', required: true },
            { name: 'harvest_days', label: 'Harvest Days', type: 'number', required: true },
            { name: 'yield_units_per_sqft', label: 'Yield Units per Square Foot', type: 'number', step: '0.001', required: true },
            { name: 'temp_min_f', label: 'Min Temperature (°F)', type: 'number', step: '0.01' },
            { name: 'temp_max_f', label: 'Max Temperature (°F)', type: 'number', step: '0.01' }
        ]
    },
    grow_mediums: {
        fields: [
            { name: 'name', label: 'Medium Name', type: 'text', required: true },
            { name: 'depth_inches', label: 'Depth (inches)', type: 'number', step: '0.1', required: true },
            { name: 'cost_per_cubic_foot_usd', label: 'Cost per Cubic Foot (USD)', type: 'number', step: '0.0001', required: true }
        ]
    },
    systems: {
        fields: [
            { name: 'name', label: 'System Name', type: 'text', required: true },
            { name: 'tray_capacity', label: 'Tray Capacity', type: 'number', required: true },
            { name: 'tray_width_inches', label: 'Tray Width (inches)', type: 'number', step: '0.1', required: true },
            { name: 'tray_length_inches', label: 'Tray Length (inches)', type: 'number', step: '0.1', required: true },
            { name: 'supported_mediums', label: 'Supported Grow Mediums', type: 'checkbox', options: 'grow_mediums' }
        ]
    },
    trays: {
        fields: [
            { name: 'system_id', label: 'System', type: 'select', options: 'systems' },
            { name: 'tray_date', label: 'Tray Date', type: 'date', required: true },
            { name: 'seed_product_id', label: 'Seed Product', type: 'select', required: true, options: 'seed_products' },
            { name: 'grow_medium_id', label: 'Grow Medium', type: 'select', required: true, options: 'grow_mediums' },
            { name: 'tray_area_sqft', label: 'Tray Area (sq ft)', type: 'number', step: '0.01', readonly: true },
            { name: 'cubic_feet', label: 'Cubic Feet', type: 'number', step: '0.001', readonly: true },
            { name: 'medium_cost_usd', label: 'Medium Cost (USD)', type: 'number', step: '0.0001', readonly: true },
            { name: 'sow_oz', label: 'Sow oz', type: 'number', step: '0.001', readonly: true },
            { name: 'target_harvest_date', label: 'Target Harvest Date', type: 'date' },
            { name: 'actual_harvest_date', label: 'Actual Harvest Date', type: 'date' },
            { name: 'yield_units', label: 'Yield Units', type: 'number', step: '0.001' },
            { name: 'sell_price_per_unit_usd', label: 'Sell Price per Unit (USD)', type: 'number', step: '0.0001' },
            { name: 'notes', label: 'Notes', type: 'textarea' }
        ]
    },
    inventory: {
        fields: [
            { name: 'item_type', label: 'Item Type', type: 'select', required: true, options: ['Seed', 'Medium', 'Packaging'] },
            { name: 'seed_product_id', label: 'Seed Product', type: 'select', options: 'seed_products' },
            { name: 'grow_medium_id', label: 'Grow Medium', type: 'select', options: 'grow_mediums' },
            { name: 'current_quantity', label: 'Current Quantity (cubic feet)', type: 'number', step: '0.001', required: true },
            { name: 'min_quantity', label: 'Min Quantity (cubic feet)', type: 'number', step: '0.001', required: true },
            { name: 'max_quantity', label: 'Max Quantity (cubic feet)', type: 'number', step: '0.001', required: true }
        ]
    },
    sales: {
        fields: [
            { name: 'tray_id', label: 'Tray', type: 'select', required: true, options: 'trays' },
            { name: 'sale_date', label: 'Sale Date', type: 'date', required: true },
            { name: 'units_sold', label: 'Units Sold', type: 'number', step: '0.001', required: true },
            { name: 'price_per_unit_usd', label: 'Price per Unit (USD)', type: 'number', step: '0.0001', required: true },
            { name: 'customer_info', label: 'Customer Info', type: 'textarea' },
            { name: 'notes', label: 'Notes', type: 'textarea' }
        ]
    },
    orders: {
        fields: [
            { name: 'customer_name', label: 'Customer Name', type: 'text', required: true },
            { name: 'product_name', label: 'Product Name', type: 'text', required: true },
            { name: 'packaging_type', label: 'Packaging Type', type: 'select', required: true, options: ['Clamshell', 'Bag', 'Bunch', 'Other'] },
            { name: 'quantity_ordered', label: 'Quantity Ordered', type: 'number', step: '0.001', required: true },
            { name: 'unit_price_usd', label: 'Unit Price (USD)', type: 'number', step: '0.0001', required: true },
            { name: 'total_amount_usd', label: 'Total Amount (USD)', type: 'number', step: '0.01', readonly: true },
            { name: 'order_date', label: 'Order Date', type: 'date', required: true },
            { name: 'status', label: 'Status', type: 'select', required: true, options: ['pending', 'processing', 'fulfilled', 'cancelled'] },
            { name: 'notes', label: 'Notes', type: 'textarea' }
        ]
    }
};

// Reference data cache
let referenceData = {};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
});

function initializeApp() {
    updateStatus('Ready', 'success');
    loadReferenceData();
}

function setupEventListeners() {
    // Navigation
    const navLinks = document.querySelectorAll('.nav-list a');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const table = this.dataset.table;
            const page = this.dataset.page;
            
            if (table) {
                loadTable(table);
            } else if (page) {
                loadPage(page);
            }
        });
    });

    // Search
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            filterData(this.value);
        });
    }

    // Modal close on outside click
    const addModal = document.getElementById('addModal');
    if (addModal) {
        addModal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeModal();
            }
        });
    }
}

// Load reference data for dropdowns
async function loadReferenceData() {
    try {
        const referenceTables = ['suppliers', 'systems', 'seed_products', 'grow_mediums', 'trays'];
        
        for (const table of referenceTables) {
            try {
                const response = await fetch(`${API_BASE_URL}/tables/${table}`);
                if (response.ok) {
                    const data = await response.json();
                    referenceData[table] = data;
                }
            } catch (error) {
                console.warn(`Failed to load reference data for ${table}:`, error);
                referenceData[table] = [];
            }
        }
    } catch (error) {
        console.error('Error loading reference data:', error);
    }
}

// Load page (for dashboard views)
async function loadPage(pageName) {
    currentTable = null;
    currentPageType = pageName;
    currentPage = 1;
    
    // Hide toolbar for dashboard pages
    const toolbar = document.getElementById('toolbar');
    if (toolbar) toolbar.style.display = 'none';
    
    if (pageName === 'systems-dashboard') {
        await loadSystemsDashboard();
    } else if (pageName === 'ready-to-harvest') {
        await loadReadyToHarvest();
    } else if (pageName === 'sales-dashboard') {
        await loadSalesDashboard();
    } else if (pageName === 'orders') {
        await loadOrdersPage();
    } else if (pageName === 'fulfilled-orders') {
        await loadFulfilledOrdersPage();
    } else if (pageName === 'inventory-dashboard') {
        await loadInventoryDashboard();
    } else if (pageName === 'live-data') {
        await loadLiveDataDashboard();
    } else if (pageName === 'medium-usage-dashboard') {
        await loadMediumUsageDashboard();
    } else if (pageName === 'waste-analytics') {
        await loadWasteAnalytics();
    }
}

// Load ready to harvest queue
async function loadReadyToHarvest() {
    try {
        showLoading();
        
        // Fetch all trays with their related data
        const [traysResponse, systemsResponse, seedsResponse, mediumsResponse] = await Promise.all([
            fetch(`${API_BASE_URL}/tables/trays`),
            fetch(`${API_BASE_URL}/tables/systems`),
            fetch(`${API_BASE_URL}/tables/seed_products`),
            fetch(`${API_BASE_URL}/tables/grow_mediums`)
        ]);
        
        if (!traysResponse.ok || !systemsResponse.ok || !seedsResponse.ok || !mediumsResponse.ok) {
            throw new Error('Failed to fetch data');
        }
        
        const trays = await traysResponse.json();
        const systems = await systemsResponse.json();
        const seeds = await seedsResponse.json();
        const mediums = await mediumsResponse.json();
        
        // Create lookup objects
        const systemsLookup = {};
        systems.forEach(system => {
            systemsLookup[system.system_id] = system;
        });
        
        const seedsLookup = {};
        seeds.forEach(seed => {
            seedsLookup[seed.seed_product_id] = seed;
        });
        
        const mediumsLookup = {};
        mediums.forEach(medium => {
            mediumsLookup[medium.grow_medium_id] = medium;
        });
        
        // Calculate harvest dates and sort by expected harvest date
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const harvestQueue = trays.map(tray => {
            const seed = seedsLookup[tray.seed_product_id];
            const system = systemsLookup[tray.system_id];
            const medium = mediumsLookup[tray.grow_medium_id];
            
            // Calculate expected harvest date (plant date + days to harvest)
            const plantDate = new Date(tray.tray_date);
            const daysToHarvest = seed ? (seed.harvest_days !== null && seed.harvest_days !== undefined ? seed.harvest_days : 7) : 7;
            const expectedHarvestDate = new Date(plantDate);
            expectedHarvestDate.setDate(plantDate.getDate() + daysToHarvest);
            
            // Calculate days until harvest
            const daysUntilHarvest = Math.ceil((expectedHarvestDate - today) / (1000 * 60 * 60 * 24));
            
            return {
                ...tray,
                seed,
                system,
                medium,
                expectedHarvestDate,
                daysUntilHarvest,
                isReady: daysUntilHarvest <= 0,
                isOverdue: daysUntilHarvest < -1
            };
        }).sort((a, b) => {
            // Sort by harvest date (ready items first, then by date)
            if (a.isReady && !b.isReady) return -1;
            if (!a.isReady && b.isReady) return 1;
            return new Date(a.expectedHarvestDate) - new Date(b.expectedHarvestDate);
        });
        
        // Separate ready items from upcoming items
        const readyItems = harvestQueue.filter(item => item.isReady);
        const upcomingItems = harvestQueue.filter(item => !item.isReady);
        
        // Generate HTML
        const html = createReadyToHarvestHTML(readyItems, upcomingItems);
        
        document.getElementById('tableContainer').innerHTML = html;
        
        // Update page title
        document.getElementById('pageTitle').textContent = 'Ready to Harvest';
        document.getElementById('pageSubtitle').textContent = 'Harvest queue and production planning';
        
        hideLoading();
        
    } catch (error) {
        console.error('Error loading ready to harvest:', error);
        hideLoading();
        updateStatus(`Error loading harvest queue: ${error.message}`, 'error');
    }
}

// Create ready to harvest HTML
function createReadyToHarvestHTML(readyItems, upcomingItems) {
    const readyCount = readyItems.length;
    const upcomingCount = upcomingItems.length;
    const overdueCount = readyItems.filter(item => item.isOverdue).length;
    
    return `
        <div class="ready-to-harvest-dashboard">
            <div class="page-header">
                <h1><i class="fas fa-clock"></i> Ready to Harvest</h1>
                <p>Harvest queue and production planning</p>
            </div>
            
            <!-- Summary Cards -->
            <div class="summary-cards">
                <div class="summary-card ready">
                    <div class="card-icon">
                        <i class="fas fa-check-circle"></i>
                    </div>
                    <div class="card-content">
                        <h3>${readyCount}</h3>
                        <p>Ready to Harvest</p>
                        ${overdueCount > 0 ? `<span class="overdue-badge">${overdueCount} overdue</span>` : ''}
                    </div>
                </div>
                
                <div class="summary-card upcoming">
                    <div class="card-icon">
                        <i class="fas fa-calendar-alt"></i>
                    </div>
                    <div class="card-content">
                        <h3>${upcomingCount}</h3>
                        <p>Upcoming</p>
                    </div>
                </div>
                
                <div class="summary-card total">
                    <div class="card-icon">
                        <i class="fas fa-seedling"></i>
                    </div>
                    <div class="card-content">
                        <h3>${readyCount + upcomingCount}</h3>
                        <p>Total Trays</p>
                    </div>
                </div>
            </div>
            
            <!-- Ready to Harvest Section -->
            ${readyItems.length > 0 ? `
                <div class="harvest-section">
                    <h2><i class="fas fa-check-circle"></i> Ready to Harvest (${readyCount})</h2>
                    <div class="harvest-queue">
                        ${readyItems.map(item => createHarvestItemHTML(item, true)).join('')}
                    </div>
                </div>
            ` : `
                <div class="harvest-section">
                    <h2><i class="fas fa-check-circle"></i> Ready to Harvest</h2>
                    <div class="empty-state">
                        <i class="fas fa-seedling fa-3x"></i>
                        <h3>No items ready for harvest</h3>
                        <p>All trays are still growing. Check back later!</p>
                    </div>
                </div>
            `}
            
            <!-- Upcoming Harvest Section -->
            ${upcomingItems.length > 0 ? `
                <div class="harvest-section">
                    <h2><i class="fas fa-calendar-alt"></i> Upcoming Harvest (${upcomingCount})</h2>
                    <div class="harvest-queue">
                        ${upcomingItems.map(item => createHarvestItemHTML(item, false)).join('')}
                    </div>
                </div>
            ` : `
                <div class="harvest-section">
                    <h2><i class="fas fa-calendar-alt"></i> Upcoming Harvest</h2>
                    <div class="empty-state">
                        <i class="fas fa-calendar-alt fa-3x"></i>
                        <h3>No upcoming harvests</h3>
                        <p>No trays are scheduled for future harvest.</p>
                    </div>
                </div>
            `}
        </div>
    `;
}

// Create individual harvest item HTML
function createHarvestItemHTML(item, isReady) {
    const statusClass = item.isOverdue ? 'overdue' : (isReady ? 'ready' : 'upcoming');
    const statusIcon = item.isOverdue ? 'fas fa-exclamation-triangle' : (isReady ? 'fas fa-check-circle' : 'fas fa-clock');
    const statusText = item.isOverdue ? 'Overdue' : (isReady ? 'Ready' : `${item.daysUntilHarvest} days`);
    
    const expectedDate = item.expectedHarvestDate.toLocaleDateString();
    const plantDate = new Date(item.tray_date).toLocaleDateString();
    
    return `
        <div class="harvest-item ${statusClass}" data-tray-id="${item.tray_id}" data-system-id="${item.system_id}">
            <div class="harvest-item-header">
                <div class="harvest-status">
                    <i class="${statusIcon}"></i>
                    <span class="status-text">${statusText}</span>
                </div>
                <div class="harvest-date">
                    <strong>Expected:</strong> ${expectedDate}
                </div>
            </div>
            
            <div class="harvest-item-content">
                <div class="harvest-info">
                    <div class="info-row">
                        <span class="label">Seed:</span>
                        <span class="value">${item.seed ? item.seed.name : 'Unknown'}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">System:</span>
                        <span class="value">${item.system ? item.system.name : 'Unknown'}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Medium:</span>
                        <span class="value">${item.medium ? item.medium.name : 'Unknown'}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Planted:</span>
                        <span class="value">${plantDate}</span>
                    </div>
                    ${item.seed && item.seed.yield_units_per_sqft ? `
                        <div class="info-row">
                            <span class="label">Expected Yield:</span>
                            <span class="value">${item.seed.yield_units_per_sqft} clamshells</span>
                        </div>
                    ` : ''}
                </div>
                
                <div class="harvest-actions">
                    <button class="btn btn-success" onclick="harvestTray(${item.tray_id}, ${item.system_id})">
                        <i class="fas fa-harvest"></i> Harvest
                    </button>
                    <button class="btn btn-warning" onclick="clearTray(${item.tray_id}, ${item.system_id})">
                        <i class="fas fa-trash"></i> Clear
                    </button>
                </div>
            </div>
            
            ${item.notes ? `
                <div class="harvest-notes">
                    <strong>Notes:</strong> ${item.notes}
                </div>
            ` : ''}
        </div>
    `;
}

// Load live data dashboard (placeholder)
async function loadLiveDataDashboard() {
    try {
        showLoading();
        
        // Placeholder content for now
        const html = `
            <div class="live-data-dashboard">
                <div class="page-header">
                    <h1><i class="fas fa-pulse"></i> Live Data Dashboard</h1>
                    <p>Real-time monitoring and analytics</p>
                </div>
                
                <div class="coming-soon">
                    <div class="coming-soon-content">
                        <i class="fas fa-cogs fa-3x"></i>
                        <h2>Coming Soon</h2>
                        <p>Live data dashboard is under development</p>
                        <p>This will include real-time system monitoring, sensor data, and live analytics</p>
                    </div>
                </div>
            </div>
        `;
        
        const tableContainer = document.getElementById('tableContainer');
        if (tableContainer) {
            tableContainer.innerHTML = html;
        }
        hideLoading();
    } catch (error) {
        console.error('Error loading live data dashboard:', error);
        hideLoading();
        showError('Failed to load live data dashboard');
    }
}

// Load medium usage dashboard
async function loadMediumUsageDashboard() {
    try {
        showLoading();
        updateStatus('Loading medium usage analysis...', 'loading');
        
        // Update page title
        document.getElementById('pageTitle').textContent = 'Medium Usage Analysis';
        document.getElementById('pageSubtitle').textContent = 'Breakdown of grow medium usage across systems';
        
        // Fetch data for analysis
        const [systemsResponse, traysResponse, mediumsResponse] = await Promise.all([
            fetch(`${API_BASE_URL}/tables/systems`),
            fetch(`${API_BASE_URL}/tables/trays`),
            fetch(`${API_BASE_URL}/tables/grow_mediums`)
        ]);
        
        if (!systemsResponse.ok || !traysResponse.ok || !mediumsResponse.ok) {
            throw new Error('Failed to fetch medium usage data');
        }
        
        const [systems, trays, mediums] = await Promise.all([
            systemsResponse.json(),
            traysResponse.json(),
            mediumsResponse.json()
        ]);
        
        // Create dashboard HTML
        const dashboardHTML = createMediumUsageDashboardHTML(systems, trays, mediums);
        
        // Update content area
        const tableContainer = document.getElementById('tableContainer');
        tableContainer.innerHTML = dashboardHTML;
        
        // Create the pie chart (only if there's data)
        if (trays.length > 0 && mediums.length > 0) {
            createMediumUsageChart(mediums, trays);
        } else {
            showEmptyDataMessage();
        }
        
        updateStatus('Medium usage analysis loaded', 'success');
        hideLoading();
        
    } catch (error) {
        console.error('Error loading medium usage dashboard:', error);
        hideLoading();
        showError('Failed to load medium usage analysis');
    }
}

// Create medium usage dashboard HTML
function createMediumUsageDashboardHTML(systems, trays, mediums) {
    // Check if we have data to display
    const hasData = trays.length > 0 && mediums.length > 0;
    
    // Calculate usage statistics
    const mediumUsage = hasData ? calculateMediumUsage(mediums, trays, systems) : [];
    
    return `
        <div class="medium-usage-dashboard">
            <div class="dashboard-header">
                <div class="header-content">
                    <h1><i class="fas fa-chart-pie"></i> Medium Usage Analysis</h1>
                    <p>Grow medium distribution and system utilization</p>
                </div>
            </div>
            
            <div class="dashboard-grid">
                <!-- Pie Chart Section -->
                <div class="chart-section">
                    <div class="chart-card">
                        <div class="chart-header">
                            <h3><i class="fas fa-chart-pie"></i> Medium Distribution</h3>
                            <p>Usage across all systems</p>
                        </div>
                        <div class="chart-container">
                            ${hasData ? '<canvas id="mediumUsageChart"></canvas>' : `
                                <div class="empty-state">
                                    <i class="fas fa-chart-pie fa-3x"></i>
                                    <h3>No Data Available</h3>
                                    <p>Add some grow mediums and trays to see usage analysis</p>
                                </div>
                            `}
                        </div>
                    </div>
                </div>
                
                <!-- Usage Statistics -->
                <div class="stats-section">
                    <div class="stats-card">
                        <div class="stats-header">
                            <h3><i class="fas fa-layer-group"></i> Usage Statistics</h3>
                        </div>
                        <div class="stats-grid">
                            ${hasData ? mediumUsage.map(medium => `
                                <div class="stat-item">
                                    <div class="stat-label">${medium.name}</div>
                                    <div class="stat-value">${medium.usageCount} trays</div>
                                    <div class="stat-percentage">${medium.percentage.toFixed(1)}%</div>
                                </div>
                            `).join('') : `
                                <div class="empty-stats">
                                    <i class="fas fa-info-circle"></i>
                                    <p>No usage data available</p>
                                    <small>Create systems and add trays to see statistics</small>
                                </div>
                            `}
                        </div>
                    </div>
                </div>
                
                <!-- System Breakdown -->
                <div class="systems-section">
                    <div class="systems-card">
                        <div class="systems-header">
                            <h3><i class="fas fa-server"></i> System Breakdown</h3>
                        </div>
                        <div class="systems-list">
                            ${systems.length > 0 ? systems.map(system => {
                                const systemTrays = trays.filter(tray => tray.system_id === system.system_id);
                                const systemMediums = [...new Set(systemTrays.map(tray => tray.grow_medium_id))];
                                
                                return `
                                    <div class="system-item">
                                        <div class="system-info">
                                            <h4>${system.name}</h4>
                                            <p>${systemTrays.length} active trays</p>
                                        </div>
                                        <div class="system-mediums">
                                            ${systemMediums.length > 0 ? systemMediums.map(mediumId => {
                                                const medium = mediums.find(m => m.grow_medium_id === mediumId);
                                                const mediumTrays = systemTrays.filter(tray => tray.grow_medium_id === mediumId);
                                                return medium ? `
                                                    <div class="medium-tag">
                                                        <span class="medium-name">${medium.name}</span>
                                                        <span class="medium-count">${mediumTrays.length}</span>
                                                    </div>
                                                ` : '';
                                            }).join('') : '<span class="no-mediums">No mediums in use</span>'}
                                        </div>
                                    </div>
                                `;
                            }).join('') : `
                                <div class="empty-systems">
                                    <i class="fas fa-server"></i>
                                    <h4>No Systems Found</h4>
                                    <p>Create your first system to get started</p>
                                    <a href="#" data-page="systems-dashboard" class="btn btn-primary">
                                        <i class="fas fa-plus"></i> Create System
                                    </a>
                                </div>
                            `}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Show empty data message in chart container
function showEmptyDataMessage() {
    const chartContainer = document.getElementById('mediumUsageChart');
    if (chartContainer) {
        chartContainer.innerHTML = `
            <div class="empty-chart">
                <i class="fas fa-chart-pie fa-4x"></i>
                <h3>No Data to Display</h3>
                <p>Add grow mediums and trays to see the pie chart</p>
            </div>
        `;
    }
}

// Calculate medium usage statistics
function calculateMediumUsage(mediums, trays, systems) {
    const mediumUsage = mediums.map(medium => {
        const usageCount = trays.filter(tray => tray.grow_medium_id === medium.grow_medium_id).length;
        return {
            name: medium.name,
            usageCount: usageCount,
            percentage: trays.length > 0 ? (usageCount / trays.length) * 100 : 0
        };
    });
    
    return mediumUsage.sort((a, b) => b.usageCount - a.usageCount);
}

// Create the pie chart
function createMediumUsageChart(mediums, trays) {
    const ctx = document.getElementById('mediumUsageChart').getContext('2d');
    
    // Calculate data for chart
    const mediumData = mediums.map(medium => {
        const usageCount = trays.filter(tray => tray.grow_medium_id === medium.grow_medium_id).length;
        return {
            label: medium.name,
            count: usageCount
        };
    }).filter(item => item.count > 0);
    
    // Generate colors
    const colors = [
        '#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6',
        '#06b6d4', '#84cc16', '#f97316', '#ec4899', '#6366f1'
    ];
    
    new Chart(ctx, {
        type: 'pie',
        data: {
            labels: mediumData.map(item => item.label),
            datasets: [{
                data: mediumData.map(item => item.count),
                backgroundColor: colors.slice(0, mediumData.length),
                borderColor: '#1e293b',
                borderWidth: 2,
                hoverBorderWidth: 3,
                hoverBorderColor: '#22c55e'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#e5e7eb',
                        font: {
                            size: 12
                        },
                        padding: 20,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    backgroundColor: '#1e293b',
                    titleColor: '#f1f5f9',
                    bodyColor: '#e5e7eb',
                    borderColor: '#374151',
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return `${context.label}: ${context.parsed} trays (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

// Load waste analytics dashboard
async function loadWasteAnalytics() {
    // Prevent multiple simultaneous loads
    if (window.wasteAnalyticsLoading) {
        console.log('Waste analytics already loading, skipping...');
        return;
    }
    
    let timeoutId;
    try {
        window.wasteAnalyticsLoading = true;
        showLoading();
        updateStatus('Loading waste analytics...', 'loading');
        
        // Add timeout to prevent infinite loading
        timeoutId = setTimeout(() => {
            if (window.wasteAnalyticsLoading) {
                console.error('Waste analytics loading timeout');
                hideLoading();
                showError('Loading timeout - please try again');
                window.wasteAnalyticsLoading = false;
            }
        }, 10000); // 10 second timeout
        
        // Update page title
        document.getElementById('pageTitle').textContent = 'Waste Analytics';
        document.getElementById('pageSubtitle').textContent = 'Track expired products and waste management';
        
        // Fetch waste data and seed products
        const [wasteResponse, seedsResponse] = await Promise.all([
            fetch(`${API_BASE_URL}/tables/waste`),
            fetch(`${API_BASE_URL}/tables/seed_products`)
        ]);
        
        if (!wasteResponse.ok || !seedsResponse.ok) {
            throw new Error(`HTTP error! status: ${wasteResponse.status}`);
        }
        
        const [wasteData, seedsData] = await Promise.all([
            wasteResponse.json(),
            seedsResponse.json()
        ]);
        
        console.log('Waste data loaded:', wasteData);
        console.log('Seeds data loaded:', seedsData);
        
        // Create waste analytics HTML
        const html = createWasteAnalyticsHTML(wasteData, seedsData);
        
        console.log('Generated HTML length:', html.length);
        
        const tableContainer = document.getElementById('tableContainer');
        if (!tableContainer) {
            console.error('Table container element not found');
            throw new Error('Table container element not found');
        }
        
        console.log('Table container found, setting innerHTML');
        tableContainer.innerHTML = html;
        console.log('HTML created and inserted successfully');
        
        // Debug: Log a portion of the generated HTML to see what's actually being created
        console.log('Generated HTML preview:', html.substring(0, 1000));
        
        // Debug: Check if the wasteByPlantChart element exists after HTML insertion
        setTimeout(() => {
            const plantChartElement = document.getElementById('wasteByPlantChart');
            console.log('wasteByPlantChart element found after insertion:', !!plantChartElement);
            if (plantChartElement) {
                console.log('wasteByPlantChart parent element:', plantChartElement.parentElement);
            }
        }, 100);
        
        // Create the charts if there's data
        try {
            console.log('Waste data length:', wasteData.length);
            console.log('Seeds data length:', seedsData.length);
            if (wasteData.length > 0) {
        console.log('Creating charts with data');
        createWasteByReasonChart(wasteData);
        createWasteByPlantChart(wasteData, seedsData);
            } else {
                console.log('No data, showing empty charts');
                showEmptyWasteChart();
                showEmptyWasteByPlantChart();
            }
        } catch (chartError) {
            console.error('Error creating charts:', chartError);
            showEmptyWasteChart();
            showEmptyWasteByPlantChart();
        }
        
        updateStatus('Waste analytics loaded', 'success');
        hideLoading();
        console.log('Waste analytics loading completed successfully');
        
    } catch (error) {
        console.error('Error loading waste analytics:', error);
        hideLoading();
        showError('Failed to load waste analytics');
    } finally {
        clearTimeout(timeoutId);
        window.wasteAnalyticsLoading = false;
    }
}

// Create waste analytics HTML
function createWasteAnalyticsHTML(wasteData, seedsData) {
    // Calculate waste statistics
    const totalWaste = wasteData.length;
    const totalLoss = wasteData.reduce((sum, item) => sum + parseFloat(item.total_loss_usd || 0), 0);
    const totalQuantity = wasteData.reduce((sum, item) => sum + parseFloat(item.quantity_wasted || 0), 0);
    
    // Group by reason
    const wasteByReason = wasteData.reduce((acc, item) => {
        const reason = item.reason || 'Unknown';
        if (!acc[reason]) {
            acc[reason] = { count: 0, loss: 0, quantity: 0 };
        }
        acc[reason].count++;
        acc[reason].loss += parseFloat(item.total_loss_usd || 0);
        acc[reason].quantity += parseFloat(item.quantity_wasted || 0);
        return acc;
    }, {});
    
    return `
        <div class="waste-analytics-dashboard">
            <div class="dashboard-header">
                <div class="header-content">
                    <h1><i class="fas fa-trash"></i> Waste Analytics</h1>
                    <p>Track expired products and waste management</p>
                </div>
                <div class="header-actions">
                    <button class="btn btn-danger" onclick="clearAllWaste()">
                        <i class="fas fa-trash-alt"></i> Clear All Waste
                    </button>
                </div>
            </div>
            
            <div class="waste-dashboard-grid">
                <!-- Summary Cards Row -->
                <div class="summary-cards-row">
                    <div class="summary-card">
                        <div class="card-icon">
                            <i class="fas fa-boxes"></i>
                        </div>
                        <div class="card-content">
                            <h3>${totalWaste}</h3>
                            <p>Total Waste Items</p>
                        </div>
                    </div>
                    <div class="summary-card">
                        <div class="card-icon">
                            <i class="fas fa-dollar-sign"></i>
                        </div>
                        <div class="card-content">
                            <h3>$${totalLoss.toFixed(2)}</h3>
                            <p>Total Financial Loss</p>
                        </div>
                    </div>
                    <div class="summary-card">
                        <div class="card-icon">
                            <i class="fas fa-weight"></i>
                        </div>
                        <div class="card-content">
                            <h3>${totalQuantity.toFixed(1)} oz</h3>
                            <p>Total Quantity Wasted</p>
                        </div>
                    </div>
                </div>
                
                <!-- Charts Row -->
                <div class="charts-row">
                    <!-- Waste by Reason Chart -->
                    <div class="chart-section">
                        <div class="chart-card">
                            <div class="chart-header">
                                <h3><i class="fas fa-chart-pie"></i> Waste by Reason</h3>
                                <p>Breakdown of waste causes</p>
                            </div>
                            <div class="chart-container">
                                <canvas id="wasteByReasonChart"></canvas>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Waste by Plant Chart -->
                    <div class="chart-section">
                        <div class="chart-card">
                            <div class="chart-header">
                                <h3><i class="fas fa-seedling"></i> Waste by Plant</h3>
                                <p>Breakdown by plant type</p>
                            </div>
                            <div class="chart-container">
                                <canvas id="wasteByPlantChart"></canvas>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Waste Table (Full Width) -->
                <div class="table-section">
                    <div class="table-card">
                        <div class="table-header">
                            <h3><i class="fas fa-table"></i> Waste History</h3>
                            <p>Detailed waste tracking records</p>
                        </div>
                        <div class="table-container">
                            ${createWasteTable(wasteData)}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Create waste table
function createWasteTable(wasteData) {
    if (wasteData.length === 0) {
        return `
            <div class="empty-state">
                <i class="fas fa-trash fa-3x"></i>
                <h3>No Waste Records</h3>
                <p>No expired products have been tracked yet</p>
            </div>
        `;
    }
    
    return `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Product</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Total Loss</th>
                    <th>Harvest Date</th>
                    <th>Expiry Date</th>
                    <th>Waste Date</th>
                    <th>Reason</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${wasteData.map(item => `
                    <tr>
                        <td>${item.product_name}</td>
                        <td>${item.quantity_wasted}</td>
                        <td>$${parseFloat(item.unit_price_usd).toFixed(2)}</td>
                        <td>$${parseFloat(item.total_loss_usd).toFixed(2)}</td>
                        <td>${new Date(item.harvest_date).toLocaleDateString()}</td>
                        <td>${new Date(item.expiry_date).toLocaleDateString()}</td>
                        <td>${new Date(item.waste_date).toLocaleDateString()}</td>
                        <td><span class="reason-badge reason-${(item.reason || 'unknown').toLowerCase().replace(/\s+/g, '-')}">${item.reason || 'Unknown'}</span></td>
                        <td>
                            <button class="btn btn-sm btn-danger" onclick="deleteWasteItem(${item.waste_id})">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// Delete waste item
async function deleteWasteItem(wasteId) {
    if (!confirm('Are you sure you want to delete this waste record?')) {
        return;
    }
    
    try {
        showLoading();
        
        const response = await fetch(`${API_BASE_URL}/tables/waste/${wasteId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        // Reload the waste analytics page
        await loadWasteAnalytics();
        updateStatus('Waste record deleted', 'success');
        
    } catch (error) {
        console.error('Error deleting waste item:', error);
        showError('Failed to delete waste record');
    } finally {
        hideLoading();
    }
}

// Clear all waste
async function clearAllWaste() {
    if (!confirm('Are you sure you want to clear ALL waste records? This action cannot be undone.')) {
        return;
    }
    
    try {
        showLoading();
        
        // Get all waste items
        const response = await fetch(`${API_BASE_URL}/tables/waste`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const wasteData = await response.json();
        
        // Delete each waste item
        for (const item of wasteData) {
            const deleteResponse = await fetch(`${API_BASE_URL}/tables/waste/${item.waste_id}`, {
                method: 'DELETE'
            });
            
            if (!deleteResponse.ok) {
                throw new Error(`Failed to delete waste item ${item.waste_id}`);
            }
        }
        
        // Reload the waste analytics page
        await loadWasteAnalytics();
        updateStatus('All waste records cleared', 'success');
        
    } catch (error) {
        console.error('Error clearing waste:', error);
        showError('Failed to clear waste records');
    } finally {
        hideLoading();
    }
}

// Create waste by reason chart
function createWasteByReasonChart(wasteData) {
    const ctx = document.getElementById('wasteByReasonChart');
    if (!ctx) {
        console.error('Chart canvas element not found');
        return;
    }
    
    if (typeof Chart === 'undefined') {
        console.error('Chart.js not loaded');
        showEmptyWasteChart();
        return;
    }
    
    // Group waste by reason
    const wasteByReason = wasteData.reduce((acc, item) => {
        const reason = item.reason || 'Unknown';
        if (!acc[reason]) {
            acc[reason] = { count: 0, loss: 0 };
        }
        acc[reason].count++;
        acc[reason].loss += parseFloat(item.total_loss_usd || 0);
        return acc;
    }, {});
    
    // Prepare chart data
    const labels = Object.keys(wasteByReason);
    const counts = labels.map(reason => wasteByReason[reason].count);
    const losses = labels.map(reason => wasteByReason[reason].loss);
    
    // Generate colors
    const colors = [
        '#ef4444', '#f97316', '#eab308', '#22c55e', 
        '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'
    ];
    
    try {
        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: counts,
                    backgroundColor: colors.slice(0, labels.length),
                    borderColor: '#1e293b',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#e5e7eb',
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        backgroundColor: '#1e293b',
                        titleColor: '#f1f5f9',
                        bodyColor: '#e5e7eb',
                        borderColor: '#374151',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((context.parsed / total) * 100).toFixed(1);
                                const loss = wasteByReason[context.label].loss;
                                return `${context.label}: ${context.parsed} items (${percentage}%) - $${loss.toFixed(2)} loss`;
                            }
                        }
                    }
                }
            }
        });
    } catch (chartError) {
        console.error('Error creating Chart.js instance:', chartError);
        showEmptyWasteChart();
    }
}

// Show empty waste chart
function showEmptyWasteChart() {
    console.log('showEmptyWasteChart called');
    const chartContainer = document.getElementById('wasteByReasonChart');
    if (chartContainer) {
        console.log('Chart container found, setting empty state');
        chartContainer.innerHTML = `
            <div class="empty-chart">
                <i class="fas fa-chart-pie fa-4x"></i>
                <h3>No Waste Data</h3>
                <p>No waste records to display yet</p>
            </div>
        `;
    } else {
        console.error('Chart container not found');
    }
}

// Create waste by plant chart
function createWasteByPlantChart(wasteData, seedsData) {
    const ctx = document.getElementById('wasteByPlantChart');
    if (!ctx) {
        console.error('Waste by plant chart canvas element not found');
        return;
    }
    
    if (typeof Chart === 'undefined') {
        console.error('Chart.js not loaded');
        showEmptyWasteByPlantChart();
        return;
    }
    
    // Create a map of seed_product_id to seed data for quick lookup
    const seedMap = {};
    seedsData.forEach(seed => {
        seedMap[seed.seed_product_id] = seed;
    });
    
    // Group waste by plant type (seed_type)
    const wasteByPlant = wasteData.reduce((acc, item) => {
        const seed = seedMap[item.seed_product_id];
        const plantType = seed ? seed.seed_type : 'Unknown Plant';
        
        if (!acc[plantType]) {
            acc[plantType] = { count: 0, loss: 0, quantity: 0 };
        }
        acc[plantType].count++;
        acc[plantType].loss += parseFloat(item.total_loss_usd || 0);
        acc[plantType].quantity += parseFloat(item.quantity_wasted || 0);
        return acc;
    }, {});
    
    // Prepare chart data
    const labels = Object.keys(wasteByPlant);
    const counts = labels.map(plantType => wasteByPlant[plantType].count);
    
    // Generate colors for plants (different from reason colors)
    const plantColors = [
        '#10b981', '#059669', '#047857', '#065f46', 
        '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5'
    ];
    
    try {
        // Clear any existing chart
        if (window.wasteByPlantChartInstance) {
            window.wasteByPlantChartInstance.destroy();
        }
        
        window.wasteByPlantChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: counts,
                    backgroundColor: plantColors.slice(0, labels.length),
                    borderColor: '#1e293b',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#e5e7eb',
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        backgroundColor: '#1e293b',
                        titleColor: '#f1f5f9',
                        bodyColor: '#e5e7eb',
                        borderColor: '#374151',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((context.parsed / total) * 100).toFixed(1);
                                const loss = wasteByPlant[context.label].loss;
                                const quantity = wasteByPlant[context.label].quantity;
                                return `${context.label}: ${context.parsed} items (${percentage}%) - $${loss.toFixed(2)} loss - ${quantity.toFixed(1)} oz`;
                            }
                        }
                    }
                }
            }
        });
    } catch (chartError) {
        console.error('Error creating waste by plant chart:', chartError);
        showEmptyWasteByPlantChart();
    }
}

// Show empty waste by plant chart
function showEmptyWasteByPlantChart() {
    console.log('showEmptyWasteByPlantChart called');
    const chartContainer = document.getElementById('wasteByPlantChart');
    if (chartContainer) {
        console.log('Waste by plant chart container found, setting empty state');
        chartContainer.innerHTML = `
            <div class="empty-chart">
                <i class="fas fa-seedling fa-4x"></i>
                <h3>No Plant Data</h3>
                <p>No plant waste data to display yet</p>
            </div>
        `;
    } else {
        console.error('Waste by plant chart container not found');
    }
}

// Check for expired products and move them to waste
async function checkAndMoveExpiredProducts(sellableProducts) {
    const today = new Date().toISOString().split('T')[0];
    
    console.log('Checking for expired products...');
    console.log('Today:', today);
    console.log('Sellable products:', sellableProducts.length);
    
    // Find expired products
    const expiredProducts = sellableProducts.filter(product => {
        const isExpired = product.expiry_date && product.expiry_date <= today && product.quantity_available > 0;
        if (isExpired) {
            console.log(`Product ${product.product_name} expired: ${product.expiry_date} <= ${today}`);
        } else {
            console.log(`Product ${product.product_name} not expired: ${product.expiry_date} > ${today}`);
        }
        return isExpired;
    });
    
    if (expiredProducts.length === 0) {
        console.log('No expired products found');
        return; // No expired products
    }
    
    console.log(`Found ${expiredProducts.length} expired products, moving to waste...`);
    
    // Move each expired product to waste
    for (const product of expiredProducts) {
        try {
            // Create waste record
            const wasteData = {
                sellable_product_id: product.sellable_product_id,
                seed_product_id: product.seed_product_id,
                product_name: product.product_name,
                packaging_type: product.packaging_type,
                quantity_wasted: product.quantity_available,
                unit_price_usd: product.unit_price_usd,
                total_loss_usd: product.quantity_available * product.unit_price_usd,
                harvest_date: product.harvest_date,
                expiry_date: product.expiry_date,
                waste_date: today,
                reason: 'Expired',
                notes: 'Automatically moved to waste due to expiration'
            };
            
            // Add to waste table
            const wasteResponse = await fetch(`${API_BASE_URL}/tables/waste`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(wasteData)
            });
            
            if (!wasteResponse.ok) {
                console.error(`Failed to add waste record for product ${product.sellable_product_id}`);
                continue;
            }
            
            // Delete from sellable products
            const deleteResponse = await fetch(`${API_BASE_URL}/tables/sellable_products/${product.sellable_product_id}`, {
                method: 'DELETE'
            });
            
            if (!deleteResponse.ok) {
                console.error(`Failed to delete expired product ${product.sellable_product_id}`);
            }
            
        } catch (error) {
            console.error(`Error processing expired product ${product.sellable_product_id}:`, error);
        }
    }
    
    if (expiredProducts.length > 0) {
        console.log(`Successfully moved ${expiredProducts.length} expired products to waste`);
    }
}

// Load systems dashboard
async function loadSystemsDashboard() {
    try {
        showLoading();
        updateStatus('Loading systems...', 'loading');
        
        // Update page title
        document.getElementById('pageTitle').textContent = 'Systems Dashboard';
        document.getElementById('pageSubtitle').textContent = 'Manage your growing systems and trays';
        
        // Fetch systems data
        const response = await fetch(`${API_BASE_URL}/tables/systems`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const systems = await response.json();
        
        // Create dashboard HTML
        const dashboardHTML = createSystemsDashboardHTML(systems);
        
        // Update content area
        const tableContainer = document.getElementById('tableContainer');
        tableContainer.innerHTML = dashboardHTML;
        
        // Setup dashboard event listeners
        setupSystemsDashboardListeners();
        
        updateStatus('Systems dashboard loaded', 'success');
        
    } catch (error) {
        console.error('Error loading systems dashboard:', error);
        updateStatus(`Error loading systems: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

// Create systems dashboard HTML
function createSystemsDashboardHTML(systems) {
    let html = `
        <div class="systems-dashboard">
            <div class="dashboard-header">
                <h2>Growing Systems</h2>
                <p>Click on a system to view its trays, or add a new system</p>
            </div>
            <div class="systems-grid">
    `;
    
    // Add existing systems
    systems.forEach(system => {
        const trayArea = (system.tray_width_inches * system.tray_length_inches) / 144; // Convert to sq ft
        html += `
            <div class="system-card" data-system-id="${system.system_id}">
                <div class="system-header">
                    <h3>${system.name}</h3>
                    <div class="system-stats">
                        <span class="stat">
                            <i class="fas fa-box"></i>
                            ${system.tray_capacity} trays
                        </span>
                        <span class="stat">
                            <i class="fas fa-ruler"></i>
                            ${system.tray_width_inches}" × ${system.tray_length_inches}"
                        </span>
                        <span class="stat">
                            <i class="fas fa-calculator"></i>
                            ${trayArea.toFixed(2)} sq ft each
                        </span>
                    </div>
                </div>
                <div class="system-actions">
                    <button class="btn btn-primary" onclick="viewSystemTrays(${system.system_id})">
                        <i class="fas fa-eye"></i> View Trays
                    </button>
                    <button class="btn btn-secondary" onclick="editSystem(${system.system_id})">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                </div>
            </div>
        `;
    });
    
    // Add new system card
    html += `
                <div class="system-card add-system-card" onclick="openAddSystemModal()">
                    <div class="add-system-content">
                        <i class="fas fa-plus"></i>
                        <h3>Add New System</h3>
                        <p>Create a new growing system</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    return html;
}

// Setup systems dashboard event listeners
function setupSystemsDashboardListeners() {
    // Event listeners for system cards and buttons are handled by onclick attributes
}

// Open add system modal
function openAddSystemModal() {
    currentTable = 'systems';
    document.getElementById('modalTitle').textContent = 'Add New System';
    generateForm();
    document.getElementById('addModal').classList.add('show');
}

// Edit system
function editSystem(systemId) {
    // Find the system data
    const systems = referenceData.systems || [];
    const system = systems.find(s => s.system_id == systemId);
    
    if (system) {
        currentTable = 'systems';
        editingItem = system;
        document.getElementById('modalTitle').textContent = 'Edit System';
        generateForm(system);
        document.getElementById('addModal').classList.add('show');
    }
}

// View system trays
async function viewSystemTrays(systemId) {
    try {
        showLoading();
        updateStatus('Loading system trays...', 'loading');
        
        // Fetch system data
        const systemResponse = await fetch(`${API_BASE_URL}/tables/systems`);
        if (!systemResponse.ok) {
            throw new Error(`HTTP error! status: ${systemResponse.status}`);
        }
        const systems = await systemResponse.json();
        const system = systems.find(s => s.system_id == systemId);
        
        if (!system) {
            throw new Error('System not found');
        }
        
        // Fetch trays for this system
        const traysResponse = await fetch(`${API_BASE_URL}/tables/trays`);
        if (!traysResponse.ok) {
            throw new Error(`HTTP error! status: ${traysResponse.status}`);
        }
        const allTrays = await traysResponse.json();
        
        const systemTrays = allTrays.filter(tray => tray.system_id == systemId);
        
        // Set page type to indicate we're in a system view
        currentPageType = 'system-trays';
        
        // Update page title
        document.getElementById('pageTitle').textContent = `${system.name} - Trays`;
        document.getElementById('pageSubtitle').textContent = `${system.tray_capacity} tray slots`;
        
        // Create tray grid HTML
        const trayGridHTML = createTrayGridHTML(system, systemTrays);
        
        // Update content area
        const tableContainer = document.getElementById('tableContainer');
        tableContainer.innerHTML = trayGridHTML;
        
        // Setup tray grid event listeners
        setupTrayGridListeners();
        
        updateStatus('System trays loaded', 'success');
        
    } catch (error) {
        console.error('Error loading system trays:', error);
        updateStatus(`Error loading trays: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

// Create tray grid HTML
function createTrayGridHTML(system, trays) {
    const trayArea = (system.tray_width_inches * system.tray_length_inches) / 144; // Convert to sq ft
    
    let html = `
        <div class="tray-grid-container">
            <div class="tray-grid-header">
                <div class="header-left">
                    <button class="btn btn-secondary" onclick="loadSystemsDashboard()">
                        <i class="fas fa-arrow-left"></i> Back to Systems
                    </button>
                    <h2>${system.name}</h2>
                </div>
                <div class="header-right">
                    <div class="system-info">
                        <span class="info-item">
                            <i class="fas fa-ruler"></i>
                            ${system.tray_width_inches}" × ${system.tray_length_inches}" (${trayArea.toFixed(2)} sq ft)
                        </span>
                        <span class="info-item">
                            <i class="fas fa-box"></i>
                            ${system.tray_capacity} total slots
                        </span>
                    </div>
                </div>
            </div>
            
            <div class="tray-grid">
    `;
    
    // Create tray slots
    for (let i = 1; i <= system.tray_capacity; i++) {
        const tray = trays.find(t => t.tray_slot === i);
        const isEmpty = !tray;
        
        html += `
            <div class="tray-slot ${isEmpty ? 'empty' : 'filled'}" data-slot="${i}" onclick="handleTrayClick(${i}, ${system.system_id}, ${isEmpty})">
                <div class="tray-number">${i}</div>
        `;
        
        if (tray) {
            // Look up seed name from reference data
            const seed = referenceData.seed_products?.find(s => s.seed_product_id == tray.seed_product_id);
            const seedName = seed ? seed.name : 'Unknown Seed';
            
            // Calculate progress
            const startDate = new Date(tray.tray_date);
            const harvestDays = seed ? (seed.harvest_days !== null && seed.harvest_days !== undefined ? seed.harvest_days : 7) : 7; // Use seed's harvest days or default 7
            const targetDate = new Date(startDate.getTime() + (harvestDays * 24 * 60 * 60 * 1000));
            const now = new Date();
            const totalTime = targetDate.getTime() - startDate.getTime();
            const elapsedTime = now.getTime() - startDate.getTime();
            const progress = Math.min(Math.max((elapsedTime / totalTime) * 100, 0), 100);
            
            html += `
                <div class="tray-content">
                    <div class="seed-info">
                        <strong>${seedName}</strong>
                    </div>
                    <div class="progress-container">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${progress}%"></div>
                        </div>
                        <div class="progress-text">${Math.round(progress)}%</div>
                    </div>
                    <div class="tray-dates">
                        <div class="date-item">
                            <i class="fas fa-seedling"></i>
                            <span>Planted: ${new Date(tray.tray_date).toLocaleDateString()}</span>
                        </div>
                        <div class="date-item">
                            <i class="fas fa-calendar-check"></i>
                            <span>Harvest: ${targetDate.toLocaleDateString()}</span>
                        </div>
                    </div>
                    <div class="tray-actions">
                        <button class="btn btn-sm btn-primary" onclick="event.stopPropagation(); editTray(${tray.tray_id}, ${system.system_id})" title="Edit Tray">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-warning" onclick="event.stopPropagation(); harvestTray(${tray.tray_id}, ${system.system_id})" title="Harvest">
                            <i class="fas fa-cut"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="event.stopPropagation(); clearTray(${tray.tray_id}, ${system.system_id})" title="Clear Tray">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        } else {
            html += `
                <div class="tray-content empty-content">
                    <i class="fas fa-plus"></i>
                    <span>Click to add seed</span>
                </div>
            `;
        }
        
        html += `</div>`;
    }
    
    html += `
            </div>
        </div>
    `;
    
    return html;
}

// Setup tray grid event listeners
function setupTrayGridListeners() {
    // Event listeners are handled by onclick attributes
}

// Handle tray click
function handleTrayClick(slot, systemId, isEmpty) {
    if (isEmpty) {
        openTraySeedModal(slot, systemId);
    } else {
        // Open tray management modal for existing tray
        openTrayManagementModal(slot, systemId);
    }
}

// Open tray seed selection modal
async function openTraySeedModal(slot, systemId) {
    try {
        showLoading();
        
        // Fetch system data, available seeds, and seed-medium compatibility
        const [systemResponse, seedsResponse, compatibilityResponse] = await Promise.all([
            fetch(`${API_BASE_URL}/tables/systems`),
            fetch(`${API_BASE_URL}/tables/seed_products`),
            fetch(`${API_BASE_URL}/tables/seed_product_mediums`)
        ]);
        
        if (!systemResponse.ok || !seedsResponse.ok || !compatibilityResponse.ok) {
            throw new Error('Failed to fetch data for tray setup');
        }
        
        const [systems, seeds, compatibilityData] = await Promise.all([
            systemResponse.json(),
            seedsResponse.json(),
            compatibilityResponse.json()
        ]);
        
        // Group compatibility data by seed_product_id
        const seedCompatibility = {};
        compatibilityData.forEach(compat => {
            if (!seedCompatibility[compat.seed_product_id]) {
                seedCompatibility[compat.seed_product_id] = [];
            }
            seedCompatibility[compat.seed_product_id].push(compat.grow_medium_id);
        });
        
        // Add compatible_mediums field to each seed
        seeds.forEach(seed => {
            seed.compatible_mediums = seedCompatibility[seed.seed_product_id] || [];
        });
        
        const system = systems.find(s => s.system_id == systemId);
        if (!system) {
            throw new Error('System not found');
        }
        
        // Get supported mediums for this system
        const supportedMediums = system.supported_mediums || [];
        
        // Filter seeds that are compatible with the system's supported mediums
        const compatibleSeeds = seeds.filter(seed => {
            if (!seed.compatible_mediums || seed.compatible_mediums.length === 0) {
                return true; // If no compatibility specified, allow all
            }
            // Check if any of the seed's compatible mediums match the system's supported mediums
            // Convert both to strings for comparison to handle type mismatches
            return seed.compatible_mediums.some(mediumId => 
                supportedMediums.includes(String(mediumId)) || supportedMediums.includes(Number(mediumId))
            );
        });
        
        // Create the modal HTML
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.querySelector('.modal-body');
        
        modalTitle.textContent = `${system.name}: Tray Slot ${slot}`;
        
        // Create grow medium selection
        let mediumSelectionHTML = '';
        if (supportedMediums.length === 1) {
            // Auto-select if only one medium
            const medium = referenceData.grow_mediums?.find(m => m.grow_medium_id == supportedMediums[0]);
            mediumSelectionHTML = `
                <div class="form-group">
                    <label for="grow_medium_display">Grow Medium</label>
                    <input type="text" id="grow_medium_display" value="${medium ? medium.name : `Medium ${supportedMediums[0]}`}" readonly class="form-control">
                    <input type="hidden" id="grow_medium_id" name="grow_medium_id" value="${supportedMediums[0]}">
                </div>
            `;
        } else {
            // Dropdown if multiple mediums - will be filtered by seed selection
            mediumSelectionHTML = `
                <div class="form-group">
                    <label for="grow_medium_id">Grow Medium</label>
                    <select id="grow_medium_id" name="grow_medium_id" class="form-control" required>
                        <option value="">Select a seed first</option>
                    </select>
                </div>
            `;
        }
        
        modalBody.innerHTML = `
            <form id="traySeedForm" onsubmit="event.preventDefault(); saveItem().catch(console.error);">
                <div class="form-group">
                    <label for="seed_product_id">Seed Product</label>
                    <select id="seed_product_id" name="seed_product_id" class="form-control" required>
                        <option value="">Select a seed product</option>
                        ${compatibleSeeds.map(seed => `<option value="${seed.seed_product_id}">${seed.name}</option>`).join('')}
                    </select>
                </div>
                ${mediumSelectionHTML}
                <div class="form-group">
                    <label for="tray_date">Plant Date</label>
                    <input type="date" id="tray_date" name="tray_date" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="notes">Notes</label>
                    <textarea id="notes" name="notes" class="form-control" rows="3" placeholder="Optional notes about this tray"></textarea>
                </div>
            </form>
        `;
        
        // Update the Save button to reference the correct form
        const saveButton = document.querySelector('.modal-footer button[type="submit"]');
        if (saveButton) {
            saveButton.setAttribute('form', 'traySeedForm');
        }
        
        // Set default date to today
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('tray_date').value = today;
        
        // Store the slot and system for saving
        window.currentTraySlot = slot;
        window.currentSystemId = systemId;
        
        // Open the modal
        document.getElementById('addModal').classList.add('show');
        
        // Store data for event listener access
        window.currentModalSeeds = seeds;
        window.currentModalSupportedMediums = supportedMediums;
        
        // Add event listener for seed selection to filter mediums
        if (supportedMediums.length > 1) {
            const seedSelect = document.getElementById('seed_product_id');
            const mediumSelect = document.getElementById('grow_medium_id');
            
            // Remove any existing event listeners to prevent duplicates
            seedSelect.removeEventListener('change', window.seedSelectHandler);
            
            // Create the event handler function
            window.seedSelectHandler = function() {
                const selectedSeedId = this.value;
                
                if (!selectedSeedId) {
                    // Clear medium options if no seed selected
                    mediumSelect.innerHTML = '<option value="">Select a seed first</option>';
                    return;
                }
                
                // Find the selected seed using the stored data
                const selectedSeed = window.currentModalSeeds.find(seed => seed.seed_product_id == selectedSeedId);
                if (!selectedSeed) return;
                
                // Get seed's compatible mediums
                const seedCompatibleMediums = selectedSeed.compatible_mediums || [];
                
                // Filter system's supported mediums by seed's compatible mediums
                const availableMediums = window.currentModalSupportedMediums.filter(mediumId => {
                    // If seed has no compatibility specified (no data in seed_product_mediums table), 
                    // allow all system mediums (fallback behavior)
                    if (seedCompatibleMediums.length === 0) {
                        return true;
                    }
                    // Otherwise, only allow mediums that are both system-supported AND seed-compatible
                    // Convert both to strings for comparison to handle type mismatches
                    return seedCompatibleMediums.includes(String(mediumId)) || seedCompatibleMediums.includes(Number(mediumId));
                });
                
                // Update medium dropdown options
                mediumSelect.innerHTML = '<option value="">Select a grow medium</option>';
                availableMediums.forEach(mediumId => {
                    const medium = referenceData.grow_mediums?.find(m => m.grow_medium_id == mediumId);
                    const option = document.createElement('option');
                    option.value = mediumId;
                    option.textContent = medium ? medium.name : `Medium ${mediumId}`;
                    mediumSelect.appendChild(option);
                });
                
                // If only one medium available, auto-select it
                if (availableMediums.length === 1) {
                    mediumSelect.value = availableMediums[0];
                }
            };
            
            // Add the event listener
            seedSelect.addEventListener('change', window.seedSelectHandler);
        }
        
        hideLoading();
        
    } catch (error) {
        console.error('Error opening tray seed modal:', error);
        hideLoading();
        showError('Failed to load tray setup form');
    }
}


// Open tray management modal for existing trays
async function openTrayManagementModal(slot, systemId) {
    try {
        // Fetch system and tray data
        const [systemResponse, traysResponse] = await Promise.all([
            fetch(`${API_BASE_URL}/tables/systems`),
            fetch(`${API_BASE_URL}/tables/trays`)
        ]);
        
        if (!systemResponse.ok || !traysResponse.ok) {
            throw new Error('Failed to fetch data for tray management');
        }
        
        const [systems, trays] = await Promise.all([
            systemResponse.json(),
            traysResponse.json()
        ]);
        
        const system = systems.find(s => s.system_id == systemId);
        const tray = trays.find(t => t.system_id == systemId && t.tray_slot == slot);
        
        if (!system || !tray) {
            throw new Error('System or tray not found');
        }
        
        // Create the modal HTML
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.querySelector('.modal-body');
        
        modalTitle.textContent = `Manage Tray Slot ${slot}`;
        
        // Look up seed and medium names
        const seed = referenceData.seed_products?.find(s => s.seed_product_id == tray.seed_product_id);
        const medium = referenceData.grow_mediums?.find(m => m.grow_medium_id == tray.grow_medium_id);
        const seedName = seed ? seed.name : 'Unknown Seed';
        const mediumName = medium ? medium.name : 'Unknown Medium';
        
        
        modalBody.innerHTML = `
            <form id="trayManagementForm" onsubmit="event.preventDefault(); saveItem().catch(console.error);">
                <div class="form-group">
                    <label for="system_name_mgmt">System</label>
                    <input type="text" id="system_name_mgmt" value="${system.name}" readonly class="form-control">
                </div>
                <div class="form-group">
                    <label for="tray_slot_mgmt">Tray Slot</label>
                    <input type="text" id="tray_slot_mgmt" value="${slot}" readonly class="form-control">
                </div>
                <div class="form-group">
                    <label for="current_seed">Current Seed</label>
                    <input type="text" id="current_seed" value="${seedName}" readonly class="form-control">
                </div>
                <div class="form-group">
                    <label for="grow_medium_mgmt">Grow Medium</label>
                    <input type="text" id="grow_medium_mgmt" value="${mediumName}" readonly class="form-control">
                </div>
                <div class="form-group">
                    <label for="tray_date_mgmt">Tray Date</label>
                    <input type="text" id="tray_date_mgmt" value="${new Date(tray.tray_date).toLocaleDateString()}" readonly class="form-control">
                </div>
                <div class="form-group">
                    <label for="notes_mgmt">Notes</label>
                    <textarea id="notes_mgmt" name="notes" class="form-control" rows="3" placeholder="Optional notes about this tray">${tray.notes || ''}</textarea>
                </div>
            </form>
        `;
        
        // Update the Save button to reference the correct form
        const saveButton = document.querySelector('.modal-footer button[type="submit"]');
        if (saveButton) {
            saveButton.setAttribute('form', 'trayManagementForm');
        }
        
        // Store the tray and system for saving
        window.currentTrayId = tray.tray_id;
        window.currentSystemId = systemId;
        
        // Add Remove Tray button to the modal footer
        const modalFooter = document.querySelector('.modal-footer');
        if (modalFooter) {
            // Check if Remove Tray button already exists
            let removeButton = modalFooter.querySelector('.btn-danger');
            if (!removeButton) {
                // Create Remove Tray button
                removeButton = document.createElement('button');
                removeButton.type = 'button';
                removeButton.className = 'btn btn-danger';
                removeButton.innerHTML = '<i class="fas fa-trash"></i> Remove Tray';
                removeButton.onclick = () => deleteTray(tray.tray_id);
                
                // Insert before the Save button
                const saveButton = modalFooter.querySelector('button[type="submit"]');
                if (saveButton) {
                    modalFooter.insertBefore(removeButton, saveButton);
                } else {
                    modalFooter.appendChild(removeButton);
                }
            }
        }
        
        // Open the modal
        document.getElementById('addModal').classList.add('show');
        
    } catch (error) {
        console.error('Error opening tray management modal:', error);
        showError('Failed to load tray management form');
    }
}

// Edit tray function
async function editTray(trayId, systemId) {
    // Find the tray slot number
    const tray = currentData?.find(t => t.tray_id == trayId);
    if (tray) {
        await openTrayManagementModal(tray.tray_slot, systemId);
    }
}

// Harvest tray function
async function harvestTray(trayId, systemId) {
    try {
        // Fetch tray and seed data
        const [traysResponse, seedsResponse] = await Promise.all([
            fetch(`${API_BASE_URL}/tables/trays`),
            fetch(`${API_BASE_URL}/tables/seed_products`)
        ]);
        
        if (!traysResponse.ok || !seedsResponse.ok) {
            throw new Error('Failed to fetch tray and seed data');
        }
        
        const [trays, seeds] = await Promise.all([
            traysResponse.json(),
            seedsResponse.json()
        ]);
        
        const tray = trays.find(t => t.tray_id == trayId);
        const seed = seeds.find(s => s.seed_product_id == tray.seed_product_id);
        
        if (!tray || !seed) {
            throw new Error('Tray or seed data not found');
        }
        
        // Open harvest modal
        await openHarvestModal(tray, seed, systemId);
        
    } catch (error) {
        console.error('Error opening harvest modal:', error);
        showError('Failed to open harvest modal');
    }
}

// Clear tray function
async function clearTray(trayId, systemId) {
    console.log('clearTray called with:', { trayId, systemId });
    
    try {
        // Fetch tray data to get details for waste record
        const trayResponse = await fetch(`${API_BASE_URL}/tables/trays`);
        if (!trayResponse.ok) {
            throw new Error('Failed to fetch tray data');
        }
        
        const trays = await trayResponse.json();
        const tray = trays.find(t => t.tray_id == trayId);
        
        console.log('Found tray:', tray);
        
        if (!tray) {
            throw new Error('Tray not found');
        }
        
        // Show reason selection modal
        console.log('Calling showTrayDeletionReasonModal');
        showTrayDeletionReasonModal(tray, systemId);
        
    } catch (error) {
        console.error('Error preparing tray deletion:', error);
        updateStatus(`Error: ${error.message}`, 'error');
    }
}

// Show modal for selecting tray deletion reason
function showTrayDeletionReasonModal(tray, systemId) {
    console.log('showTrayDeletionReasonModal called with:', { tray, systemId });
    
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.querySelector('.modal-body');
    const modalFooter = document.querySelector('.modal-footer');
    
    console.log('Modal elements:', { modalTitle, modalBody, modalFooter });
    
    if (!modalTitle || !modalBody || !modalFooter) {
        console.error('Modal elements not found');
        return;
    }
    
    modalTitle.textContent = 'Clear Tray - Reason for Waste';
    
    // Get seed and medium names
    const seed = referenceData.seed_products?.find(s => s.seed_product_id == tray.seed_product_id);
    const medium = referenceData.grow_mediums?.find(m => m.grow_medium_id == tray.grow_medium_id);
    const system = referenceData.systems?.find(s => s.system_id == tray.system_id);
    const seedName = seed ? seed.name : 'Unknown Seed';
    const mediumName = medium ? medium.name : 'Unknown Medium';
    
    // Calculate seed loss information
    let seedLossInfo = '';
    if (seed && system) {
        const trayAreaSqft = (parseFloat(system.tray_width_inches) * parseFloat(system.tray_length_inches)) / 144;
        const ozOfSeedUsed = trayAreaSqft * (parseFloat(seed.oz_per_sqft) || 0);
        const seedCostPerOz = parseFloat(seed.cost_per_oz_usd) || 0;
        const totalSeedLoss = ozOfSeedUsed * seedCostPerOz;
        
        seedLossInfo = `
            <br><strong>Seed Loss:</strong> ${ozOfSeedUsed.toFixed(3)} oz (${trayAreaSqft.toFixed(2)} sq ft)<br>
            <strong>Cost Loss:</strong> $${totalSeedLoss.toFixed(2)} ($${seedCostPerOz.toFixed(2)}/oz)
        `;
    }
    
    modalBody.innerHTML = `
        <form id="trayDeletionForm" onsubmit="event.preventDefault(); processTrayDeletion().catch(console.error);">
            <div class="form-group">
                <label for="tray_info">Tray Information</label>
                <div id="tray_info" class="form-control" style="background-color: #374151; border: 1px solid #4b5563; color: #f1f5f9;">
                    <strong style="color: #f1f5f9;">Seed:</strong> ${seedName}<br>
                    <strong style="color: #f1f5f9;">Medium:</strong> ${mediumName}<br>
                    <strong style="color: #f1f5f9;">Planted:</strong> ${new Date(tray.tray_date).toLocaleDateString()}${seedLossInfo}
                </div>
            </div>
            <div class="form-group">
                <label for="waste_reason">Reason for Clearing Tray</label>
                <select id="waste_reason" name="waste_reason" class="form-control" required onchange="toggleWasteNote()">
                    <option value="">Select a reason...</option>
                    <option value="error_adding">Error adding it (no waste recorded)</option>
                    <option value="mold">Mold</option>
                    <option value="disease">Disease</option>
                    <option value="pest">Pest Infestation</option>
                    <option value="under_watered">Under Watered</option>
                    <option value="over_watered">Over Watered</option>
                    <option value="poor_germination">Poor Germination</option>
                    <option value="temperature_issue">Temperature Issue</option>
                    <option value="equipment_failure">Equipment Failure</option>
                    <option value="contamination">Contamination</option>
                    <option value="other">Other</option>
                </select>
                <div id="wasteNote" class="form-text" style="display: none; color: #22c55e; font-size: 0.875rem; margin-top: 0.5rem;">
                    <i class="fas fa-info-circle"></i> This will clear the tray without recording any waste or loss.
                </div>
            </div>
            <div class="form-group">
                <label for="waste_notes">Additional Notes (Optional)</label>
                <textarea id="waste_notes" name="waste_notes" class="form-control" rows="3" placeholder="Any additional details about why this tray was cleared..."></textarea>
            </div>
        </form>
    `;
    
    modalFooter.innerHTML = `
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-danger" form="trayDeletionForm">
            <i class="fas fa-trash"></i> Clear Tray & Add to Waste
        </button>
    `;
    
    // Store tray and system data for processing
    window.currentDeletionTray = tray;
    window.currentDeletionSystemId = systemId;
    
    // Show the modal
    const modal = document.getElementById('addModal');
    console.log('Modal element:', modal);
    if (modal) {
        modal.classList.add('show');
        console.log('Modal should now be visible');
    } else {
        console.error('Modal element not found');
    }
}

// Toggle waste note visibility based on selected reason
function toggleWasteNote() {
    const wasteReason = document.getElementById('waste_reason');
    const wasteNote = document.getElementById('wasteNote');
    
    if (wasteReason && wasteNote) {
        if (wasteReason.value === 'error_adding') {
            wasteNote.style.display = 'block';
        } else {
            wasteNote.style.display = 'none';
        }
    }
}

// Process tray deletion with waste reason
async function processTrayDeletion() {
    const form = document.getElementById('trayDeletionForm');
    if (!form) {
        console.error('Tray deletion form not found');
        return;
    }
    
    const formData = new FormData(form);
    const wasteReason = formData.get('waste_reason');
    const wasteNotes = formData.get('waste_notes');
    
    if (!wasteReason) {
        updateStatus('Please select a reason for clearing the tray', 'error');
        return;
    }
    
    const tray = window.currentDeletionTray;
    const systemId = window.currentDeletionSystemId;
    
    if (!tray || !systemId) {
        console.error('Tray or system data not found');
        return;
    }
    
    try {
        showLoading();
        
        // Only create waste record if it's not an "error adding" case
        if (wasteReason !== 'error_adding') {
            // Get seed and medium data for waste record
            const seed = referenceData.seed_products?.find(s => s.seed_product_id == tray.seed_product_id);
            const medium = referenceData.grow_mediums?.find(m => m.grow_medium_id == tray.grow_medium_id);
            
            if (!seed) {
                throw new Error('Seed data not found for waste record');
            }
            
            // Calculate seed cost loss based on tray area and seed cost per oz
            const system = referenceData.systems?.find(s => s.system_id == tray.system_id);
            if (!system) {
                throw new Error('System data not found for loss calculation');
            }
            
            // Calculate tray area in square feet
            const trayAreaSqft = (parseFloat(system.tray_width_inches) * parseFloat(system.tray_length_inches)) / 144;
            
            // Calculate oz of seed used (tray area × oz per sq ft)
            const ozOfSeedUsed = trayAreaSqft * (parseFloat(seed.oz_per_sqft) || 0);
            
            // Calculate seed cost loss (oz used × cost per oz)
            const seedCostPerOz = parseFloat(seed.cost_per_oz_usd) || 0;
            const totalSeedLoss = ozOfSeedUsed * seedCostPerOz;
            
            // Create waste record
            const wasteData = {
                seed_product_id: tray.seed_product_id,
                product_name: `${seed.name} - Seed Loss`,
                packaging_type: 'Seed (oz)',
                quantity_wasted: ozOfSeedUsed,
                unit_price_usd: seedCostPerOz,
                total_loss_usd: totalSeedLoss,
                harvest_date: tray.tray_date,
                expiry_date: new Date().toISOString().split('T')[0], // Today
                waste_date: new Date().toISOString().split('T')[0], // Today
                reason: wasteReason,
                notes: wasteNotes || `Tray cleared from system. Seed loss: ${ozOfSeedUsed.toFixed(3)} oz (${trayAreaSqft.toFixed(2)} sq ft). Original plant date: ${new Date(tray.tray_date).toLocaleDateString()}`
            };
            
            // Create waste record
            const wasteResponse = await fetch(`${API_BASE_URL}/tables/waste`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(wasteData)
            });
            
            if (!wasteResponse.ok) {
                throw new Error(`Failed to create waste record: ${wasteResponse.status}`);
            }
        }
        
        // Delete the tray
        const deleteResponse = await fetch(`${API_BASE_URL}/tables/trays/${tray.tray_id}`, {
            method: 'DELETE'
        });
        
        if (!deleteResponse.ok) {
            throw new Error(`Failed to delete tray: ${deleteResponse.status}`);
        }
        
        // Close modal and clear variables
        closeModal();
        window.currentDeletionTray = null;
        window.currentDeletionSystemId = null;
        
        // Reload the systems dashboard
        await loadSystemsDashboard();
        
        hideLoading();
        
        // Show appropriate success message
        if (wasteReason === 'error_adding') {
            updateStatus('Tray cleared - no waste recorded (error adding)', 'success');
        } else {
            // Calculate values for the success message
            const seed = referenceData.seed_products?.find(s => s.seed_product_id == tray.seed_product_id);
            const system = referenceData.systems?.find(s => s.system_id == tray.system_id);
            const trayAreaSqft = (parseFloat(system.tray_width_inches) * parseFloat(system.tray_length_inches)) / 144;
            const ozOfSeedUsed = trayAreaSqft * (parseFloat(seed.oz_per_sqft) || 0);
            const seedCostPerOz = parseFloat(seed.cost_per_oz_usd) || 0;
            const totalSeedLoss = ozOfSeedUsed * seedCostPerOz;
            
            updateStatus(`Tray cleared and added to waste (${wasteReason}) - Seed loss: ${ozOfSeedUsed.toFixed(3)} oz ($${totalSeedLoss.toFixed(2)})`, 'success');
        }
        
    } catch (error) {
        console.error('Error processing tray deletion:', error);
        hideLoading();
        updateStatus(`Error clearing tray: ${error.message}`, 'error');
    }
}

// Delete tray function (legacy - now calls clearTray)
async function deleteTray(trayId) {
    await clearTray(trayId, null);
}

// Open harvest modal
async function openHarvestModal(tray, seed, systemId) {
    try {
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.querySelector('.modal-body');
        const modalFooter = document.querySelector('.modal-footer');
        
        if (!modalTitle || !modalBody || !modalFooter) {
            console.error('Modal elements not found');
            return;
        }
        
        modalTitle.textContent = `Harvest ${seed.name}`;
        
        // Calculate expected yield based on seed yield per sqft
        let expectedYield = 'Unknown';
        if (seed.yield_units_per_sqft) {
            expectedYield = `${parseFloat(seed.yield_units_per_sqft).toFixed(1)} clamshells`;
        }
        
        // Create simplified harvest form
        modalBody.innerHTML = `
            <form id="harvestForm" onsubmit="event.preventDefault(); processHarvest().catch(console.error);">
                <div class="harvest-summary">
                    <div class="harvest-info">
                        <div class="info-item">
                            <strong>Seed:</strong> ${seed.name}
                        </div>
                        <div class="info-item">
                            <strong>Planted:</strong> ${new Date(tray.tray_date).toLocaleDateString()}
                        </div>
                        <div class="info-item">
                            <strong>Expected Yield:</strong> ${expectedYield}
                        </div>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="quantity_available">How many clamshells did you harvest?</label>
                    <input type="number" id="quantity_available" name="quantity_available" 
                           class="form-control" min="0" step="1" required 
                           placeholder="Enter number of clamshells">
                </div>
                
                <div class="harvest-actions">
                    <button type="button" class="btn btn-outline-secondary" onclick="openFullHarvestModal()">
                        <i class="fas fa-cog"></i> Edit Details
                    </button>
                </div>
            </form>
        `;
        
        // Update modal footer
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
            <button type="submit" class="btn btn-success" form="harvestForm">
                <i class="fas fa-cut"></i> Harvest & Add to Inventory
            </button>
        `;
        
        // Store tray and system data for processing
        window.currentHarvestTray = tray;
        window.currentHarvestSeed = seed;
        window.currentHarvestSystemId = systemId;
        
        // Open the modal
        document.getElementById('addModal').classList.add('show');
        
    } catch (error) {
        console.error('Error opening harvest modal:', error);
        showError('Failed to open harvest modal');
    }
}

// Open full harvest modal with all details
async function openFullHarvestModal() {
    try {
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.querySelector('.modal-body');
        const modalFooter = document.querySelector('.modal-footer');
        
        const tray = window.currentHarvestTray;
        const seed = window.currentHarvestSeed;
        
        modalTitle.textContent = `Harvest ${seed.name} - Edit Details`;
        
        // Create full harvest form
        modalBody.innerHTML = `
            <form id="harvestForm" onsubmit="event.preventDefault(); processHarvest().catch(console.error);">
                <div class="form-group">
                    <label for="seed_product_display">Seed Product</label>
                    <input type="text" id="seed_product_display" name="seed_product_display" value="${seed.name}" readonly class="form-control">
                </div>
                <div class="form-group">
                    <label for="plant_date_display">Plant Date</label>
                    <input type="text" id="plant_date_display" name="plant_date_display" value="${new Date(tray.tray_date).toLocaleDateString()}" readonly class="form-control">
                </div>
                <div class="form-group">
                    <label for="product_display">Product</label>
                    <input type="text" id="product_display" name="product_display" value="${seed.name} - Clamshell" readonly class="form-control">
                </div>
                <div class="form-group">
                    <label for="expected_yield">Expected Yield (Clamshells)</label>
                    <input type="text" id="expected_yield" name="expected_yield" class="form-control" readonly>
                    <small class="text-muted">Based on tray size and seed yield per sq ft</small>
                </div>
                <div class="form-group">
                    <label for="quantity_available">Actual Clamshells Harvested</label>
                    <input type="number" id="quantity_available" name="quantity_available" 
                           class="form-control" min="0" step="1" required>
                </div>
                <div class="form-group">
                    <label for="unit_price_usd">Price per Clamshell (USD)</label>
                    <input type="number" id="unit_price_usd" name="unit_price_usd" 
                           class="form-control" min="0" step="0.01" value="20.00" required>
                </div>
                <div class="form-group">
                    <label for="harvest_date">Harvest Date</label>
                    <input type="date" id="harvest_date" name="harvest_date" 
                           class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="expiry_date">Expiry Date (Optional)</label>
                    <input type="date" id="expiry_date" name="expiry_date" class="form-control">
                </div>
                <div class="form-group">
                    <label for="harvest_notes">Notes</label>
                    <textarea id="harvest_notes" name="harvest_notes" class="form-control" rows="3" 
                              placeholder="Optional notes about this harvest"></textarea>
                </div>
            </form>
        `;
        
        // Set default harvest date to today
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('harvest_date').value = today;
        
        // Set default expiry date to 5 days from today
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + 5);
        document.getElementById('expiry_date').value = expiryDate.toISOString().split('T')[0];
        
        // Calculate expected yield based on seed yield per sqft
        if (seed.yield_units_per_sqft) {
            const expectedYield = parseFloat(seed.yield_units_per_sqft);
            document.getElementById('expected_yield').value = `${expectedYield.toFixed(1)} clamshells`;
        }
        
        // Update modal footer
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-secondary" onclick="openHarvestModal(window.currentHarvestTray, window.currentHarvestSeed, window.currentHarvestSystemId)">Back to Simple</button>
            <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
            <button type="submit" class="btn btn-success" form="harvestForm">
                <i class="fas fa-cut"></i> Harvest & Add to Inventory
            </button>
        `;
        
    } catch (error) {
        console.error('Error opening full harvest modal:', error);
        showError('Failed to open harvest modal');
    }
}

// Process harvest - add to sellable products and clear tray
async function processHarvest() {
    try {
        const form = document.getElementById('harvestForm');
        if (!form) {
            console.error('Harvest form not found');
            return;
        }
        
        const formData = new FormData(form);
        const harvestData = Object.fromEntries(formData.entries());
        
        // Validate required fields
        if (!harvestData.quantity_available) {
            showError('Please enter the number of clamshells harvested');
            return;
        }
        
        // Set default values if not provided (for simplified form)
        if (!harvestData.unit_price_usd) {
            harvestData.unit_price_usd = '20.00';
        }
        if (!harvestData.harvest_date) {
            harvestData.harvest_date = new Date().toISOString().split('T')[0];
        }
        if (!harvestData.expiry_date) {
            const expiryDate = new Date();
            expiryDate.setDate(expiryDate.getDate() + 5);
            harvestData.expiry_date = expiryDate.toISOString().split('T')[0];
        }
        
        showLoading();
        
        // Create sellable product entry
        const sellableProductData = {
            seed_product_id: window.currentHarvestSeed.seed_product_id,
            tray_id: window.currentHarvestTray.tray_id,
            product_name: `${window.currentHarvestSeed.name} - Clamshell`,
            packaging_type: 'Clamshell',
            quantity_available: parseFloat(harvestData.quantity_available),
            unit_price_usd: parseFloat(harvestData.unit_price_usd),
            harvest_date: harvestData.harvest_date,
            expiry_date: harvestData.expiry_date || null,
            notes: harvestData.notes || null
        };
        
        // Add to sellable products
        console.log('Creating sellable product with data:', sellableProductData);
        const sellableResponse = await fetch(`${API_BASE_URL}/tables/sellable_products`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(sellableProductData)
        });
        
        if (!sellableResponse.ok) {
            const errorData = await sellableResponse.json();
            console.error('Failed to create sellable product:', errorData);
            throw new Error(errorData.message || `Failed to add to sellable products: ${sellableResponse.status}`);
        }
        
        const createdProduct = await sellableResponse.json();
        console.log('Successfully created sellable product:', createdProduct);
        
        // Delete the tray (clear it)
        const trayResponse = await fetch(`${API_BASE_URL}/tables/trays/${window.currentHarvestTray.tray_id}`, {
            method: 'DELETE'
        });
        
        if (!trayResponse.ok) {
            const errorData = await trayResponse.json();
            throw new Error(errorData.message || `Failed to clear tray: ${trayResponse.status}`);
        }
        
        closeModal();
        
        // Reload the appropriate view based on current page
        console.log('Current page type:', currentPageType);
        console.log('Current harvest system ID:', window.currentHarvestSystemId);
        
        if (currentPageType === 'ready-to-harvest') {
            // Reload the Ready to Harvest page
            console.log('Reloading Ready to Harvest page...');
            await loadReadyToHarvest();
        } else if (currentPageType === 'inventory-dashboard') {
            // Reload the inventory dashboard to show new sellable products
            console.log('Reloading inventory dashboard...');
            await loadInventoryDashboard();
        } else if (currentPageType === 'system-trays' && window.currentHarvestSystemId) {
            // Reload the system tray view
            console.log('Reloading system tray view...');
            await viewSystemTrays(window.currentHarvestSystemId);
        } else if (window.currentHarvestSystemId) {
            // Reload the system tray view using harvest system ID
            console.log('Reloading system tray view from harvest system ID...');
            await viewSystemTrays(window.currentHarvestSystemId);
        } else {
            console.log('No specific reload action taken');
        }
        
        // Clear harvest variables
        window.currentHarvestTray = null;
        window.currentHarvestSeed = null;
        window.currentHarvestSystemId = null;
        
        updateStatus(`Successfully harvested ${harvestData.quantity_available} clamshells and added to inventory!`, 'success');
        hideLoading();
        
    } catch (error) {
        console.error('Error processing harvest:', error);
        hideLoading();
        showError(`Failed to process harvest: ${error.message}`);
    }
}

// Load sales dashboard
async function loadSalesDashboard() {
    try {
        showLoading();
        updateStatus('Loading sales dashboard...', 'loading');
        
        // Update page title
        document.getElementById('pageTitle').textContent = 'Sales Dashboard';
        document.getElementById('pageSubtitle').textContent = 'Track your sales performance and revenue';
        
        // Fetch sales data
        const response = await fetch(`${API_BASE_URL}/tables/sales`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const sales = await response.json();
        
        // Create dashboard HTML
        const dashboardHTML = createSalesDashboardHTML(sales);
        
        // Update content area
        const tableContainer = document.getElementById('tableContainer');
        tableContainer.innerHTML = dashboardHTML;
        
        updateStatus('Sales dashboard loaded', 'success');
        
    } catch (error) {
        console.error('Error loading sales dashboard:', error);
        updateStatus(`Error loading sales: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

// Create sales dashboard HTML (Shopify-inspired)
function createSalesDashboardHTML(sales) {
    // Calculate metrics
    const totalRevenue = sales.reduce((sum, sale) => sum + (parseFloat(sale.sell_price_per_unit_usd) * parseFloat(sale.units_sold)), 0);
    const totalUnits = sales.reduce((sum, sale) => sum + parseFloat(sale.units_sold), 0);
    const totalOrders = sales.length;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    
    // Get recent sales (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentSales = sales.filter(sale => new Date(sale.created_at) >= sevenDaysAgo);
    const recentRevenue = recentSales.reduce((sum, sale) => sum + (parseFloat(sale.sell_price_per_unit_usd) * parseFloat(sale.units_sold)), 0);
    
    let html = `
        <div class="sales-dashboard">
            <div class="dashboard-header">
                <h2>Sales Overview</h2>
                <p>Monitor your microgreens business performance</p>
            </div>
            
            <!-- Key Metrics Cards -->
            <div class="metrics-grid">
                <div class="metric-card">
                    <div class="metric-icon">
                        <i class="fas fa-dollar-sign"></i>
                    </div>
                    <div class="metric-content">
                        <h3>$${totalRevenue.toFixed(2)}</h3>
                        <p>Total Revenue</p>
                        <span class="metric-change positive">+$${recentRevenue.toFixed(2)} this week</span>
                    </div>
                </div>
                
                <div class="metric-card">
                    <div class="metric-icon">
                        <i class="fas fa-shopping-cart"></i>
                    </div>
                    <div class="metric-content">
                        <h3>${totalOrders}</h3>
                        <p>Total Orders</p>
                        <span class="metric-change positive">+${recentSales.length} this week</span>
                    </div>
                </div>
                
                <div class="metric-card">
                    <div class="metric-icon">
                        <i class="fas fa-chart-line"></i>
                    </div>
                    <div class="metric-content">
                        <h3>$${avgOrderValue.toFixed(2)}</h3>
                        <p>Average Order Value</p>
                        <span class="metric-change neutral">Per order</span>
                    </div>
                </div>
                
                <div class="metric-card">
                    <div class="metric-icon">
                        <i class="fas fa-box"></i>
                    </div>
                    <div class="metric-content">
                        <h3>${totalUnits}</h3>
                        <p>Units Sold</p>
                        <span class="metric-change positive">Total units</span>
                    </div>
                </div>
            </div>
            
            <!-- Recent Sales Table -->
            <div class="recent-sales-section">
                <div class="section-header">
                    <h3>Recent Sales</h3>
                    <button class="btn btn-primary" onclick="loadOrdersPage()">
                        <i class="fas fa-eye"></i> View All Orders
                    </button>
                </div>
                <div class="sales-table-container">
                    <table class="sales-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Product</th>
                                <th>Units</th>
                                <th>Price</th>
                                <th>Total</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
    `;
    
    // Show recent sales (last 10)
    const recentSalesSorted = sales
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 10);
    
    recentSalesSorted.forEach(sale => {
        const total = parseFloat(sale.sell_price_per_unit_usd) * parseFloat(sale.units_sold);
        const date = new Date(sale.created_at).toLocaleDateString();
        
        html += `
            <tr>
                <td>${date}</td>
                <td>${sale.seed_name || 'Unknown Product'}</td>
                <td>${sale.units_sold}</td>
                <td>$${parseFloat(sale.sell_price_per_unit_usd).toFixed(2)}</td>
                <td>$${total.toFixed(2)}</td>
                <td><span class="status-badge completed">Completed</span></td>
            </tr>
        `;
    });
    
    html += `
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
    
    return html;
}

// Load orders page
async function loadOrdersPage() {
    try {
        showLoading();
        updateStatus('Loading orders...', 'loading');
        
        // Update page title
        document.getElementById('pageTitle').textContent = 'Orders';
        document.getElementById('pageSubtitle').textContent = 'Manage customer orders and fulfillment';
        
        // Fetch orders data
        const response = await fetch(`${API_BASE_URL}/tables/orders`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const orders = await response.json();
        
        // Create orders HTML
        const ordersHTML = createOrdersHTML(orders);
        
        // Update content area
        const tableContainer = document.getElementById('tableContainer');
        tableContainer.innerHTML = ordersHTML;
        
        updateStatus('Orders loaded', 'success');
        
    } catch (error) {
        console.error('Error loading orders:', error);
        updateStatus(`Error loading orders: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

// Create orders HTML (Shopify-inspired)
function createOrdersHTML(orders) {
    let html = `
        <div class="orders-page">
            <div class="page-header">
                <div class="header-left">
                    <h2>Orders</h2>
                    <p>Manage customer orders and track fulfillment</p>
                </div>
                <div class="header-right">
                    <div class="order-filters">
                        <select class="filter-select" onchange="filterOrders(this.value)">
                            <option value="all">All Orders</option>
                            <option value="pending">Pending</option>
                            <option value="processing">Processing</option>
                            <option value="fulfilled">Fulfilled</option>
                        </select>
                    </div>
                    <button class="btn btn-primary" onclick="openAddOrderModal()">
                        <i class="fas fa-plus"></i> Add Order
                    </button>
                </div>
            </div>
            
            <div class="orders-grid">
    `;
    
    // Sort orders by date (newest first)
    const sortedOrders = orders.sort((a, b) => new Date(b.order_date) - new Date(a.order_date));
    
    if (sortedOrders.length === 0) {
        html += `
            <div class="empty-orders">
                <i class="fas fa-shopping-cart fa-3x"></i>
                <h3>No Orders Yet</h3>
                <p>Create your first order to get started</p>
                <button class="btn btn-primary" onclick="openAddOrderModal()">
                    <i class="fas fa-plus"></i> Add First Order
                </button>
            </div>
        `;
    } else {
        sortedOrders.forEach(order => {
            const date = new Date(order.order_date);
            const orderDate = date.toLocaleDateString();
            const orderTime = date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            
            const status = order.status || 'pending';
            const statusClass = status;
            
            html += `
                <div class="order-card" data-order-id="${order.order_id}" data-status="${status}">
                    <div class="order-header">
                        <div class="order-info">
                            <h3>Order #${order.order_id}</h3>
                            <p class="order-date">${orderDate} at ${orderTime}</p>
                            <p class="customer-name">${order.customer_name}</p>
                        </div>
                        <div class="order-status">
                            <span class="status-badge ${statusClass}">${status.charAt(0).toUpperCase() + status.slice(1)}</span>
                        </div>
                    </div>
                    
                    <div class="order-details">
                        <div class="product-info">
                            <h4>${order.product_name}</h4>
                            <p>${order.quantity_ordered} ${order.packaging_type.toLowerCase()}s × $${parseFloat(order.unit_price_usd).toFixed(2)}</p>
                        </div>
                        <div class="order-total">
                            <h3>$${parseFloat(order.total_amount_usd).toFixed(2)}</h3>
                        </div>
                    </div>
                    
                    <div class="order-actions">
                        <button class="btn btn-secondary btn-sm" onclick="viewOrder(${order.order_id})">
                            <i class="fas fa-eye"></i> View
                        </button>
                        <button class="btn btn-primary btn-sm" onclick="editOrder(${order.order_id})">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        ${status !== 'fulfilled' ? `
                            <button class="btn btn-success btn-sm" onclick="fulfillOrder(${order.order_id})">
                                <i class="fas fa-check"></i> Fulfill
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        });
    }
    
    html += `
            </div>
        </div>
    `;
    
    return html;
}

// Order management functions
function openAddOrderModal() {
    currentTable = 'orders';
    document.getElementById('modalTitle').textContent = 'Add New Order';
    generateForm();
    document.getElementById('addModal').classList.add('show');
}

function viewOrder(orderId) {
    console.log('View order:', orderId);
    // Could open a detailed order view modal
}

function editOrder(orderId) {
    // Find the order data
    const orders = referenceData.orders || [];
    const order = orders.find(o => o.order_id == orderId);
    
    if (order) {
        currentTable = 'orders';
        editingItem = order;
        document.getElementById('modalTitle').textContent = 'Edit Order';
        generateForm(order);
        document.getElementById('addModal').classList.add('show');
    }
}

// Filter orders by status
function filterOrders(status) {
    const orderCards = document.querySelectorAll('.order-card');
    orderCards.forEach(card => {
        if (status === 'all' || card.dataset.status === status) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// Fulfill order - subtract from sellable products and move to fulfilled orders
async function fulfillOrder(orderId) {
    try {
        showLoading();
        updateStatus('Fulfilling order...', 'loading');
        
        // Get the order details
        const orderResponse = await fetch(`${API_BASE_URL}/tables/orders/${orderId}`);
        if (!orderResponse.ok) {
            throw new Error('Failed to fetch order details');
        }
        const order = await orderResponse.json();
        
        // Get available sellable products for this product type
        const sellableResponse = await fetch(`${API_BASE_URL}/tables/sellable_products`);
        if (!sellableResponse.ok) {
            throw new Error('Failed to fetch sellable products');
        }
        const sellableProducts = await sellableResponse.json();
        
        // Filter products that match the order's product name and packaging type
        const matchingProducts = sellableProducts.filter(product => 
            product.product_name === order.product_name && 
            product.packaging_type === order.packaging_type &&
            product.quantity_available > 0
        );
        
        // Sort by harvest date (oldest first) to fulfill from oldest products
        matchingProducts.sort((a, b) => new Date(a.harvest_date) - new Date(b.harvest_date));
        
        let remainingQuantity = order.quantity_ordered;
        const productsToUpdate = [];
        
        // Calculate how much to subtract from each product
        for (const product of matchingProducts) {
            if (remainingQuantity <= 0) break;
            
            const quantityToSubtract = Math.min(remainingQuantity, product.quantity_available);
            productsToUpdate.push({
                product,
                quantityToSubtract
            });
            
            remainingQuantity -= quantityToSubtract;
        }
        
        // Check if we have enough inventory
        if (remainingQuantity > 0) {
            throw new Error(`Insufficient inventory. Need ${order.quantity_ordered} ${order.packaging_type.toLowerCase()}s, but only have ${order.quantity_ordered - remainingQuantity} available.`);
        }
        
        // Update sellable products (subtract quantities)
        for (const { product, quantityToSubtract } of productsToUpdate) {
            const newQuantity = product.quantity_available - quantityToSubtract;
            
            const updateResponse = await fetch(`${API_BASE_URL}/tables/sellable_products/${product.sellable_product_id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    quantity_available: newQuantity
                })
            });
            
            if (!updateResponse.ok) {
                throw new Error(`Failed to update sellable product ${product.sellable_product_id}`);
            }
        }
        
        // Create fulfilled order record
        const fulfilledOrderData = {
            order_id: order.order_id,
            customer_name: order.customer_name,
            customer_email: order.customer_email,
            customer_phone: order.customer_phone,
            product_name: order.product_name,
            packaging_type: order.packaging_type,
            quantity_fulfilled: order.quantity_ordered,
            unit_price_usd: order.unit_price_usd,
            total_amount_usd: order.total_amount_usd,
            order_date: order.order_date,
            notes: order.notes
        };
        
        const fulfilledResponse = await fetch(`${API_BASE_URL}/tables/fulfilled_orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(fulfilledOrderData)
        });
        
        if (!fulfilledResponse.ok) {
            throw new Error('Failed to create fulfilled order record');
        }
        
        // Delete the original order
        const deleteResponse = await fetch(`${API_BASE_URL}/tables/orders/${orderId}`, {
            method: 'DELETE'
        });
        
        if (!deleteResponse.ok) {
            throw new Error('Failed to delete original order');
        }
        
        // Reload the orders page
        await loadOrdersPage();
        
        updateStatus(`Order #${orderId} fulfilled successfully!`, 'success');
        
    } catch (error) {
        console.error('Error fulfilling order:', error);
        showError(`Failed to fulfill order: ${error.message}`);
    } finally {
        hideLoading();
    }
}

// Load fulfilled orders page
async function loadFulfilledOrdersPage() {
    try {
        showLoading();
        updateStatus('Loading fulfilled orders...', 'loading');
        
        // Update page title
        document.getElementById('pageTitle').textContent = 'Fulfilled Orders';
        document.getElementById('pageSubtitle').textContent = 'View completed and fulfilled orders';
        
        // Fetch fulfilled orders data
        const response = await fetch(`${API_BASE_URL}/tables/fulfilled_orders`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const fulfilledOrders = await response.json();
        
        // Create fulfilled orders HTML
        const fulfilledOrdersHTML = createFulfilledOrdersHTML(fulfilledOrders);
        
        // Update content area
        const tableContainer = document.getElementById('tableContainer');
        tableContainer.innerHTML = fulfilledOrdersHTML;
        
        updateStatus('Fulfilled orders loaded', 'success');
        
    } catch (error) {
        console.error('Error loading fulfilled orders:', error);
        updateStatus(`Error loading fulfilled orders: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

// Create fulfilled orders HTML
function createFulfilledOrdersHTML(fulfilledOrders) {
    let html = `
        <div class="fulfilled-orders-page">
            <div class="page-header">
                <div class="header-left">
                    <h2>Fulfilled Orders</h2>
                    <p>View all completed and fulfilled orders</p>
                </div>
                <div class="header-right">
                    <div class="order-stats">
                        <span class="stat-item">
                            <i class="fas fa-check-circle"></i>
                            ${fulfilledOrders.length} Orders Fulfilled
                        </span>
                    </div>
                </div>
            </div>
            
            <div class="fulfilled-orders-grid">
    `;
    
    // Sort orders by fulfillment date (newest first)
    const sortedOrders = fulfilledOrders.sort((a, b) => new Date(b.fulfillment_date) - new Date(a.fulfillment_date));
    
    if (sortedOrders.length === 0) {
        html += `
            <div class="empty-fulfilled-orders">
                <i class="fas fa-check-circle fa-3x"></i>
                <h3>No Fulfilled Orders Yet</h3>
                <p>Fulfill some orders to see them here</p>
            </div>
        `;
    } else {
        sortedOrders.forEach(order => {
            const orderDate = new Date(order.order_date);
            const fulfillmentDate = new Date(order.fulfillment_date);
            const orderDateStr = orderDate.toLocaleDateString();
            const fulfillmentDateStr = fulfillmentDate.toLocaleDateString();
            
            html += `
                <div class="fulfilled-order-card" data-order-id="${order.fulfilled_order_id}">
                    <div class="order-header">
                        <div class="order-info">
                            <h3>Order #${order.order_id}</h3>
                            <p class="order-date">Ordered: ${orderDateStr}</p>
                            <p class="fulfillment-date">Fulfilled: ${fulfillmentDateStr}</p>
                            <p class="customer-name">${order.customer_name}</p>
                        </div>
                        <div class="order-status">
                            <span class="status-badge fulfilled">Fulfilled</span>
                        </div>
                    </div>
                    
                    <div class="order-details">
                        <div class="product-info">
                            <h4>${order.product_name}</h4>
                            <p>${order.quantity_fulfilled} ${order.packaging_type.toLowerCase()}s × $${parseFloat(order.unit_price_usd).toFixed(2)}</p>
                        </div>
                        <div class="order-total">
                            <h3>$${parseFloat(order.total_amount_usd).toFixed(2)}</h3>
                        </div>
                    </div>
                    
                    <div class="order-actions">
                        <button class="btn btn-secondary btn-sm" onclick="viewFulfilledOrder(${order.fulfilled_order_id})">
                            <i class="fas fa-eye"></i> View Details
                        </button>
                    </div>
                </div>
            `;
        });
    }
    
    html += `
            </div>
        </div>
    `;
    
    return html;
}

// View fulfilled order details
function viewFulfilledOrder(fulfilledOrderId) {
    console.log('View fulfilled order:', fulfilledOrderId);
    // TODO: Implement fulfilled order view modal
}

// Load inventory dashboard
async function loadInventoryDashboard() {
    try {
        showLoading();
        updateStatus('Loading inventory dashboard...', 'loading');
        
        // Update page title
        document.getElementById('pageTitle').textContent = 'Inventory Dashboard';
        document.getElementById('pageSubtitle').textContent = 'Manage your seed, medium, and packaging inventory';
        
        // Fetch all inventory data
        const [inventoryResponse, seedsResponse, mediumsResponse, sellableResponse] = await Promise.all([
            fetch(`${API_BASE_URL}/tables/inventory`),
            fetch(`${API_BASE_URL}/tables/seed_products`),
            fetch(`${API_BASE_URL}/tables/grow_mediums`),
            fetch(`${API_BASE_URL}/tables/sellable_products`)
        ]);
        
        if (!inventoryResponse.ok || !seedsResponse.ok || !mediumsResponse.ok || !sellableResponse.ok) {
            throw new Error('Failed to fetch inventory data');
        }
        
        let [inventory, seeds, mediums, sellableProducts] = await Promise.all([
            inventoryResponse.json(),
            seedsResponse.json(),
            mediumsResponse.json(),
            sellableResponse.json()
        ]);
        
        // Check for expired products and move them to waste
        await checkAndMoveExpiredProducts(sellableProducts);
        
        // Check for missing inventory items and create them automatically
        const seedInventory = inventory.filter(item => item.item_type === 'seed');
        const mediumInventory = inventory.filter(item => item.item_type === 'medium');
        
        console.log('Current inventory:', inventory);
        console.log('Seed inventory:', seedInventory);
        console.log('Medium inventory:', mediumInventory);
        console.log('Seeds:', seeds.map(s => s.name));
        console.log('Mediums:', mediums.map(m => m.name));
        
        const missingSeeds = seeds.filter(seed => 
            !seedInventory.some(inv => inv.seed_product_id === seed.seed_product_id)
        );
        const missingMediums = mediums.filter(medium => 
            !mediumInventory.some(inv => inv.grow_medium_id === medium.grow_medium_id)
        );
        
        // Auto-create missing inventory items silently
        if (missingSeeds.length > 0 || missingMediums.length > 0) {
            console.log('Missing seeds:', missingSeeds.map(s => s.name));
            console.log('Missing mediums:', missingMediums.map(m => m.name));
            await createMissingInventoryItemsSilently(missingSeeds, missingMediums);
            // Reload the data after creating missing items
            const newInventoryResponse = await fetch(`${API_BASE_URL}/tables/inventory`);
            if (newInventoryResponse.ok) {
                const updatedInventory = await newInventoryResponse.json();
                console.log('Updated inventory:', updatedInventory);
                // Use the updated inventory data
                inventory = updatedInventory;
            }
        }
        
        // Store inventory data globally for edit function access
        referenceData.inventory = inventory;
        
        // Create dashboard HTML
        const dashboardHTML = createInventoryDashboardHTML(inventory, seeds, mediums, sellableProducts);
        
        // Update content area
        const tableContainer = document.getElementById('tableContainer');
        tableContainer.innerHTML = dashboardHTML;
        
        updateStatus('Inventory dashboard loaded', 'success');
        
    } catch (error) {
        console.error('Error loading inventory dashboard:', error);
        updateStatus(`Error loading inventory: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

// Create inventory dashboard HTML
function createInventoryDashboardHTML(inventory, seeds, mediums, sellableProducts = []) {
    // Separate inventory by type
    const seedInventory = inventory.filter(item => item.item_type === 'seed');
    const mediumInventory = inventory.filter(item => item.item_type === 'medium');
    const packagingInventory = inventory.filter(item => item.item_type === 'Packaging');
    
    // Calculate totals
    const totalSeedValue = seedInventory.reduce((sum, item) => sum + (parseFloat(item.current_quantity) * parseFloat(item.unit_cost_usd || 0)), 0);
    const totalMediumValue = mediumInventory.reduce((sum, item) => sum + (parseFloat(item.current_quantity) * parseFloat(item.unit_cost_usd || 0)), 0);
    const totalPackagingValue = packagingInventory.reduce((sum, item) => sum + (parseFloat(item.current_quantity) * parseFloat(item.unit_cost_usd || 0)), 0);
    const totalSellableValue = sellableProducts.reduce((sum, item) => sum + (parseFloat(item.quantity_available) * parseFloat(item.unit_price_usd || 0)), 0);
    const totalInventoryValue = totalSeedValue + totalMediumValue + totalPackagingValue;
    
    let html = `
        <div class="inventory-dashboard">
            <div class="dashboard-header">
                <h2>Inventory Overview</h2>
                <p>Track your seed, grow medium, and packaging inventory</p>
            </div>
            
            <!-- Inventory Summary Cards -->
            <div class="inventory-summary">
                <div class="summary-card">
                    <div class="summary-icon">
                        <i class="fas fa-seedling"></i>
                    </div>
                    <div class="summary-content">
                        <h3>$${totalSeedValue.toFixed(2)}</h3>
                        <p>Seed Inventory Value</p>
                        <span class="summary-count">${seedInventory.length} items</span>
                    </div>
                </div>
                
                <div class="summary-card">
                    <div class="summary-icon">
                        <i class="fas fa-layer-group"></i>
                    </div>
                    <div class="summary-content">
                        <h3>$${totalMediumValue.toFixed(2)}</h3>
                        <p>Grow Medium Value</p>
                        <span class="summary-count">${mediumInventory.length} items</span>
                    </div>
                </div>
                
                <div class="summary-card">
                    <div class="summary-icon">
                        <i class="fas fa-box"></i>
                    </div>
                    <div class="summary-content">
                        <h3>$${totalPackagingValue.toFixed(2)}</h3>
                        <p>Packaging Value</p>
                        <span class="summary-count">${packagingInventory.length} items</span>
                    </div>
                </div>
                
                <div class="summary-card">
                    <div class="summary-icon">
                        <i class="fas fa-shopping-cart"></i>
                    </div>
                    <div class="summary-content">
                        <h3>$${totalSellableValue.toFixed(2)}</h3>
                        <p>Sales Inventory Value</p>
                        <span class="summary-count">${sellableProducts.length} products</span>
                    </div>
                </div>
                
                <div class="summary-card total">
                    <div class="summary-icon">
                        <i class="fas fa-dollar-sign"></i>
                    </div>
                    <div class="summary-content">
                        <h3>$${(totalInventoryValue + totalSellableValue).toFixed(2)}</h3>
                        <p>Total Inventory Value</p>
                        <span class="summary-count">${inventory.length + sellableProducts.length} total items</span>
                    </div>
                </div>
            </div>
            
            <!-- Inventory Tables -->
            <div class="inventory-tables">
                <!-- Seed Inventory -->
                <div class="inventory-section">
                    <div class="section-header">
                        <h3><i class="fas fa-seedling"></i> Seed Inventory</h3>
                        <p>Automatically managed from seed products</p>
                    </div>
                    <div class="inventory-table-container">
                        ${createInventoryTable(seedInventory, 'seed', seeds, mediums)}
                    </div>
                </div>
                
                <!-- Grow Medium Inventory -->
                <div class="inventory-section">
                    <div class="section-header">
                        <h3><i class="fas fa-layer-group"></i> Grow Medium Inventory</h3>
                        <p>Automatically managed from grow mediums</p>
                    </div>
                    <div class="inventory-table-container">
                        ${createInventoryTable(mediumInventory, 'medium', seeds, mediums)}
                    </div>
                </div>
                
                <!-- Packaging Inventory -->
                <div class="inventory-section">
                    <div class="section-header">
                        <h3><i class="fas fa-box"></i> Packaging Inventory</h3>
                        <p>Manually managed packaging supplies</p>
                        <button class="btn btn-primary btn-sm" onclick="openAddPackagingModal()">
                            <i class="fas fa-plus"></i> Add Packaging Item
                        </button>
                    </div>
                    <div class="inventory-table-container">
                        ${createInventoryTable(packagingInventory, 'Packaging', seeds, mediums)}
                    </div>
                </div>
                
                <!-- Sales Inventory -->
                <div class="inventory-section">
                    <div class="section-header">
                        <h3><i class="fas fa-shopping-cart"></i> Sales Inventory</h3>
                        <p>Harvested products ready for sale</p>
                    </div>
                    <div class="inventory-table-container">
                        ${createSellableProductsTable(sellableProducts, seeds)}
                    </div>
                </div>
            </div>
        </div>
    `;
    
    return html;
}

// Create sellable products table HTML
function createSellableProductsTable(sellableProducts, seeds) {
    if (sellableProducts.length === 0) {
        return `
            <div class="empty-inventory">
                <i class="fas fa-shopping-cart"></i>
                <h4>No sellable products yet</h4>
                <p>Harvest some trays to see your products here</p>
            </div>
        `;
    }
    
    let html = `
        <div class="table-wrapper">
            <table class="inventory-table">
                <thead>
                    <tr>
                        <th>Product Name</th>
                        <th>Seed Type</th>
                        <th>Packaging</th>
                        <th>Quantity</th>
                        <th>Unit Price</th>
                        <th>Total Value</th>
                        <th>Harvest Date</th>
                        <th>Expiry Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    sellableProducts.forEach(product => {
        const seed = seeds.find(s => s.seed_product_id == product.seed_product_id);
        const seedName = seed ? seed.name : 'Unknown Seed';
        const totalValue = parseFloat(product.quantity_available) * parseFloat(product.unit_price_usd);
        const isExpired = product.expiry_date && new Date(product.expiry_date) < new Date();
        const isExpiringSoon = product.expiry_date && new Date(product.expiry_date) <= new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
        
        html += `
            <tr class="${isExpired ? 'expired' : isExpiringSoon ? 'expiring-soon' : ''}">
                <td>
                    <strong>${product.product_name}</strong>
                    ${product.notes ? `<br><small class="text-muted">${product.notes}</small>` : ''}
                </td>
                <td>${seedName}</td>
                <td>
                    <span class="packaging-badge">${product.packaging_type}</span>
                </td>
                <td>
                    <span class="quantity ${product.quantity_available <= 0 ? 'out-of-stock' : ''}">
                        ${product.quantity_available}
                    </span>
                </td>
                <td>$${parseFloat(product.unit_price_usd).toFixed(2)}</td>
                <td><strong>$${totalValue.toFixed(2)}</strong></td>
                <td>${new Date(product.harvest_date).toLocaleDateString()}</td>
                <td>
                    ${product.expiry_date ? 
                        `<span class="${isExpired ? 'expired' : isExpiringSoon ? 'expiring-soon' : ''}">
                            ${new Date(product.expiry_date).toLocaleDateString()}
                        </span>` : 
                        '<span class="text-muted">No expiry</span>'
                    }
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-primary" onclick="editSellableProduct(${product.sellable_product_id})" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteSellableProduct(${product.sellable_product_id})" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    html += `
                </tbody>
            </table>
        </div>
    `;
    
    return html;
}

// Create inventory table HTML
function createInventoryTable(inventoryItems, category, seeds, mediums) {
    if (inventoryItems.length === 0) {
        return `
            <div class="empty-inventory">
                <i class="fas fa-inbox"></i>
                <p>No ${category === 'grow_medium' ? 'grow medium' : category} inventory items</p>
                ${category === 'Packaging' ? '<button class="btn btn-primary" onclick="openAddPackagingModal()">Add First Item</button>' : ''}
            </div>
        `;
    }
    
    let html = `
        <table class="inventory-table">
            <thead>
                <tr>
                    <th>Item Name</th>
                    <th>Current Qty</th>
                    <th>Min Qty</th>
                    <th>Max Qty</th>
                    <th>Unit Cost</th>
                    <th>Total Value</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    inventoryItems.forEach(item => {
        const totalValue = parseFloat(item.current_quantity) * parseFloat(item.unit_cost_usd || 0);
        const isLowStock = parseFloat(item.current_quantity) <= parseFloat(item.min_quantity);
        const statusClass = isLowStock ? 'low-stock' : 'in-stock';
        const statusText = isLowStock ? 'Low Stock' : 'In Stock';
        
        // Get item name from related table
        let itemName = 'Unknown Item';
        if (item.item_type === 'seed' && item.seed_product_id) {
            const seed = seeds.find(s => s.seed_product_id == item.seed_product_id);
            itemName = seed ? seed.name : 'Unknown Seed';
        } else if (item.item_type === 'medium' && item.grow_medium_id) {
            const medium = mediums.find(m => m.grow_medium_id == item.grow_medium_id);
            itemName = medium ? medium.name : 'Unknown Medium';
        }
        
        html += `
            <tr class="${statusClass}">
                <td>
                    <div class="item-info">
                        <strong>${itemName}</strong>
                        <small>${item.unit_label || 'units'}</small>
                    </div>
                </td>
                <td>${parseFloat(item.current_quantity).toFixed(2)}</td>
                <td>${parseFloat(item.min_quantity).toFixed(2)}</td>
                <td>${parseFloat(item.max_quantity).toFixed(2)}</td>
                <td>$${parseFloat(item.unit_cost_usd || 0).toFixed(2)}</td>
                <td>$${totalValue.toFixed(2)}</td>
                <td>
                    <span class="status-badge ${statusClass}">${statusText}</span>
                </td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="editInventoryItem(${item.inventory_id})">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                </td>
            </tr>
        `;
    });
    
    html += `
            </tbody>
        </table>
    `;
    
    return html;
}

// Inventory management functions
function openAddPackagingModal() {
    currentTable = 'inventory';
    document.getElementById('modalTitle').textContent = 'Add Packaging Item';
    
    // Create a custom form for packaging items
    const formHTML = `
        <form id="addForm" onsubmit="event.preventDefault(); saveItem().catch(console.error);">
            <div class="form-group">
                <label for="item_name">Item Name *</label>
                <input type="text" id="item_name" name="item_name" required>
            </div>
            <div class="form-group">
                <label for="current_quantity">Current Quantity *</label>
                <input type="number" id="current_quantity" name="current_quantity" step="0.01" required>
            </div>
            <div class="form-group">
                <label for="min_quantity">Minimum Quantity *</label>
                <input type="number" id="min_quantity" name="min_quantity" step="0.01" required>
            </div>
            <div class="form-group">
                <label for="max_quantity">Maximum Quantity *</label>
                <input type="number" id="max_quantity" name="max_quantity" step="0.01" required>
            </div>
            <div class="form-group">
                <label for="unit_cost_usd">Unit Cost (USD)</label>
                <input type="number" id="unit_cost_usd" name="unit_cost_usd" step="0.01">
            </div>
            <div class="form-group">
                <label for="unit_label">Unit Label</label>
                <input type="text" id="unit_label" name="unit_label" value="units">
            </div>
            <input type="hidden" id="item_type" name="item_type" value="Packaging">
        </form>
    `;
    
    document.getElementById('formFields').innerHTML = formHTML;
    document.getElementById('addModal').classList.add('show');
}

function editInventoryItem(inventoryId) {
    // Find the inventory item
    const inventory = referenceData.inventory || [];
    const item = inventory.find(i => i.inventory_id == inventoryId);
    
    console.log('Editing inventory item:', item);
    console.log('Available inventory:', inventory);
    
    if (item) {
        // Create a custom form for inventory editing (only quantities)
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.querySelector('.modal-body');
        
        console.log('Modal elements found:', { modalTitle, modalBody });
        
        if (!modalTitle || !modalBody) {
            console.error('Modal elements not found:', { modalTitle, modalBody });
            showError('Modal elements not found. Please try again.');
            return;
        }
        
        modalTitle.textContent = 'Edit Inventory Item';
        
        // Get item name from related data
        let itemName = 'Unknown Item';
        if (item.item_type === 'seed' && item.seed_product_id) {
            const seed = referenceData.seed_products?.find(s => s.seed_product_id == item.seed_product_id);
            itemName = seed ? seed.name : 'Unknown Seed';
        } else if (item.item_type === 'medium' && item.grow_medium_id) {
            const medium = referenceData.grow_mediums?.find(m => m.grow_medium_id == item.grow_medium_id);
            itemName = medium ? medium.name : 'Unknown Medium';
        }
        
        modalBody.innerHTML = `
            <div id="inventoryEditForm">
                <div class="form-group">
                    <label for="item_name">Item Name</label>
                    <input type="text" id="item_name" value="${itemName}" readonly class="form-control">
                </div>
                <div class="form-group">
                    <label for="item_type">Item Type</label>
                    <input type="text" id="item_type" value="${item.item_type.charAt(0).toUpperCase() + item.item_type.slice(1)}" readonly class="form-control">
                </div>
                <div class="form-group">
                    <label for="current_quantity">Current Quantity</label>
                    <input type="number" id="current_quantity" name="current_quantity" value="${item.current_quantity}" step="0.01" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="min_quantity">Min Quantity</label>
                    <input type="number" id="min_quantity" name="min_quantity" value="${item.min_quantity}" step="0.01" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="max_quantity">Max Quantity</label>
                    <input type="number" id="max_quantity" name="max_quantity" value="${item.max_quantity}" step="0.01" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="unit_label">Unit Label</label>
                    <input type="text" id="unit_label" value="${item.unit_label}" readonly class="form-control">
                </div>
            </div>
        `;
        
        // Update the modal footer to directly call the save function
        const modalFooter = document.querySelector('.modal-footer');
        if (modalFooter) {
            modalFooter.innerHTML = `
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="button" class="btn btn-primary" id="inventorySaveBtn">Save</button>
            `;
            
            // Add explicit click handler
            const saveBtn = document.getElementById('inventorySaveBtn');
            if (saveBtn) {
                saveBtn.onclick = function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Inventory save button clicked directly');
                    saveInventoryEdit(item.inventory_id).catch(console.error);
                };
            }
            
            console.log('Modal footer updated for inventory edit');
        } else {
            console.error('Modal footer not found');
        }
        
        // Store the item for saving
        currentTable = 'inventory';
        editingItem = item;
        
        // Show the modal
        const modal = document.getElementById('addModal');
        if (modal) {
            modal.classList.add('show');
        } else {
            console.error('Modal element not found');
            showError('Modal not found. Please try again.');
        }
    }
}

// Create missing inventory items silently (no UI feedback)
async function createMissingInventoryItemsSilently(missingSeeds, missingMediums) {
    try {
        let createdCount = 0;
        
        // Create missing seed inventory items
        for (const seed of missingSeeds) {
            const inventoryData = {
                item_type: 'seed',
                seed_product_id: seed.seed_product_id,
                current_quantity: 0,
                min_quantity: 10, // 10 oz minimum
                max_quantity: 100, // 100 oz maximum
                unit_cost_usd: seed.cost_per_oz_usd || 0,
                unit_label: 'oz' // Seeds always by weight (oz)
            };
            
            console.log('Creating seed inventory for:', seed.name, inventoryData);
            
            const response = await fetch(`${API_BASE_URL}/tables/inventory`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(inventoryData)
            });
            
            if (response.ok) {
                createdCount++;
                console.log('Successfully created seed inventory for:', seed.name);
            } else {
                console.error('Failed to create seed inventory for:', seed.name, response.status);
            }
        }
        
        // Create missing grow medium inventory items
        for (const medium of missingMediums) {
            // Determine unit type based on medium name
            const mediumName = medium.name.toLowerCase();
            let unitLabel, minQty, maxQty;
            
            if (mediumName.includes('mat') || mediumName.includes('pad') || mediumName.includes('sheet')) {
                // Grow mats - by quantity
                unitLabel = 'pieces';
                minQty = 5;
                maxQty = 50;
            } else if (mediumName.includes('coco') || mediumName.includes('coir') || mediumName.includes('soil') || mediumName.includes('peat')) {
                // Coco coir, soil - by weight
                unitLabel = 'lbs';
                minQty = 10;
                maxQty = 100;
            } else {
                // Default to cubic feet for other mediums
                unitLabel = 'cubic feet';
                minQty = 5;
                maxQty = 50;
            }
            
            const inventoryData = {
                item_type: 'medium',
                grow_medium_id: medium.grow_medium_id,
                current_quantity: 0,
                min_quantity: minQty,
                max_quantity: maxQty,
                unit_cost_usd: medium.cost_per_cubic_foot_usd || 0,
                unit_label: unitLabel
            };
            
            console.log('Creating medium inventory for:', medium.name, inventoryData);
            
            const response = await fetch(`${API_BASE_URL}/tables/inventory`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(inventoryData)
            });
            
            if (response.ok) {
                createdCount++;
                console.log('Successfully created medium inventory for:', medium.name);
            } else {
                console.error('Failed to create medium inventory for:', medium.name, response.status);
            }
        }
        
        console.log(`Silently created ${createdCount} missing inventory items`);
        
    } catch (error) {
        console.error('Error creating missing inventory items silently:', error);
    }
}

// Auto-create inventory for seed products
async function createInventoryForSeed(seedData) {
    try {
        const inventoryData = {
            item_type: 'seed',
            seed_product_id: seedData.seed_product_id,
            current_quantity: 0, // Start with 0, user can update
            min_quantity: 10, // 10 oz minimum
            max_quantity: 100, // 100 oz maximum
            unit_cost_usd: seedData.cost_per_oz_usd || 0,
            unit_label: 'oz' // Seeds always by weight (oz)
        };
        
        const response = await fetch(`${API_BASE_URL}/tables/inventory`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(inventoryData)
        });
        
        if (response.ok) {
            console.log(`Created inventory item for seed: ${seedData.name}`);
            await refreshReferenceData();
        } else {
            console.warn('Failed to create inventory item for seed');
        }
    } catch (error) {
        console.error('Error creating inventory for seed:', error);
    }
}

// Auto-create inventory for grow mediums
async function createInventoryForMedium(mediumData) {
    try {
        // Determine unit type based on medium name
        const mediumName = mediumData.name.toLowerCase();
        let unitLabel, minQty, maxQty;
        
        if (mediumName.includes('mat') || mediumName.includes('pad') || mediumName.includes('sheet')) {
            // Grow mats - by quantity
            unitLabel = 'pieces';
            minQty = 5;
            maxQty = 50;
        } else if (mediumName.includes('coco') || mediumName.includes('coir') || mediumName.includes('soil') || mediumName.includes('peat')) {
            // Coco coir, soil - by weight
            unitLabel = 'lbs';
            minQty = 10;
            maxQty = 100;
        } else {
            // Default to cubic feet for other mediums
            unitLabel = 'cubic feet';
            minQty = 5;
            maxQty = 50;
        }
        
        const inventoryData = {
            item_type: 'medium',
            grow_medium_id: mediumData.grow_medium_id,
            current_quantity: 0, // Start with 0, user can update
            min_quantity: minQty,
            max_quantity: maxQty,
            unit_cost_usd: mediumData.cost_per_cubic_foot_usd || 0,
            unit_label: unitLabel
        };
        
        const response = await fetch(`${API_BASE_URL}/tables/inventory`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(inventoryData)
        });
        
        if (response.ok) {
            console.log(`Created inventory item for grow medium: ${mediumData.name}`);
            await refreshReferenceData();
        } else {
            console.warn('Failed to create inventory item for grow medium');
        }
    } catch (error) {
        console.error('Error creating inventory for grow medium:', error);
    }
}

// Load table data
async function loadTable(tableName) {
    currentTable = tableName;
    currentPageType = null;
    currentPage = 1;
    selectMode = false;
    selectedItems.clear();
    
    // Update navigation
    document.querySelectorAll('.nav-list a').forEach(link => {
        link.classList.remove('active');
        if (link.dataset.table === tableName) {
            link.classList.add('active');
        }
    });

    // Update page title
    const pageTitle = document.getElementById('pageTitle');
    const pageSubtitle = document.getElementById('pageSubtitle');
    const tableConfig = tableConfigs[tableName];
    
    if (pageTitle && pageSubtitle) {
        if (tableConfig) {
            pageTitle.textContent = formatTableName(tableName);
            pageSubtitle.textContent = 'Manage your data';
            const toolbar = document.getElementById('toolbar');
            if (toolbar) toolbar.style.display = 'flex';
        } else {
            pageTitle.textContent = formatTableName(tableName);
            pageSubtitle.textContent = 'View-only data';
            const toolbar = document.getElementById('toolbar');
            if (toolbar) toolbar.style.display = 'none';
        }
    }

    try {
        showLoading();
        updateStatus('Loading data...', 'loading');
        
        const response = await fetch(`${API_BASE_URL}/tables/${tableName}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        currentData = data;
        filteredData = [...data];
        
        if (data.length === 0) {
            updateStatus(`No data found in ${formatTableName(tableName)}`, 'success');
            displayEmptyState();
            return;
        }
        
        displayTable(data);
        updateStatus(`Loaded ${data.length} records from ${formatTableName(tableName)}`, 'success');
        
    } catch (error) {
        console.error('Error loading data:', error);
        updateStatus(`Error loading data: ${error.message}`, 'error');
        displayErrorState();
    } finally {
        hideLoading();
    }
}

// Display table data - SIMPLIFIED VERSION
function displayTable(data) {
    const tableContainer = document.getElementById('tableContainer');
    if (!tableContainer) {
        console.error('tableContainer element not found');
        return;
    }
    
    // Simple table display without complex reset logic
    if (data.length === 0) {
        displayEmptyState();
        return;
    }
    
    // Get column names from first row
    let columns = Object.keys(data[0]);
    
        // Filter out unwanted columns for specific tables
        if (currentTable === 'grow_mediums') {
            columns = columns.filter(col => col !== 'unit_label' && col !== 'created_at' && col !== 'updated_at');
        } else if (currentTable === 'seed_products') {
            columns = columns.filter(col => col !== 'seed_type' && col !== 'created_at' && col !== 'updated_at');
            
            // Reorder columns for seeds table
            const desiredOrder = [
                'seed_product_id',
                'name',
                'cost_per_oz_usd',
                'oz_per_sqft',
                'harvest_days',
                'yield_units_per_sqft',
                'temp_min_f',
                'temp_max_f',
                'compatible_mediums',
                'supplier_id',
                'supplier_sku'
            ];
            
            // Filter to only include columns that exist in the data
            const orderedColumns = desiredOrder.filter(col => columns.includes(col));
            // Add any remaining columns that weren't in the desired order
            const remainingColumns = columns.filter(col => !desiredOrder.includes(col));
            columns = [...orderedColumns, ...remainingColumns];
            
        } else if (currentTable === 'suppliers') {
            columns = columns.filter(col => col !== 'created_at' && col !== 'updated_at');
            
            // Reorder columns for suppliers table
            const desiredOrder = [
                'supplier_id',
                'name',
                'supplier_url'
            ];
            
            // Filter to only include columns that exist in the data
            const orderedColumns = desiredOrder.filter(col => columns.includes(col));
            // Add any remaining columns that weren't in the desired order
            const remainingColumns = columns.filter(col => !desiredOrder.includes(col));
            columns = [...orderedColumns, ...remainingColumns];
        }
    
    let html = `
        <div class="table-header">
            <div class="table-info">${formatTableName(currentTable)} - ${data.length} records</div>
            <div class="table-actions">
                <button class="btn btn-sm btn-outline" onclick="toggleSelectMode()">
                    <i class="fas fa-check-square"></i> Select
                </button>
            </div>
        </div>
        
        <div class="table-wrapper">
            <table id="dataTable">
                <thead>
                    <tr>
    `;
    
    // Add checkbox column if in select mode
    if (selectMode) {
        html += '<th><input type="checkbox" id="selectAll" onchange="toggleSelectAll()"></th>';
    }
    
    // Add data columns
    columns.forEach(column => {
        html += `<th>${formatColumnName(column)}</th>`;
    });
    
    // Add actions column
    if (tableConfigs[currentTable]) {
        html += '<th>Actions</th>';
    }
    
    html += `
                    </tr>
                </thead>
                <tbody>
    `;
    
    // Add data rows
    data.forEach((row, index) => {
        html += '<tr>';
        
        // Add checkbox if in select mode
        if (selectMode) {
            html += `<td><input type="checkbox" onchange="toggleRowSelection(${index})"></td>`;
        }
        
        // Add data cells
        columns.forEach(column => {
            let cellValue = row[column];
            
            // Special handling for supplier_id - show supplier name instead
            if (column === 'supplier_id' && currentTable === 'seed_products') {
                // Look up supplier name from reference data
                const supplier = referenceData.suppliers?.find(s => s.supplier_id == cellValue);
                cellValue = supplier ? supplier.name : cellValue;
            }
            
            html += `<td>${formatCellValue(cellValue)}</td>`;
        });
        
        // Add actions column
        if (tableConfigs[currentTable]) {
            html += `
                <td>
                    <button class="btn btn-sm btn-outline" onclick="editItem(${index})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteItem(${index})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
        }
        
        html += '</tr>';
    });
    
    html += `
                </tbody>
            </table>
        </div>
    `;
    
    tableContainer.innerHTML = html;
}

// Display empty state
function displayEmptyState() {
    const tableContainer = document.getElementById('tableContainer');
    if (!tableContainer) {
        console.error('tableContainer element not found');
        return;
    }
    
    tableContainer.innerHTML = `
        <div class="empty-state">
            <i class="fas fa-inbox" style="font-size: 3rem; color: #94a3b8; margin-bottom: 1rem;"></i>
            <h3>No data found</h3>
            <p>This table is empty. ${tableConfigs[currentTable] ? 'Click "Add New" to get started.' : 'No data available.'}</p>
        </div>
    `;
}

// Display error state
function displayErrorState() {
    const tableContainer = document.getElementById('tableContainer');
    if (!tableContainer) {
        console.error('tableContainer element not found');
        return;
    }
    
    tableContainer.innerHTML = `
        <div class="error-state">
            <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: #ef4444; margin-bottom: 1rem;"></i>
            <h3>Error loading data</h3>
            <p>There was a problem loading the data. Please try again.</p>
        </div>
    `;
}

// Format column names for display
function formatColumnName(columnName) {
    // Special cases for column names
    if (columnName === 'supplier_id') {
        // In seeds table, show as "Supplier Name", in suppliers table show as "Supplier ID"
        return currentTable === 'seed_products' ? 'Supplier Name' : 'Supplier ID';
    }
    
    return columnName
        .replace(/_/g, ' ')
        .replace(/\b\w/g, l => l.toUpperCase());
}

// Format table names
function formatTableName(tableName) {
    // Special cases for table names
    if (tableName === 'seed_products') {
        return 'Seeds';
    }
    
    return tableName
        .replace(/_/g, ' ')
        .replace(/\b\w/g, l => l.toUpperCase());
}

// Format cell values for display
function formatCellValue(value) {
    if (value === null || value === undefined) {
        return '-';
    }
    
    if (typeof value === 'number') {
        if (value % 1 !== 0) {
            return value.toFixed(2);
        }
        return value.toString();
    }
    
    if (typeof value === 'boolean') {
        return value ? 'Yes' : 'No';
    }
    
    // Format datetime fields (created_at, updated_at) to show only date and hr:mm
    if (typeof value === 'string' && (value.includes('T') || value.includes('Z'))) {
        try {
            const date = new Date(value);
            if (!isNaN(date.getTime())) {
                const dateStr = date.toLocaleDateString();
                const timeStr = date.toLocaleTimeString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit',
                    hour12: false 
                });
                return `${dateStr} ${timeStr}`;
            }
        } catch (e) {
            // If parsing fails, return original value
        }
    }
    
    if (typeof value === 'string' && value.length > 50) {
        return value.substring(0, 47) + '...';
    }
    
    return value.toString();
}

// Filter data based on search
function filterData(searchTerm) {
    if (!searchTerm.trim()) {
        filteredData = [...currentData];
    } else {
        const term = searchTerm.toLowerCase();
        filteredData = currentData.filter(row => {
            return Object.values(row).some(value => 
                value && value.toString().toLowerCase().includes(term)
            );
        });
    }
    
    currentPage = 1;
    displayTable(filteredData);
}

// Open add modal
async function openAddModal() {
    editingItem = null;
    
    const modalTitle = document.getElementById('modalTitle');
    const addModal = document.getElementById('addModal');
    const modalFooter = document.querySelector('.modal-footer');
    
    if (!modalTitle || !addModal) {
        console.error('Modal elements not found');
        return;
    }
    
    modalTitle.textContent = `Add New ${formatTableName(currentTable)}`;
    
    // Restore standard modal footer for regular add/edit modals
    if (modalFooter) {
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
            <button type="button" class="btn btn-danger" id="deleteButton" onclick="deleteItem()" style="display: none;">
                <i class="fas fa-trash"></i> Delete
            </button>
            <button type="submit" class="btn btn-primary" form="addForm">Save</button>
        `;
    }
    
    // Refresh reference data to ensure dropdowns are up-to-date
    await refreshReferenceData();
    
    generateForm();
    addModal.classList.add('show');
}

// Generate form fields
function generateForm(data = {}) {
    const formFields = document.getElementById('formFields');
    const config = tableConfigs[currentTable];
    
    if (!formFields) {
        console.error('formFields element not found');
        return;
    }
    
    if (!config) {
        console.error('No config found for table:', currentTable);
        return;
    }
    
    formFields.innerHTML = '';
    
    config.fields.forEach(field => {
        const group = document.createElement('div');
        group.className = 'form-group';
        
        const label = document.createElement('label');
        label.textContent = field.label;
        if (field.required) {
            label.innerHTML += ' <span style="color: #ef4444;">*</span>';
        }
        
        let input;
        
        if (field.type === 'select') {
            input = document.createElement('select');
            
            // Add default option
            const defaultOption = document.createElement('option');
            defaultOption.value = '';
            defaultOption.textContent = 'Select...';
            input.appendChild(defaultOption);
            
            if (field.options === 'suppliers' || field.options === 'systems' || field.options === 'seed_products' || field.options === 'grow_mediums' || field.options === 'trays') {
                // Populate with reference data
                const data = referenceData[field.options] || [];
                data.forEach(item => {
                    const option = document.createElement('option');
                    const primaryKey = Object.keys(item)[0];
                    option.value = item[primaryKey];
                    
                    // Create display text based on available fields
                    let displayText = '';
                    if (item.name) {
                        displayText = item.name;
                    } else if (item.supplier_id && item.seed_type) {
                        displayText = `${item.seed_type} - ${item.name || 'Unnamed'}`;
                    } else if (item.tray_id && item.tray_date) {
                        displayText = `Tray #${item.tray_id} (${item.tray_date})`;
                    } else {
                        displayText = `ID: ${item[primaryKey]}`;
                    }
                    
                    option.textContent = displayText;
                    input.appendChild(option);
                });
            } else if (Array.isArray(field.options)) {
                field.options.forEach(option => {
                    const opt = document.createElement('option');
                    opt.value = option;
                    opt.textContent = option;
                    input.appendChild(opt);
                });
            }
        } else if (field.type === 'multiselect') {
            input = document.createElement('select');
            input.multiple = true;
            input.size = 4; // Show 4 options at once
            input.style.minHeight = '100px';
            input.style.width = '100%';
            input.style.padding = '8px';
            input.style.border = '1px solid #d1d5db';
            input.style.borderRadius = '4px';
            input.style.backgroundColor = '#ffffff';
            
            if (field.options === 'suppliers' || field.options === 'systems' || field.options === 'seed_products' || field.options === 'grow_mediums' || field.options === 'trays') {
                // Populate with reference data
                const data = referenceData[field.options] || [];
                data.forEach(item => {
                    const option = document.createElement('option');
                    const primaryKey = Object.keys(item)[0];
                    option.value = item[primaryKey];
                    
                    // Create display text based on available fields
                    let displayText = '';
                    if (item.name) {
                        displayText = item.name;
                    } else if (item.supplier_id && item.seed_type) {
                        displayText = `${item.seed_type} - ${item.name || 'Unnamed'}`;
                    } else if (item.tray_id && item.tray_date) {
                        displayText = `Tray #${item.tray_id} (${item.tray_date})`;
                    } else {
                        displayText = `ID: ${item[primaryKey]}`;
                    }
                    
                    option.textContent = displayText;
                    input.appendChild(option);
                });
            } else if (Array.isArray(field.options)) {
                field.options.forEach(option => {
                    const opt = document.createElement('option');
                    opt.value = option;
                    opt.textContent = option;
                    input.appendChild(opt);
                });
            }
        } else if (field.type === 'radio') {
            // Create a container for radio buttons
            input = document.createElement('div');
            input.style.maxHeight = '150px';
            input.style.overflowY = 'auto';
            input.style.border = '1px solid #d1d5db';
            input.style.borderRadius = '4px';
            input.style.padding = '8px';
            input.style.backgroundColor = '#ffffff';
            
            if (field.options === 'suppliers' || field.options === 'systems' || field.options === 'seed_products' || field.options === 'grow_mediums' || field.options === 'trays') {
                // Populate with reference data
                const data = referenceData[field.options] || [];
                data.forEach(item => {
                    const radioContainer = document.createElement('div');
                    radioContainer.style.marginBottom = '4px';
                    
                    const radio = document.createElement('input');
                    radio.type = 'radio';
                    radio.name = field.name;
                    const primaryKey = Object.keys(item)[0];
                    radio.value = item[primaryKey];
                    
                    const label = document.createElement('label');
                    label.style.marginLeft = '8px';
                    label.style.cursor = 'pointer';
                    
                    // Create display text based on available fields
                    let displayText = '';
                    if (item.name) {
                        displayText = item.name;
                    } else if (item.supplier_id && item.seed_type) {
                        displayText = `${item.seed_type} - ${item.name || 'Unnamed'}`;
                    } else if (item.tray_id && item.tray_date) {
                        displayText = `Tray #${item.tray_id} (${item.tray_date})`;
                    } else {
                        displayText = `ID: ${item[primaryKey]}`;
                    }
                    
                    label.textContent = displayText;
                    
                    radioContainer.appendChild(radio);
                    radioContainer.appendChild(label);
                    input.appendChild(radioContainer);
                });
            } else if (Array.isArray(field.options)) {
                field.options.forEach(option => {
                    const radioContainer = document.createElement('div');
                    radioContainer.style.marginBottom = '4px';
                    
                    const radio = document.createElement('input');
                    radio.type = 'radio';
                    radio.name = field.name;
                    radio.value = option;
                    
                    const label = document.createElement('label');
                    label.style.marginLeft = '8px';
                    label.style.cursor = 'pointer';
                    label.textContent = option;
                    
                    radioContainer.appendChild(radio);
                    radioContainer.appendChild(label);
                    input.appendChild(radioContainer);
                });
            }
        } else if (field.type === 'checkbox') {
            // Create a container for checkboxes
            input = document.createElement('div');
            input.className = 'checkbox-group';
            input.style.maxHeight = '200px';
            input.style.overflowY = 'auto';
            
            if (field.options === 'suppliers' || field.options === 'systems' || field.options === 'seed_products' || field.options === 'grow_mediums' || field.options === 'trays') {
                // Populate with reference data
                const data = referenceData[field.options] || [];
                data.forEach(item => {
                    const checkboxContainer = document.createElement('div');
                    checkboxContainer.className = 'checkbox-item';
                    
                    const checkbox = document.createElement('input');
                    checkbox.type = 'checkbox';
                    checkbox.name = field.name;
                    const primaryKey = Object.keys(item)[0];
                    checkbox.value = item[primaryKey];
                    
                    const label = document.createElement('label');
                    label.style.cursor = 'pointer';
                    
                    // Create display text based on available fields
                    let displayText = '';
                    if (item.name) {
                        displayText = item.name;
                    } else if (item.supplier_id && item.seed_type) {
                        displayText = `${item.seed_type} - ${item.name || 'Unnamed'}`;
                    } else if (item.tray_id && item.tray_date) {
                        displayText = `Tray #${item.tray_id} (${item.tray_date})`;
                    } else {
                        displayText = `ID: ${item[primaryKey]}`;
                    }
                    
                    label.textContent = displayText;
                    
                    checkboxContainer.appendChild(checkbox);
                    checkboxContainer.appendChild(label);
                    input.appendChild(checkboxContainer);
                });
            } else if (Array.isArray(field.options)) {
                field.options.forEach(option => {
                    const checkboxContainer = document.createElement('div');
                    checkboxContainer.className = 'checkbox-item';
                    
                    const checkbox = document.createElement('input');
                    checkbox.type = 'checkbox';
                    checkbox.name = field.name;
                    checkbox.value = option;
                    
                    const label = document.createElement('label');
                    label.style.cursor = 'pointer';
                    label.textContent = option;
                    
                    checkboxContainer.appendChild(checkbox);
                    checkboxContainer.appendChild(label);
                    input.appendChild(checkboxContainer);
                });
            }
        } else if (field.type === 'textarea') {
            input = document.createElement('textarea');
        } else {
            input = document.createElement('input');
            input.type = field.type;
            if (field.step) input.step = field.step;
        }
        
        input.name = field.name;
        input.required = field.required;
        
        // Handle multiselect and radio values differently
        if (field.type === 'multiselect') {
            // For multiselect, we expect an array of values
            const selectedValues = data[field.name] || field.value || [];
            if (Array.isArray(selectedValues)) {
                Array.from(input.options).forEach(option => {
                    option.selected = selectedValues.includes(option.value);
                });
            }
        } else if (field.type === 'radio') {
            // For radio buttons, set the checked state
            const selectedValue = data[field.name] || field.value || '';
            const radioButtons = input.querySelectorAll('input[type="radio"]');
            radioButtons.forEach(radio => {
                radio.checked = radio.value === selectedValue;
            });
        } else if (field.type === 'checkbox') {
            // For checkboxes, set the checked state for multiple values
            const selectedValues = data[field.name] || field.value || [];
            const checkboxes = input.querySelectorAll('input[type="checkbox"]');
            checkboxes.forEach(checkbox => {
                checkbox.checked = Array.isArray(selectedValues) && selectedValues.includes(checkbox.value);
            });
        } else {
            input.value = data[field.name] || field.value || '';
        }
        
        // Make readonly fields non-editable
        if (field.readonly) {
            input.readOnly = true;
            input.classList.add('auto-calculated');
        }
        
        group.appendChild(label);
        group.appendChild(input);
        
        // Add automatic calculation for yield_units_per_sqft
        if (field.name === 'yield_units_per_sqft' && currentTable === 'seed_products') {
            // Add event listeners to calculate yield when oz_per_sqft changes
            const ozPerSqftInput = document.querySelector('input[name="oz_per_sqft"]');
            if (ozPerSqftInput) {
                const calculateYield = () => {
                    const ozPerSqft = parseFloat(ozPerSqftInput.value) || 0;
                    // Default calculation: assume 1 oz of seeds yields 2 units per sq ft
                    // This is a reasonable estimate for microgreens
                    const estimatedYield = ozPerSqft * 2; // 2 units per oz is a good average
                    if (ozPerSqft > 0 && !input.value) {
                        input.value = estimatedYield.toFixed(3);
                    }
                };
                
                ozPerSqftInput.addEventListener('input', calculateYield);
                ozPerSqftInput.addEventListener('change', calculateYield);
                
                // Calculate on initial load if oz_per_sqft has a value
                if (ozPerSqftInput.value) {
                    calculateYield();
                }
            }
        }
        
        // Add help text for multiselect fields
        if (field.type === 'multiselect') {
            const helpText = document.createElement('small');
            helpText.textContent = 'Hold Ctrl (or Cmd on Mac) to select multiple options';
            helpText.style.color = '#6b7280';
            helpText.style.fontSize = '0.875rem';
            helpText.style.marginTop = '4px';
            helpText.style.display = 'block';
            group.appendChild(helpText);
        }
        
        // Add help text for radio fields
        if (field.type === 'radio') {
            const helpText = document.createElement('small');
            helpText.textContent = 'Select one option from the list';
            helpText.style.color = '#6b7280';
            helpText.style.fontSize = '0.875rem';
            helpText.style.marginTop = '4px';
            helpText.style.display = 'block';
            group.appendChild(helpText);
        }
        
        // Add help text for checkbox fields
        if (field.type === 'checkbox') {
            const helpText = document.createElement('small');
            helpText.textContent = 'Select one or more options from the list';
            helpText.style.color = '#6b7280';
            helpText.style.fontSize = '0.875rem';
            helpText.style.marginTop = '4px';
            helpText.style.display = 'block';
            group.appendChild(helpText);
        }
        
        // Add help text for yield field
        if (field.name === 'yield_units_per_sqft') {
            const helpText = document.createElement('small');
            helpText.textContent = 'Automatically calculated based on oz per square foot (estimated 2 clamshells per oz). You can adjust this value manually if needed.';
            helpText.style.color = '#6b7280';
            helpText.style.fontSize = '0.875rem';
            helpText.style.marginTop = '4px';
            helpText.style.display = 'block';
            group.appendChild(helpText);
        }
        
        formFields.appendChild(group);
    });
    
    // Add cost calculation for trays
    if (currentTable === 'trays') {
        addTrayCostCalculation();
    }
    
    // Add total calculation for orders
    if (currentTable === 'orders') {
        addOrderCalculation();
    }
    
    // Show/hide delete button based on whether we're editing
    const deleteButton = document.getElementById('deleteButton');
    if (deleteButton) {
        deleteButton.style.display = editingItem ? 'inline-block' : 'none';
    }
}

// Add cost calculation functionality for trays
function addTrayCostCalculation() {
    const systemSelect = document.querySelector('select[name="system_id"]');
    const cubicFeetInput = document.querySelector('input[name="cubic_feet"]');
    const growMediumSelect = document.querySelector('select[name="grow_medium_id"]');
    const mediumCostInput = document.querySelector('input[name="medium_cost_usd"]');
    const seedProductSelect = document.querySelector('select[name="seed_product_id"]');
    const trayAreaInput = document.querySelector('input[name="tray_area_sqft"]');
    const sowOzInput = document.querySelector('input[name="sow_oz"]');
    
    if (!systemSelect || !cubicFeetInput || !growMediumSelect || !mediumCostInput || !seedProductSelect || !trayAreaInput || !sowOzInput) {
        console.warn('Required elements for calculation not found');
        return;
    }
    
    function calculateTrayArea() {
        const selectedSystemId = systemSelect.value;
        
        if (selectedSystemId) {
            // Find the selected system
            const systems = referenceData.systems || [];
            const selectedSystem = systems.find(system => 
                system.system_id == selectedSystemId
            );
            
            if (selectedSystem && selectedSystem.tray_width_inches && selectedSystem.tray_length_inches) {
                const widthInches = parseFloat(selectedSystem.tray_width_inches);
                const lengthInches = parseFloat(selectedSystem.tray_length_inches);
                
                // Convert inches to square feet
                const areaSqft = (widthInches * lengthInches) / 144; // 144 square inches per square foot
                trayAreaInput.value = areaSqft.toFixed(2);
                
                // Recalculate cubic feet and other dependent values
                calculateCubicFeet();
            } else {
                trayAreaInput.value = '';
            }
        } else {
            trayAreaInput.value = '';
        }
    }
    
    function calculateCubicFeet() {
        const selectedMediumId = growMediumSelect.value;
        const trayArea = parseFloat(trayAreaInput.value) || 0;
        
        if (selectedMediumId && trayArea > 0) {
            // Find the selected grow medium
            const growMediums = referenceData.grow_mediums || [];
            const selectedMedium = growMediums.find(medium => 
                medium.grow_medium_id == selectedMediumId
            );
            
            if (selectedMedium && selectedMedium.depth_inches) {
                const depthInches = parseFloat(selectedMedium.depth_inches);
                
                // Convert depth from inches to feet and calculate cubic feet
                const depthFeet = depthInches / 12;
                const cubicFeet = trayArea * depthFeet;
                cubicFeetInput.value = cubicFeet.toFixed(3);
                
                // Recalculate cost
                calculateCost();
            } else {
                cubicFeetInput.value = '';
            }
        } else {
            cubicFeetInput.value = '';
        }
    }
    
    function calculateCost() {
        const cubicFeet = parseFloat(cubicFeetInput.value) || 0;
        const selectedMediumId = growMediumSelect.value;
        
        if (cubicFeet > 0 && selectedMediumId) {
            // Find the selected grow medium
            const growMediums = referenceData.grow_mediums || [];
            const selectedMedium = growMediums.find(medium => 
                medium.grow_medium_id == selectedMediumId
            );
            
            if (selectedMedium && selectedMedium.cost_per_cubic_foot_usd) {
                const costPerCubicFoot = parseFloat(selectedMedium.cost_per_cubic_foot_usd);
                const totalCost = cubicFeet * costPerCubicFoot;
                mediumCostInput.value = totalCost.toFixed(4);
            } else {
                mediumCostInput.value = '';
            }
        } else {
            mediumCostInput.value = '';
        }
    }
    
    function calculateSowAmount() {
        const selectedSeedId = seedProductSelect.value;
        const trayArea = parseFloat(trayAreaInput.value) || 0;
        
        if (selectedSeedId && trayArea > 0) {
            // Find the selected seed product
            const seedProducts = referenceData.seed_products || [];
            const selectedSeed = seedProducts.find(seed => 
                seed.seed_product_id == selectedSeedId
            );
            
            if (selectedSeed && selectedSeed.oz_per_sqft) {
                const ozPerSqft = parseFloat(selectedSeed.oz_per_sqft);
                const totalSowOz = trayArea * ozPerSqft;
                sowOzInput.value = totalSowOz.toFixed(3);
            } else {
                sowOzInput.value = '';
            }
        } else {
            sowOzInput.value = '';
        }
    }
    
    // Add event listeners
    systemSelect.addEventListener('change', calculateTrayArea);
    growMediumSelect.addEventListener('change', calculateCubicFeet);
    seedProductSelect.addEventListener('change', calculateSowAmount);
    
    // Calculate initial values if already set
    calculateTrayArea();
    calculateCubicFeet();
    calculateSowAmount();
}

// Add order total calculation functionality
function addOrderCalculation() {
    const quantityInput = document.querySelector('input[name="quantity_ordered"]');
    const unitPriceInput = document.querySelector('input[name="unit_price_usd"]');
    const totalAmountInput = document.querySelector('input[name="total_amount_usd"]');
    
    if (!quantityInput || !unitPriceInput || !totalAmountInput) {
        console.warn('Required elements for order calculation not found');
        return;
    }
    
    function calculateTotal() {
        const quantity = parseFloat(quantityInput.value) || 0;
        const unitPrice = parseFloat(unitPriceInput.value) || 0;
        const total = quantity * unitPrice;
        totalAmountInput.value = total.toFixed(2);
    }
    
    // Add event listeners
    quantityInput.addEventListener('input', calculateTotal);
    unitPriceInput.addEventListener('input', calculateTotal);
    
    // Calculate initial value if already set
    calculateTotal();
}

// Update seed product yield data based on actual tray results
// Note: Yield per square foot is now manually entered by users
// This provides more accurate and intentional yield planning

// Save inventory edit (dedicated function to avoid validation issues)
async function saveInventoryEdit(inventoryId) {
    console.log('=== saveInventoryEdit called for inventory ID:', inventoryId, '===');
    console.log('This should NOT call saveItem() function');
    
    const formDiv = document.getElementById('inventoryEditForm');
    if (!formDiv) {
        console.error('Inventory edit form not found');
        updateStatus('Error: Form not found', 'error');
        return;
    }
    
    // Get form data directly from input elements
    const data = {
        current_quantity: document.getElementById('current_quantity').value,
        min_quantity: document.getElementById('min_quantity').value,
        max_quantity: document.getElementById('max_quantity').value
    };
    
    console.log('Inventory edit data:', data);
    
    // Prepare the update data (only the editable fields)
    const updateData = {
        current_quantity: parseFloat(data.current_quantity),
        min_quantity: parseFloat(data.min_quantity),
        max_quantity: parseFloat(data.max_quantity)
    };
    
    console.log('Sending update data:', updateData);
    
    try {
        showLoading();
        updateStatus('Updating inventory item...', 'loading');
        
        const response = await fetch(`${API_BASE_URL}/tables/inventory/${inventoryId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updateData)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        console.log('Inventory update result:', result);
        
        updateStatus('Inventory item updated successfully!', 'success');
        closeModal();
        
        // Reload the inventory dashboard
        if (currentPageType === 'inventory-dashboard') {
            await loadInventoryDashboard();
        }
        
    } catch (error) {
        console.error('Error updating inventory item:', error);
        updateStatus(`Error updating inventory item: ${error.message}`, 'error');
    }
}

// Save item
async function saveItem() {
    console.log('=== saveItem() called ===');
    console.log('currentTable:', currentTable);
    console.log('editingItem:', editingItem);
    console.log('This should NOT be called for inventory edits!');
    
    let form = document.getElementById('addForm');
    console.log('Default form found:', form);
    
    // Check for custom inventory edit form
    if (!form && document.getElementById('inventoryEditForm')) {
        form = document.getElementById('inventoryEditForm');
        currentTable = 'inventory'; // Set table for inventory edits
        console.log('Using inventory edit form:', form);
    }
    
    // Check for tray seed form
    if (!form && document.getElementById('traySeedForm')) {
        form = document.getElementById('traySeedForm');
        currentTable = 'trays'; // Set table for tray creation
    }
    
    // Check for tray management form
    if (!form && document.getElementById('trayManagementForm')) {
        form = document.getElementById('trayManagementForm');
        currentTable = 'trays'; // Set table for tray updates
    }
    
    if (!form) {
        console.error('Form not found');
        updateStatus('Error: Form not found', 'error');
        return;
    }
    
    console.log('Form found, processing data...');
    const formData = new FormData(form);
    let data = Object.fromEntries(formData.entries());
    
    // For inventory edits, only send the editable fields
    if (currentTable === 'inventory' && editingItem) {
        const inventoryData = {
            current_quantity: data.current_quantity,
            min_quantity: data.min_quantity,
            max_quantity: data.max_quantity
        };
        console.log('Filtered inventory data:', inventoryData);
        data = inventoryData;
        
        // Skip validation for inventory edits since we're only updating specific fields
        console.log('Skipping validation for inventory edit');
    } else {
        // Only validate required fields for new items, not edits
        const config = tableConfigs[currentTable];
        if (config) {
            const requiredFields = config.fields.filter(field => field.required);
            console.log('Required fields:', requiredFields);
            const missingFields = requiredFields.filter(field => {
                const value = data[field.name];
                console.log(`Checking field ${field.name}: value="${value}", type=${typeof value}`);
                if (field.type === 'multiselect' || field.type === 'checkbox') {
                    return !value || !Array.isArray(value) || value.length === 0;
                }
                return !value || value.trim() === '';
            });
            
            console.log('Missing fields:', missingFields);
            if (missingFields.length > 0) {
                const fieldNames = missingFields.map(field => field.label).join(', ');
                updateStatus(`Please fill in required fields: ${fieldNames}`, 'error');
                return;
            }
        }
    }
    
    console.log('Form data:', data);
    console.log('Current table:', currentTable);
    console.log('Editing item:', editingItem);
    console.log('item_type value:', data.item_type);
    
    // Handle multiselect fields
    const multiselectFields = document.querySelectorAll('select[multiple]');
    multiselectFields.forEach(select => {
        const selectedValues = Array.from(select.selectedOptions).map(option => option.value);
        data[select.name] = selectedValues;
    });
    
    // Handle checkbox fields
    const checkboxFields = document.querySelectorAll('input[type="checkbox"]');
    const checkboxGroups = {};
    checkboxFields.forEach(checkbox => {
        if (!checkboxGroups[checkbox.name]) {
            checkboxGroups[checkbox.name] = [];
        }
        if (checkbox.checked) {
            checkboxGroups[checkbox.name].push(checkbox.value);
        }
    });
    Object.keys(checkboxGroups).forEach(name => {
        data[name] = checkboxGroups[name];
    });
    
    
    // Convert numeric fields
    const numericFields = ['cost_per_oz_usd', 'oz_per_sqft', 'harvest_days', 'yield_units_per_sqft',
                          'temp_min_f', 'temp_max_f', 'sow_oz', 'yield_units', 
                          'sell_price_per_unit_usd', 'current_quantity', 'min_quantity', 'max_quantity', 
                          'units_sold', 'tray_capacity', 'cubic_feet', 'medium_cost_usd', 'tray_area_sqft', 
                          'cost_per_cubic_foot_usd', 'tray_width_inches', 'tray_length_inches'];
    
    Object.keys(data).forEach(key => {
        if (numericFields.includes(key) && data[key] !== '') {
            data[key] = parseFloat(data[key]);
        }
    });
    
    // Convert item_type to lowercase for database
    if (data.item_type) {
        data.item_type = data.item_type.toLowerCase();
    }
    
    // Handle tray seed form - add system_id and tray_slot
    if (window.currentTraySlot && window.currentSystemId) {
        data.system_id = window.currentSystemId;
        data.tray_slot = window.currentTraySlot;
    }
    
    // Handle tray management form - update existing tray
    if (window.currentTrayId && window.currentSystemId) {
        editingItem = { tray_id: window.currentTrayId };
    }
    
    // Convert foreign key fields to integers
    const foreignKeyFields = ['supplier_id', 'seed_product_id', 'grow_medium_id', 'system_id', 'tray_id'];
    Object.keys(data).forEach(key => {
        if (foreignKeyFields.includes(key) && data[key] !== '') {
            data[key] = parseInt(data[key]);
        }
    });
    
    // Automatically set unit_label to 'cubic feet' for grow mediums and inventory
    if (currentTable === 'grow_mediums' || currentTable === 'inventory') {
        data.unit_label = 'cubic feet';
    }
    
    // Calculate medium cost and sow amount for trays
    if (currentTable === 'trays') {
        // Calculate medium cost
        if (data.grow_medium_id && data.cubic_feet) {
            const growMediums = referenceData.grow_mediums || [];
            const selectedMedium = growMediums.find(medium => 
                medium.grow_medium_id == data.grow_medium_id
            );
            
            if (selectedMedium && selectedMedium.cost_per_cubic_foot_usd) {
                const costPerCubicFoot = parseFloat(selectedMedium.cost_per_cubic_foot_usd);
                const totalCost = parseFloat(data.cubic_feet) * costPerCubicFoot;
                data.medium_cost_usd = totalCost;
            }
        }
        
        // Calculate sow amount
        if (data.seed_product_id && data.tray_area_sqft) {
            const seedProducts = referenceData.seed_products || [];
            const selectedSeed = seedProducts.find(seed => 
                seed.seed_product_id == data.seed_product_id
            );
            
            if (selectedSeed && selectedSeed.oz_per_sqft) {
                const ozPerSqft = parseFloat(selectedSeed.oz_per_sqft);
                const totalSowOz = parseFloat(data.tray_area_sqft) * ozPerSqft;
                data.sow_oz = totalSowOz;
            }
        }
        
        // Calculate yield units per oz for seed product if yield_units is provided
        if (data.seed_product_id && data.sow_oz && data.yield_units) {
            const sowOz = parseFloat(data.sow_oz);
            const yieldUnits = parseFloat(data.yield_units);
            
            // Note: Yield per square foot is now manually managed by users
            // This allows for more accurate and intentional yield planning
        }
    }
    
    try {
        showLoading();
        
        const url = editingItem 
            ? `${API_BASE_URL}/tables/${currentTable}/${editingItem[Object.keys(editingItem)[0]]}`
            : `${API_BASE_URL}/tables/${currentTable}`;
        
        const method = editingItem ? 'PUT' : 'POST';
        
        console.log('Making API request:', { url, method, data });
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        console.log('API response status:', response.status);
        console.log('API response ok:', response.ok);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('API error:', errorData);
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        console.log('API response result:', result);
        
        console.log('Closing modal...');
        closeModal();
        
        console.log('Reloading inventory dashboard...');
        // If we're on a dashboard page, reload it instead of the table
        if (currentPageType === 'systems-dashboard') {
            await loadSystemsDashboard();
        } else if (currentPageType === 'sales-dashboard') {
            await loadSalesDashboard();
        } else if (currentPageType === 'orders') {
            await loadOrdersPage();
        } else if (currentPageType === 'fulfilled-orders') {
            await loadFulfilledOrdersPage();
        } else if (currentPageType === 'inventory-dashboard') {
            await loadInventoryDashboard();
        } else if (currentPageType === 'system-trays' && window.currentSystemId) {
            // Reload the current system's tray view after adding tray
            await viewSystemTrays(window.currentSystemId);
        } else if (window.currentTraySlot && window.currentSystemId) {
            // Reload the current system's tray view after adding tray
            await viewSystemTrays(window.currentSystemId);
            // Clear tray variables
            window.currentTraySlot = null;
            window.currentSystemId = null;
        } else if (window.currentTrayId && window.currentSystemId) {
            // Reload systems dashboard after updating tray
            await viewSystemTrays(window.currentSystemId);
            // Clear tray variables
            window.currentTrayId = null;
            window.currentSystemId = null;
        } else {
        refreshData();
        }
        
        // Auto-create inventory items for seeds and grow mediums
        if (currentTable === 'seed_products' && !editingItem) {
            await createInventoryForSeed(data);
        } else if (currentTable === 'grow_mediums' && !editingItem) {
            await createInventoryForMedium(data);
        }
        
        refreshReferenceData();
        updateStatus(`${editingItem ? 'Updated' : 'Added'} ${formatTableName(currentTable)} successfully`, 'success');
        
    } catch (error) {
        console.error('Error saving item:', error);
        updateStatus(`Error saving item: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

// Edit item
function editItem(index) {
    editingItem = currentData[index];
    document.getElementById('modalTitle').textContent = `Edit ${formatTableName(currentTable)}`;
    
    // Restore standard modal footer for regular edit modals
    const modalFooter = document.querySelector('.modal-footer');
    if (modalFooter) {
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
            <button type="button" class="btn btn-danger" id="deleteButton" onclick="deleteItem()" style="display: none;">
                <i class="fas fa-trash"></i> Delete
            </button>
            <button type="submit" class="btn btn-primary" form="addForm">Save</button>
        `;
    }
    
    generateForm(editingItem);
    document.getElementById('addModal').classList.add('show');
}

// Delete item
async function deleteItem(index) {
    const item = currentData[index];
    const primaryKey = Object.keys(item)[0];
    
    // Special handling for systems - check for associated trays
    if (currentTable === 'systems') {
        try {
            showLoading();
            updateStatus('Checking for associated trays...', 'loading');
            
            // Check if this system has any trays
            const traysResponse = await fetch(`${API_BASE_URL}/tables/trays`);
            if (!traysResponse.ok) {
                throw new Error(`HTTP error! status: ${traysResponse.status}`);
            }
            
            const allTrays = await traysResponse.json();
            const systemTrays = allTrays.filter(tray => tray.system_id == item[primaryKey]);
            
            if (systemTrays.length > 0) {
                hideLoading();
                const confirmMessage = `This system has ${systemTrays.length} tray(s). Deleting the system will also delete all associated trays. Are you sure you want to continue?`;
                if (!confirm(confirmMessage)) {
                    return;
                }
                
                showLoading();
                updateStatus('Deleting trays first...', 'loading');
                
                // Delete all trays first
                for (const tray of systemTrays) {
                    const trayResponse = await fetch(`${API_BASE_URL}/tables/trays/${tray.tray_id}`, {
                        method: 'DELETE'
                    });
                    if (!trayResponse.ok) {
                        throw new Error(`Failed to delete tray ${tray.tray_id}: ${trayResponse.status}`);
                    }
                }
                
                updateStatus('Trays deleted, now deleting system...', 'loading');
            }
        } catch (error) {
            hideLoading();
            console.error('Error checking/deleting trays:', error);
            updateStatus(`Error: ${error.message}`, 'error');
            return;
        }
    } else {
        // Regular confirmation for other tables
        if (!confirm(`Are you sure you want to delete this ${formatTableName(currentTable)}?`)) {
            return;
        }
    }
    
    try {
        if (currentTable !== 'systems') {
            showLoading();
        }
        
        const response = await fetch(`${API_BASE_URL}/tables/${currentTable}/${item[primaryKey]}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        // If we're on a dashboard page, reload it instead of the table
        if (currentPageType === 'systems-dashboard') {
            await loadSystemsDashboard();
        } else if (currentPageType === 'sales-dashboard') {
            await loadSalesDashboard();
        } else if (currentPageType === 'orders') {
            await loadOrdersPage();
        } else if (currentPageType === 'fulfilled-orders') {
            await loadFulfilledOrdersPage();
        } else if (currentPageType === 'inventory-dashboard') {
            await loadInventoryDashboard();
        } else if (currentPageType === 'system-trays' && window.currentSystemId) {
            // Reload the current system's tray view after deleting item
            await viewSystemTrays(window.currentSystemId);
        } else if (currentTable === 'systems') {
            // If deleting from systems table, reload the systems dashboard
            await loadSystemsDashboard();
        } else {
            refreshData();
        }
        
        // Auto-create inventory items for seeds and grow mediums
        if (currentTable === 'seed_products' && !editingItem) {
            await createInventoryForSeed(data);
        } else if (currentTable === 'grow_mediums' && !editingItem) {
            await createInventoryForMedium(data);
        }
        
        refreshReferenceData();
        updateStatus(`Deleted ${formatTableName(currentTable)} successfully`, 'success');
        
        // Close modal after successful deletion
        closeModal();
        
    } catch (error) {
        console.error('Error deleting item:', error);
        updateStatus(`Error deleting item: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

// Close modal
function closeModal() {
    document.getElementById('addModal').classList.remove('show');
    editingItem = null;
    
    // Clean up modal data
    window.currentModalSeeds = null;
    window.currentModalSupportedMediums = null;
    window.seedSelectHandler = null;
    
    // Clear tray variables
    window.currentTraySlot = null;
    window.currentSystemId = null;
    window.currentTrayId = null;
    
    // Clear harvest variables
    window.currentHarvestTray = null;
    window.currentHarvestSeed = null;
    window.currentHarvestSystemId = null;
    
    // Clear deletion variables
    window.currentDeletionTray = null;
    window.currentDeletionSystemId = null;
    
    // Clear modal content to prevent interference between different modal types
    // But preserve the essential structure (formFields div)
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.querySelector('.modal-body');
    const modalFooter = document.querySelector('.modal-footer');
    
    if (modalTitle) modalTitle.textContent = '';
    if (modalBody) {
        // Clear the modal body but preserve the form structure
        modalBody.innerHTML = `
            <form id="addForm" onsubmit="event.preventDefault(); saveItem().catch(console.error);">
                <div id="formFields"></div>
            </form>
        `;
    }
    if (modalFooter) {
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
            <button type="button" class="btn btn-danger" id="deleteButton" onclick="deleteItem()" style="display: none;">
                <i class="fas fa-trash"></i> Delete
            </button>
            <button type="submit" class="btn btn-primary" form="addForm">Save</button>
        `;
    }
}

// Delete item from edit modal
async function deleteItem() {
    if (!editingItem) {
        console.error('No item selected for deletion');
        return;
    }
    
    const primaryKey = Object.keys(editingItem)[0];
    const itemId = editingItem[primaryKey];
    
    // Special handling for systems - check for associated trays
    if (currentTable === 'systems') {
        try {
            const traysResponse = await fetch(`${API_BASE_URL}/tables/trays`);
            if (traysResponse.ok) {
                const trays = await traysResponse.json();
                const systemTrays = trays.filter(tray => tray.system_id == itemId);
                
                if (systemTrays.length > 0) {
                    if (!confirm(`This system has ${systemTrays.length} associated tray(s). Deleting the system will also delete all associated trays. Are you sure you want to continue?`)) {
                        return;
                    }
                }
            }
        } catch (error) {
            console.error('Error checking for associated trays:', error);
        }
    }
    
    if (!confirm(`Are you sure you want to delete this ${formatTableName(currentTable)}?`)) {
        return;
    }
    
    try {
        showLoading();
        
        const response = await fetch(`${API_BASE_URL}/tables/${currentTable}/${itemId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        
        closeModal();
        
        // If we're on a dashboard page, reload it instead of the table
        if (currentPageType === 'systems-dashboard') {
            await loadSystemsDashboard();
        } else if (currentPageType === 'sales-dashboard') {
            await loadSalesDashboard();
        } else if (currentPageType === 'orders') {
            await loadOrdersPage();
        } else if (currentPageType === 'fulfilled-orders') {
            await loadFulfilledOrdersPage();
        } else if (currentPageType === 'inventory-dashboard') {
            await loadInventoryDashboard();
        } else if (currentPageType === 'system-trays' && window.currentSystemId) {
            // Reload the current system's tray view after deleting item
            await viewSystemTrays(window.currentSystemId);
        } else {
            refreshData();
        }
        
        updateStatus(`Deleted ${formatTableName(currentTable)} successfully`, 'success');
        
    } catch (error) {
        console.error('Error deleting item:', error);
        hideLoading();
        showError(`Failed to delete ${formatTableName(currentTable)}: ${error.message}`);
    }
}

// Refresh data
function refreshData() {
    if (currentTable) {
        loadTable(currentTable);
    }
}







// Refresh reference data for dropdowns
async function refreshReferenceData() {
    try {
        const referenceTables = ['suppliers', 'systems', 'seed_products', 'grow_mediums', 'trays'];
        
        for (const table of referenceTables) {
            try {
                const response = await fetch(`${API_BASE_URL}/tables/${table}`);
                if (response.ok) {
                    const data = await response.json();
                    referenceData[table] = data;
                }
            } catch (error) {
                console.warn(`Failed to refresh reference data for ${table}:`, error);
            }
        }
    } catch (error) {
        console.error('Error refreshing reference data:', error);
    }
}

// Show/hide loading
function showLoading() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        loadingOverlay.classList.add('show');
    }
}

function hideLoading() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        loadingOverlay.classList.remove('show');
    }
}

// Update status
function updateStatus(message, type = 'success') {
    const statusIndicator = document.getElementById('statusIndicator');
    if (!statusIndicator) {
        console.error('statusIndicator element not found');
        return;
    }
    
    const icon = statusIndicator.querySelector('i');
    const text = statusIndicator.querySelector('span');
    
    if (!icon || !text) {
        console.error('Status indicator icon or text element not found');
        return;
    }
    
    text.textContent = message;
    statusIndicator.className = `status-indicator ${type}`;
    
    if (type === 'success') {
        icon.className = 'fas fa-circle';
    } else if (type === 'loading') {
        icon.className = 'fas fa-spinner fa-spin';
    } else if (type === 'error') {
        icon.className = 'fas fa-exclamation-triangle';
    }
}

// Show error message
function showError(message) {
    updateStatus(message, 'error');
    console.error(message);
}

// Bulk operations and pagination functions
function toggleSelectMode() {
    selectMode = !selectMode;
    selectedItems.clear();
    if (currentData.length > 0) {
        displayTable(currentData);
    }
}

function toggleSelectAll() {
    const selectAll = document.getElementById('selectAll');
    const checkboxes = document.querySelectorAll('tbody input[type="checkbox"]');
    
    checkboxes.forEach((checkbox, index) => {
        checkbox.checked = selectAll.checked;
        if (selectAll.checked) {
            selectedItems.add(index);
        } else {
            selectedItems.delete(index);
        }
    });
}

function toggleRowSelection(index) {
    if (selectedItems.has(index)) {
        selectedItems.delete(index);
    } else {
        selectedItems.add(index);
    }
}

function exportData() {
    if (currentData.length === 0) return;
    
    const csv = convertToCSV(currentData);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentTable}_export.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
}

function convertToCSV(data) {
    if (data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const csvHeaders = headers.join(',');
    
    const csvRows = data.map(row => {
        return headers.map(header => {
            const value = row[header];
            return typeof value === 'string' && value.includes(',') 
                ? `"${value}"` 
                : value;
        }).join(',');
    });
    
    return [csvHeaders, ...csvRows].join('\n');
}

function bulkDelete() {
    if (selectedItems.size === 0) return;
    
    if (!confirm(`Are you sure you want to delete ${selectedItems.size} items?`)) {
        return;
    }
    
    // Implementation for bulk delete
    console.log('Bulk delete not yet implemented');
}

function changePage(direction) {
    const totalPages = Math.ceil(currentData.length / itemsPerPage);
    const newPage = currentPage + direction;
    
    if (newPage >= 1 && newPage <= totalPages) {
        currentPage = newPage;
        displayTable(currentData);
    }
}

// Mobile Scanner Functions
function openMobileScanner() {
    // Try to open the React Native app via deep link
    const customScheme = 'plantos://scan';
    const appStoreUrl = '#'; // App not yet in store
    const playStoreUrl = '#'; // App not yet in store
    
    // Detect device type
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isAndroid = /Android/.test(navigator.userAgent);
    
    // Try to open the app
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = customScheme;
    document.body.appendChild(iframe);
    
    // After a delay, show fallback options
    setTimeout(() => {
        document.body.removeChild(iframe);
        
        const message = `
            <div style="padding: 20px; text-align: center;">
                <h3>📱 NFC Tray Scanner App</h3>
                <p><strong>The mobile app is ready for development testing!</strong></p>
                
                <div style="background: #f0f8ff; border: 1px solid #007AFF; border-radius: 8px; padding: 15px; margin: 15px 0;">
                    <h4 style="margin: 0 0 10px 0; color: #007AFF;">🚀 How to Test the App:</h4>
                    <ol style="text-align: left; margin: 10px 0; padding-left: 20px;">
                        <li>Open terminal in your plantOS directory</li>
                        <li>Run: <code>cd MobileTrays</code></li>
                        <li>For iOS: <code>npm run ios</code> (needs iPhone)</li>
                        <li>For Android: <code>npm run android</code></li>
                    </ol>
                </div>
                
                <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 8px; padding: 15px; margin: 15px 0;">
                    <h4 style="margin: 0 0 10px 0; color: #856404;">⚠️ Requirements:</h4>
                    <ul style="text-align: left; margin: 10px 0; padding-left: 20px; color: #856404;">
                        <li><strong>iOS:</strong> Physical iPhone (simulator doesn't support NFC)</li>
                        <li><strong>Android:</strong> Physical Android phone with NFC</li>
                        <li><strong>NFC Tags:</strong> Get NFC stickers/tags to attach to trays</li>
                    </ul>
                </div>
                
                <p style="font-size: 14px; color: #666; margin-top: 20px;">
                    The app will scan NFC tags and send data to your plantOS backend at <strong>localhost:80</strong>
                </p>
                
                <div style="margin-top: 20px;">
                    <button onclick="showQRCode()" style="padding: 10px 20px; background: #28a745; color: white; border: none; border-radius: 5px; cursor: pointer;">
                        📱 Show Development Info
                    </button>
                </div>
            </div>
        `;
        
        showModal('Mobile Scanner', message);
    }, 1500);
}

function showQRCode() {
    const qrMessage = `
        <div style="padding: 20px; text-align: center;">
            <h3>📱 Development Setup</h3>
            <p>The NFC Tray Scanner app is ready for development testing!</p>
            
            <div style="background: #e8f5e8; border: 1px solid #28a745; border-radius: 8px; padding: 15px; margin: 15px 0;">
                <h4 style="margin: 0 0 10px 0; color: #155724;">✅ What's Ready:</h4>
                <ul style="text-align: left; margin: 10px 0; padding-left: 20px; color: #155724;">
                    <li>React Native app created in <code>MobileTrays/</code></li>
                    <li>NFC scanning functionality implemented</li>
                    <li>Backend API endpoint working (<code>/api/scan</code>)</li>
                    <li>Database schema ready (<code>nfc_scans</code> table)</li>
                    <li>Website integration complete</li>
                </ul>
            </div>
            
            <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 8px; padding: 15px; margin: 15px 0;">
                <h4 style="margin: 0 0 10px 0; color: #856404;">🚀 Next Steps:</h4>
                <ol style="text-align: left; margin: 10px 0; padding-left: 20px; color: #856404;">
                    <li>Get NFC tags/stickers from Amazon or electronics store</li>
                    <li>Attach tags to your plant trays</li>
                    <li>Run app on physical phone (not simulator)</li>
                    <li>Scan tags and see data in plantOS backend</li>
                </ol>
            </div>
            
            <div style="background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 8px; padding: 15px; margin: 15px 0;">
                <h4 style="margin: 0 0 10px 0; color: #495057;">📋 Commands to Run:</h4>
                <div style="background: #f1f3f4; padding: 10px; border-radius: 4px; font-family: monospace; text-align: left;">
                    cd MobileTrays<br>
                    npm run ios&nbsp;&nbsp;&nbsp;&nbsp;# For iPhone<br>
                    npm run android # For Android
                </div>
            </div>
            
            <p style="font-size: 14px; color: #666; margin-top: 20px;">
                <strong>Note:</strong> The app is not in the App Store yet - it's for development testing only.
            </p>
        </div>
    `;
    
    showModal('Development Info', qrMessage);
}

// Helper function to show modal (assuming you have a modal system)
function showModal(title, content) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('mobile-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'mobile-modal';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
            background: rgba(0,0,0,0.5); z-index: 10000; display: flex; 
            align-items: center; justify-content: center;
        `;
        document.body.appendChild(modal);
    }
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 12px; max-width: 500px; width: 90%; max-height: 80vh; overflow-y: auto;">
            <div style="padding: 20px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center;">
                <h2 style="margin: 0;">${title}</h2>
                <button onclick="closeModal()" style="background: none; border: none; font-size: 24px; cursor: pointer;">&times;</button>
            </div>
            <div style="padding: 0;">
                ${content}
            </div>
        </div>
    `;
    
    modal.style.display = 'flex';
}

function closeModal() {
    const modal = document.getElementById('mobile-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}