// Express.js server setup
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config({ path: '../.env' });

const { testConnection, query } = require('./database');
const rfidManager = require('./rfid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
// Temporarily disable helmet to fix JavaScript execution issues
// app.use(helmet());
app.use(cors({
    origin: true, // Allow all origins for development
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from frontend
app.use(express.static('../frontend'));

// Health check endpoint
app.get('/health', async (req, res) => {
    try {
        await testConnection();
        res.status(200).json({ 
            status: 'healthy', 
            timestamp: new Date().toISOString(),
            uptime: process.uptime()
        });
    } catch (error) {
        res.status(503).json({ 
            status: 'unhealthy', 
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Serve frontend at root
app.get('/', (req, res) => {
    res.sendFile('index.html', { root: '../frontend' });
});

// Serve customer order page
app.get('/order', (req, res) => {
    res.sendFile('order.html', { root: '../frontend' });
});

// Basic API routes
app.get('/api-info', (req, res) => {
    res.json({ 
        message: 'Plantos API Server', 
        version: '1.0.0',
        endpoints: {
            health: '/health',
            api: '/api',
            frontend: '/',
            customerOrder: '/order',
            rfid: '/api/rfid'
        }
    });
});

// API routes
app.get('/api', (req, res) => {
    res.json({ 
        message: 'Plantos API', 
        version: '1.0.0',
        availableEndpoints: [
            'GET /health',
            'GET /api',
            'GET /api/tables/:tableName',
            'POST /api/tables/:tableName',
            'PUT /api/tables/:tableName/:id',
            'DELETE /api/tables/:tableName/:id',
            'POST /api/scan'
        ]
    });
});

// NFC Scan endpoint for mobile app
app.post('/api/scan', async (req, res) => {
    try {
        console.log('📱 NFC Scan request received:', req.body);
        
        const { tagId, payload, scannedAt, deviceType, source } = req.body;
        
        // Validate required fields
        if (!tagId) {
            return res.status(400).json({ 
                error: 'tagId is required',
                message: 'Please provide a valid tag ID'
            });
        }

        // Log the scan to database
        const scanData = {
            tag_id: tagId,
            payload: payload || null,
            scanned_at: scannedAt || new Date().toISOString(),
            device_type: deviceType || 'mobile',
            source: source || 'nfc-scanner',
            user_agent: req.headers['user-agent'] || null,
            ip_address: req.ip || req.connection.remoteAddress
        };

        console.log('📱 Inserting scan data:', scanData);

        // Insert scan record
        await query(`
            INSERT INTO nfc_scans (tag_id, payload, scanned_at, device_type, source, user_agent, ip_address)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [
            scanData.tag_id,
            scanData.payload,
            scanData.scanned_at,
            scanData.device_type,
            scanData.source,
            scanData.user_agent,
            scanData.ip_address
        ]);

        console.log('📱 Scan record inserted successfully');

        // Check if this NFC tag is associated with a tray
        const trayResult = await query(`
            SELECT * FROM trays WHERE nfc_tag_id = $1
        `, [tagId]);

        console.log('📱 Tray lookup result:', trayResult.rows.length, 'rows found');

        const response = {
            success: true,
            message: 'NFC scan recorded successfully',
            scanId: scanData.tag_id,
            timestamp: scanData.scanned_at,
            tray: trayResult.rows.length > 0 ? trayResult.rows[0] : null,
            found: trayResult.rows.length > 0
        };

        console.log(`📱 NFC Scan: ${tagId} - ${response.found ? 'Tray found' : 'No tray associated'}`);
        res.json(response);

    } catch (error) {
        console.error('📱 Scan endpoint error:', error);
        console.error('📱 Error details:', error.message, error.stack);
        res.status(500).json({ 
            error: 'Internal server error',
            message: 'Failed to process NFC scan data'
        });
    }
});

// Get table data endpoint
app.get('/api/tables/:tableName', async (req, res) => {
    const { tableName } = req.params;
    
    // Validate table name to prevent SQL injection
    const allowedTables = [
        'suppliers', 'seed_products', 'grow_mediums', 'systems', 'trays',
        'inventory', 'sales', 'inventory_movements', 'seed_product_mediums',
        'demand_analysis', 'medium_usage_analysis', 'sellable_products', 'waste',
        'orders', 'fulfilled_orders'
    ];
    
    if (!allowedTables.includes(tableName)) {
        return res.status(400).json({ 
            error: 'Invalid table name',
            allowedTables: allowedTables
        });
    }
    
    try {
        // Parse query parameters
        const { limit, order } = req.query;
        
        // Build ORDER BY clause
        let orderClause = 'ORDER BY 1'; // Default to first column
        if (order) {
            // Validate order parameter to prevent SQL injection
            const orderMatch = order.match(/^(\w+)\s+(ASC|DESC)$/i);
            if (orderMatch) {
                const [, column, direction] = orderMatch;
                orderClause = `ORDER BY ${column} ${direction.toUpperCase()}`;
            }
        }
        
        // Build LIMIT clause
        let limitClause = 'LIMIT 1000'; // Default limit
        if (limit) {
            const limitNum = parseInt(limit);
            if (limitNum > 0 && limitNum <= 1000) {
                limitClause = `LIMIT ${limitNum}`;
            }
        }
        
        // Special handling for systems table to include supported mediums
        if (tableName === 'systems') {
            const systemsQuery = `SELECT * FROM systems ${orderClause} ${limitClause}`;
            console.log('Executing systems query:', systemsQuery);
            
            const systemsResult = await query(systemsQuery);
            const systems = systemsResult.rows;
            
            // Load supported mediums for each system
            for (let system of systems) {
                const mediumsQuery = `
                    SELECT gm.grow_medium_id, gm.name 
                    FROM system_mediums sm 
                    JOIN grow_mediums gm ON sm.grow_medium_id = gm.grow_medium_id 
                    WHERE sm.system_id = $1
                `;
                const mediumsResult = await query(mediumsQuery, [system.system_id]);
                system.supported_mediums = mediumsResult.rows.map(row => row.grow_medium_id);
            }
            
            res.json(systems);
        } else if (tableName === 'seed_products') {
            const seedsQuery = `SELECT * FROM seed_products ${orderClause} ${limitClause}`;
            console.log('Executing seed products query:', seedsQuery);
            
            const seedsResult = await query(seedsQuery);
            const seeds = seedsResult.rows;
            
            // Load compatible mediums for each seed
            for (let seed of seeds) {
                const mediumsQuery = `
                    SELECT gm.grow_medium_id, gm.name 
                    FROM seed_product_mediums spm 
                    JOIN grow_mediums gm ON spm.grow_medium_id = gm.grow_medium_id 
                    WHERE spm.seed_product_id = $1
                `;
                const mediumsResult = await query(mediumsQuery, [seed.seed_product_id]);
                seed.compatible_mediums = mediumsResult.rows.map(row => row.grow_medium_id);
            }
            
            res.json(seeds);
        } else if (tableName === 'waste') {
            // Special handling for waste table to join with seed_products
            const wasteQuery = `
                SELECT w.*, sp.name as product_name 
                FROM waste w 
                LEFT JOIN seed_products sp ON w.seed_product_id = sp.seed_product_id 
                ${orderClause} ${limitClause}
            `;
            console.log('Executing waste query:', wasteQuery);
            
            const wasteResult = await query(wasteQuery);
            res.json(wasteResult.rows);
        } else {
            const queryString = `SELECT * FROM ${tableName} ${orderClause} ${limitClause}`;
            console.log('Executing query:', queryString);
            
            const result = await query(queryString);
        res.json(result.rows);
        }
    } catch (error) {
        console.error('Database query error:', error);
        res.status(500).json({ 
            error: 'Database query failed',
            message: error.message
        });
    }
});

// Create new item endpoint
app.post('/api/tables/:tableName', async (req, res) => {
    const { tableName } = req.params;
    const data = req.body;
    
    // Debug logging for inventory items
    if (tableName === 'inventory') {
        console.log('=== INVENTORY POST DEBUG ===');
        console.log('Received data:', data);
        console.log('item_type value:', data.item_type);
        console.log('item_type type:', typeof data.item_type);
    }
    
    // Validate table name
    const allowedTables = [
        'suppliers', 'seed_products', 'grow_mediums', 'systems', 'trays',
        'inventory', 'sales', 'inventory_movements', 'seed_product_mediums',
        'demand_analysis', 'medium_usage_analysis', 'sellable_products', 'waste',
        'orders', 'fulfilled_orders'
    ];
    
    if (!allowedTables.includes(tableName)) {
        return res.status(400).json({ 
            error: 'Invalid table name',
            allowedTables: allowedTables
        });
    }
    
    try {
        // Get table columns to validate input
        const columnsResult = await query(`
            SELECT column_name, data_type, is_nullable 
            FROM information_schema.columns 
            WHERE table_name = $1 
            AND column_name NOT IN ('created_at', 'updated_at')
            ORDER BY ordinal_position
        `, [tableName]);
        
        const columns = columnsResult.rows;
        const validColumns = columns.map(col => col.column_name);
        
        // Filter data to only include valid columns
        const filteredData = {};
        Object.keys(data).forEach(key => {
            if (validColumns.includes(key) && data[key] !== '') {
                filteredData[key] = data[key];
            }
        });
        
        // Debug logging for inventory items
        if (tableName === 'inventory') {
            console.log('Filtered data:', filteredData);
            console.log('Valid columns:', validColumns);
        }
        
        // Special handling for systems table with supported_mediums
        if (tableName === 'systems' && data.supported_mediums !== undefined) {
            // Get supported_mediums from original data, not filteredData
            const supported_mediums = data.supported_mediums;
            const systemData = filteredData;
            
            // Build INSERT query for system
            const columnNames = Object.keys(systemData);
            const values = Object.values(systemData);
            const placeholders = columnNames.map((_, index) => `$${index + 1}`).join(', ');
            
            const insertQuery = `
                INSERT INTO ${tableName} (${columnNames.join(', ')})
                VALUES (${placeholders})
                RETURNING *
            `;
            
            const result = await query(insertQuery, values);
            const newSystem = result.rows[0];
            
            // Insert supported mediums relationships
            if (supported_mediums && supported_mediums.length > 0) {
                for (const mediumId of supported_mediums) {
                    await query(`
                        INSERT INTO system_mediums (system_id, grow_medium_id)
                        VALUES ($1, $2)
                        ON CONFLICT (system_id, grow_medium_id) DO NOTHING
                    `, [newSystem.system_id, mediumId]);
                }
            }
            
            res.status(201).json(newSystem);
        } else if (tableName === 'seed_products' && data.compatible_mediums !== undefined) {
            // Get compatible_mediums from original data, not filteredData
            const compatible_mediums = data.compatible_mediums;
            const seedData = filteredData;
            
            // Build INSERT query for seed product
            const columnNames = Object.keys(seedData);
            const values = Object.values(seedData);
            const placeholders = columnNames.map((_, index) => `$${index + 1}`).join(', ');
            
            const insertQuery = `
                INSERT INTO ${tableName} (${columnNames.join(', ')})
                VALUES (${placeholders})
                RETURNING *
            `;
            
            const result = await query(insertQuery, values);
            const newSeed = result.rows[0];
            
            // Insert compatible mediums relationships
            if (compatible_mediums && compatible_mediums.length > 0) {
                for (const mediumId of compatible_mediums) {
                    await query(`
                        INSERT INTO seed_product_mediums (seed_product_id, grow_medium_id)
                        VALUES ($1, $2)
                        ON CONFLICT (seed_product_id, grow_medium_id) DO NOTHING
                    `, [newSeed.seed_product_id, mediumId]);
                }
            }
            
            res.status(201).json(newSeed);
        } else {
            // Build INSERT query for other tables
        const columnNames = Object.keys(filteredData);
        const values = Object.values(filteredData);
        const placeholders = columnNames.map((_, index) => `$${index + 1}`).join(', ');
        
        const insertQuery = `
            INSERT INTO ${tableName} (${columnNames.join(', ')})
            VALUES (${placeholders})
            RETURNING *
        `;
        
        const result = await query(insertQuery, values);
        res.status(201).json(result.rows[0]);
        }
        
    } catch (error) {
        console.error('Database insert error:', error);
        res.status(500).json({ 
            error: 'Failed to create item',
            message: error.message
        });
    }
});

// Update item endpoint
app.put('/api/tables/:tableName/:id', async (req, res) => {
    const { tableName, id } = req.params;
    const data = req.body;
    
    // Validate table name
    const allowedTables = [
        'suppliers', 'seed_products', 'grow_mediums', 'systems', 'trays',
        'inventory', 'sales', 'inventory_movements', 'seed_product_mediums',
        'demand_analysis', 'medium_usage_analysis', 'sellable_products', 'waste',
        'orders', 'fulfilled_orders'
    ];
    
    if (!allowedTables.includes(tableName)) {
        return res.status(400).json({ 
            error: 'Invalid table name',
            allowedTables: allowedTables
        });
    }
    
    try {
        // Get primary key column name
        const pkResult = await query(`
            SELECT column_name 
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu 
                ON tc.constraint_name = kcu.constraint_name
            WHERE tc.table_name = $1 
            AND tc.constraint_type = 'PRIMARY KEY'
        `, [tableName]);
        
        if (pkResult.rows.length === 0) {
            return res.status(400).json({ error: 'No primary key found for table' });
        }
        
        const primaryKey = pkResult.rows[0].column_name;
        
        // Get table columns to validate input
        const columnsResult = await query(`
            SELECT column_name, data_type, is_nullable 
            FROM information_schema.columns 
            WHERE table_name = $1 
            AND column_name NOT IN ('created_at', 'updated_at', $2)
            ORDER BY ordinal_position
        `, [tableName, primaryKey]);
        
        const columns = columnsResult.rows;
        const validColumns = columns.map(col => col.column_name);
        
        // Filter data to only include valid columns
        const filteredData = {};
        Object.keys(data).forEach(key => {
            if (validColumns.includes(key) && data[key] !== '') {
                filteredData[key] = data[key];
            }
        });
        
        // Special handling for systems table with supported_mediums
        if (tableName === 'systems' && data.supported_mediums !== undefined) {
            // Get supported_mediums from original data, not filteredData
            const supported_mediums = data.supported_mediums;
            const systemData = filteredData;
            
            // Build UPDATE query for system
            const columnNames = Object.keys(systemData);
            const values = Object.values(systemData);
            const setClause = columnNames.map((col, index) => `${col} = $${index + 1}`).join(', ');
            
            const updateQuery = `
                UPDATE ${tableName} 
                SET ${setClause}, updated_at = CURRENT_TIMESTAMP
                WHERE ${primaryKey} = $${columnNames.length + 1}
                RETURNING *
            `;
            
            const result = await query(updateQuery, [...values, id]);
            
            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'Item not found' });
            }
            
            const updatedSystem = result.rows[0];
            
            // Update supported mediums relationships
            // First, delete existing relationships
            await query(`DELETE FROM system_mediums WHERE system_id = $1`, [id]);
            
            // Then insert new relationships
            if (supported_mediums && supported_mediums.length > 0) {
                for (const mediumId of supported_mediums) {
                    await query(`
                        INSERT INTO system_mediums (system_id, grow_medium_id)
                        VALUES ($1, $2)
                    `, [id, mediumId]);
                }
            }
            
            res.json(updatedSystem);
        } else if (tableName === 'seed_products' && data.compatible_mediums !== undefined) {
            // Get compatible_mediums from original data, not filteredData
            const compatible_mediums = data.compatible_mediums;
            const seedData = filteredData;
            
            // Build UPDATE query for seed product
            const columnNames = Object.keys(seedData);
            const values = Object.values(seedData);
            const setClause = columnNames.map((col, index) => `${col} = $${index + 1}`).join(', ');
            
            const updateQuery = `
                UPDATE ${tableName} 
                SET ${setClause}, updated_at = CURRENT_TIMESTAMP
                WHERE ${primaryKey} = $${columnNames.length + 1}
                RETURNING *
            `;
            
            const result = await query(updateQuery, [...values, id]);
            
            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'Item not found' });
            }
            
            const updatedSeed = result.rows[0];
            
            // Update compatible mediums relationships
            // First, delete existing relationships
            await query(`DELETE FROM seed_product_mediums WHERE seed_product_id = $1`, [id]);
            
            // Then insert new relationships
            if (compatible_mediums && compatible_mediums.length > 0) {
                for (const mediumId of compatible_mediums) {
                    await query(`
                        INSERT INTO seed_product_mediums (seed_product_id, grow_medium_id)
                        VALUES ($1, $2)
                    `, [id, mediumId]);
                }
            }
            
            res.json(updatedSeed);
        } else {
            // Build UPDATE query for other tables
        const columnNames = Object.keys(filteredData);
        const values = Object.values(filteredData);
        const setClause = columnNames.map((col, index) => `${col} = $${index + 1}`).join(', ');
        
        const updateQuery = `
            UPDATE ${tableName} 
            SET ${setClause}, updated_at = CURRENT_TIMESTAMP
            WHERE ${primaryKey} = $${columnNames.length + 1}
            RETURNING *
        `;
        
        const result = await query(updateQuery, [...values, id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Item not found' });
        }
        
        res.json(result.rows[0]);
        }
        
    } catch (error) {
        console.error('Database update error:', error);
        res.status(500).json({ 
            error: 'Failed to update item',
            message: error.message
        });
    }
});

// Delete item endpoint
app.delete('/api/tables/:tableName/:id', async (req, res) => {
    const { tableName, id } = req.params;
    
    // Validate table name
    const allowedTables = [
        'suppliers', 'seed_products', 'grow_mediums', 'systems', 'trays',
        'inventory', 'sales', 'inventory_movements', 'seed_product_mediums',
        'demand_analysis', 'medium_usage_analysis', 'sellable_products', 'waste',
        'orders', 'fulfilled_orders'
    ];
    
    if (!allowedTables.includes(tableName)) {
        return res.status(400).json({ 
            error: 'Invalid table name',
            allowedTables: allowedTables
        });
    }
    
    try {
        // Get primary key column name
        const pkResult = await query(`
            SELECT column_name 
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu 
                ON tc.constraint_name = kcu.constraint_name
            WHERE tc.table_name = $1 
            AND tc.constraint_type = 'PRIMARY KEY'
        `, [tableName]);
        
        if (pkResult.rows.length === 0) {
            return res.status(400).json({ error: 'No primary key found for table' });
        }
        
        const primaryKey = pkResult.rows[0].column_name;
        
        const deleteQuery = `DELETE FROM ${tableName} WHERE ${primaryKey} = $1 RETURNING *`;
        const result = await query(deleteQuery, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Item not found' });
        }
        
        res.json({ message: 'Item deleted successfully', deletedItem: result.rows[0] });
        
    } catch (error) {
        console.error('Database delete error:', error);
        res.status(500).json({ 
            error: 'Failed to delete item',
            message: error.message
        });
    }
});

// RFID API endpoints
app.get('/api/rfid/status', (req, res) => {
    try {
        const status = rfidManager.getStatus();
        res.json({
            success: true,
            rfid: status,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Read RFID tag (simulation or real)
app.post('/api/rfid/read', async (req, res) => {
    try {
        const result = await rfidManager.readTag();
        res.json({
            success: true,
            tagId: result.tagId,
            source: result.source,
            timestamp: result.timestamp
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get tray information by RFID tag
app.get('/api/rfid/tray/:tagId', async (req, res) => {
    try {
        const { tagId } = req.params;
        const tray = await rfidManager.getTrayByTag(tagId);
        
        if (tray) {
            res.json({
                success: true,
                tray: tray,
                timestamp: new Date().toISOString()
            });
        } else {
            res.status(404).json({
                success: false,
                error: 'No tray found for this RFID tag',
                tagId: tagId
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Associate RFID tag with tray
app.post('/api/rfid/associate', async (req, res) => {
    try {
        const { tagId, trayId } = req.body;
        
        if (!tagId || !trayId) {
            return res.status(400).json({
                success: false,
                error: 'tagId and trayId are required'
            });
        }
        
        const result = await rfidManager.associateTagWithTray(tagId, trayId);
        res.json({
            success: true,
            message: `Tag ${tagId} associated with tray ${trayId}`,
            result: result
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

// Disassociate RFID tag from tray
app.delete('/api/rfid/associate/:tagId', async (req, res) => {
    try {
        const { tagId } = req.params;
        const result = await rfidManager.disassociateTagFromTray(tagId);
        res.json({
            success: true,
            message: `Tag ${tagId} disassociated from tray`,
            result: result
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

// Get RFID tag status and history
app.get('/api/rfid/tag/:tagId/status', async (req, res) => {
    try {
        const { tagId } = req.params;
        const status = await rfidManager.getTagStatus(tagId);
        
        if (status) {
            res.json({
                success: true,
                tag: status,
                timestamp: new Date().toISOString()
            });
        } else {
            res.status(404).json({
                success: false,
                error: 'RFID tag not found',
                tagId: tagId
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get RFID scan history for a tag
app.get('/api/rfid/tag/:tagId/history', async (req, res) => {
    try {
        const { tagId } = req.params;
        const limit = parseInt(req.query.limit) || 50;
        const history = await rfidManager.getScanHistory(tagId, limit);
        
        res.json({
            success: true,
            tagId: tagId,
            history: history,
            count: history.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get all trays with RFID status
app.get('/api/rfid/trays', async (req, res) => {
    try {
        const result = await query(`
            SELECT * FROM tray_rfid_status 
            ORDER BY rfid_last_scanned DESC NULLS LAST
        `);
        
        res.json({
            success: true,
            trays: result.rows,
            count: result.rows.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Simulate RFID scan (for development/testing)
app.post('/api/rfid/simulate', async (req, res) => {
    try {
        const { tagId, trayId } = req.body;
        
        if (rfidManager.readerType !== 'simulation') {
            return res.status(400).json({
                success: false,
                error: 'Simulation only available in simulation mode'
            });
        }
        
        let result;
        if (trayId) {
            // Associate and scan
            await rfidManager.associateTagWithTray(tagId, trayId);
            result = await rfidManager.handleTagDetected(tagId, 'Simulation');
        } else {
            // Just scan
            result = await rfidManager.handleTagDetected(tagId, 'Simulation');
        }
        
        res.json({
            success: true,
            message: 'RFID scan simulated',
            result: result
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({ 
        error: 'Route not found',
        path: req.originalUrl
    });
});

// Error handler
app.use((error, req, res, next) => {
    console.error('Error:', error);
    res.status(500).json({ 
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
});

// Start server
const startServer = async () => {
    // Start server immediately, test database in background
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 Server running on port ${PORT}`);
        console.log(`📊 Health check: http://localhost:${PORT}/health`);
        console.log(`🌐 API: http://localhost:${PORT}/api`);
        console.log(`🌱 plantOS Dashboard: http://localhost:${PORT}`);
        
        // Test database connection in background
        testConnection().catch(error => {
            console.log('⚠️  Database connection failed, but server is running');
            console.log('💡 Make sure PostgreSQL is running on localhost:5432');
            console.log('💡 Check your database credentials in .env file');
        });
    });
};

startServer();
