// RFID Reader/Writer Module for plantOS
// Supports multiple RFID reader types and simulation mode

const { v4: uuidv4 } = require('uuid');
const { query } = require('./database');

class RFIDManager {
    constructor() {
        this.readerType = process.env.RFID_READER_TYPE || 'simulation';
        this.isConnected = false;
        this.readers = [];
        this.scanListeners = [];
        
        // Initialize based on reader type
        this.initializeReader();
    }

    async initializeReader() {
        try {
            switch (this.readerType) {
                case 'pcsclite':
                    await this.initializePCSC();
                    break;
                case 'serial':
                    await this.initializeSerial();
                    break;
                case 'simulation':
                default:
                    await this.initializeSimulation();
                    break;
            }
            console.log(`✅ RFID Reader initialized: ${this.readerType}`);
        } catch (error) {
            console.error('❌ RFID Reader initialization failed:', error.message);
            console.log('🔄 Falling back to simulation mode');
            await this.initializeSimulation();
        }
    }

    async initializePCSC() {
        // PC/SC RFID reader support (ACR122U, etc.)
        console.log('📱 PC/SC RFID reader support not available in this build');
        console.log('💡 For real hardware support, install: npm install pcsclite serialport');
        throw new Error('PC/SC support not available');
    }

    async initializeSerial() {
        // Serial port RFID reader support
        console.log('📡 Serial RFID reader support not available in this build');
        console.log('💡 For real hardware support, install: npm install serialport');
        throw new Error('Serial support not available');
    }

    async initializeSimulation() {
        // Simulation mode for development
        console.log('🎭 RFID Simulation mode enabled');
        console.log('💡 Use API endpoints to simulate tag scans');
        this.readerType = 'simulation';
        this.isConnected = true;
    }

    async handleTagDetected(tagId, source) {
        console.log(`🏷️  RFID Tag detected: ${tagId} (${source})`);
        
        // Log the scan
        await this.logScan(tagId, 'read', null, source);
        
        // Notify listeners
        this.scanListeners.forEach(listener => {
            listener({ tagId, source, timestamp: new Date() });
        });
        
        return { tagId, source, timestamp: new Date() };
    }

    async logScan(tagId, scanType, trayId = null, deviceInfo = null, notes = null) {
        try {
            const scanData = {
                deviceInfo,
                source: 'rfid-manager'
            };

            await query(`
                INSERT INTO rfid_scans 
                (rfid_tag_id, tray_id, scan_type, scanned_by, device_info, scan_data, notes)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
            `, [tagId, trayId, scanType, 'system', deviceInfo, JSON.stringify(scanData), notes]);
        } catch (error) {
            console.error('Failed to log RFID scan:', error);
        }
    }

    async readTag() {
        if (this.readerType === 'simulation') {
            // Generate a simulated tag ID
            const tagId = `SIM_${uuidv4().substring(0, 8).toUpperCase()}`;
            return await this.handleTagDetected(tagId, 'Simulation');
        }
        
        // For real readers, this would trigger a read operation
        throw new Error('Tag read not implemented for this reader type');
    }

    async writeTag(tagId, data) {
        if (this.readerType === 'simulation') {
            await this.logScan(tagId, 'write', null, 'Simulation', `Data written: ${JSON.stringify(data)}`);
            return { success: true, tagId, data };
        }
        
        // For real readers, this would write data to the tag
        throw new Error('Tag write not implemented for this reader type');
    }

    async associateTagWithTray(tagId, trayId) {
        try {
            // Check if tag is already associated
            const existingTray = await query(
                'SELECT tray_id FROM trays WHERE rfid_tag_id = $1',
                [tagId]
            );

            if (existingTray.rows.length > 0) {
                throw new Error(`Tag ${tagId} is already associated with tray ${existingTray.rows[0].tray_id}`);
            }

            // Check if tray already has a tag
            const existingTag = await query(
                'SELECT rfid_tag_id FROM trays WHERE tray_id = $1',
                [trayId]
            );

            if (existingTag.rows.length > 0 && existingTag.rows[0].rfid_tag_id) {
                throw new Error(`Tray ${trayId} already has RFID tag ${existingTag.rows[0].rfid_tag_id}`);
            }

            // Associate the tag with the tray
            await query(`
                UPDATE trays 
                SET rfid_tag_id = $1, rfid_tag_type = 'NFC', rfid_last_scanned = CURRENT_TIMESTAMP
                WHERE tray_id = $2
            `, [tagId, trayId]);

            // Log the association
            await this.logScan(tagId, 'associate', trayId, this.readerType, `Tag associated with tray ${trayId}`);

            return { success: true, tagId, trayId };
        } catch (error) {
            console.error('Failed to associate tag with tray:', error);
            throw error;
        }
    }

    async disassociateTagFromTray(tagId) {
        try {
            const result = await query(`
                UPDATE trays 
                SET rfid_tag_id = NULL, rfid_tag_type = NULL, rfid_last_scanned = NULL
                WHERE rfid_tag_id = $1
                RETURNING tray_id
            `, [tagId]);

            if (result.rows.length > 0) {
                await this.logScan(tagId, 'disassociate', result.rows[0].tray_id, this.readerType, `Tag disassociated from tray ${result.rows[0].tray_id}`);
                return { success: true, tagId, trayId: result.rows[0].tray_id };
            } else {
                throw new Error(`Tag ${tagId} not found or not associated with any tray`);
            }
        } catch (error) {
            console.error('Failed to disassociate tag from tray:', error);
            throw error;
        }
    }

    async getTrayByTag(tagId) {
        try {
            const result = await query(`
                SELECT t.*, s.name as system_name, sp.name as seed_product_name
                FROM trays t
                LEFT JOIN systems s ON t.system_id = s.system_id
                LEFT JOIN seed_products sp ON t.seed_product_id = sp.seed_product_id
                WHERE t.rfid_tag_id = $1
            `, [tagId]);

            if (result.rows.length > 0) {
                // Update last scanned timestamp
                await query(`
                    UPDATE trays SET rfid_last_scanned = CURRENT_TIMESTAMP WHERE rfid_tag_id = $1
                `, [tagId]);

                await this.logScan(tagId, 'read', result.rows[0].tray_id, this.readerType);
                return result.rows[0];
            }
            return null;
        } catch (error) {
            console.error('Failed to get tray by tag:', error);
            throw error;
        }
    }

    async getTagStatus(tagId) {
        try {
            const result = await query(`
                SELECT 
                    t.tray_id,
                    t.rfid_tag_id,
                    t.rfid_tag_type,
                    t.rfid_last_scanned,
                    s.name as system_name,
                    sp.name as seed_product_name,
                    t.tray_date,
                    t.target_harvest_date,
                    t.actual_harvest_date,
                    CASE 
                        WHEN t.rfid_last_scanned IS NULL THEN 'Never Scanned'
                        WHEN t.rfid_last_scanned < CURRENT_TIMESTAMP - INTERVAL '7 days' THEN 'Stale'
                        ELSE 'Current'
                    END as rfid_status
                FROM trays t
                LEFT JOIN systems s ON t.system_id = s.system_id
                LEFT JOIN seed_products sp ON t.seed_product_id = sp.seed_product_id
                WHERE t.rfid_tag_id = $1
            `, [tagId]);

            return result.rows[0] || null;
        } catch (error) {
            console.error('Failed to get tag status:', error);
            throw error;
        }
    }

    async getScanHistory(tagId, limit = 50) {
        try {
            const result = await query(`
                SELECT rs.*, t.tray_id
                FROM rfid_scans rs
                LEFT JOIN trays t ON rs.tray_id = t.tray_id
                WHERE rs.rfid_tag_id = $1
                ORDER BY rs.scan_timestamp DESC
                LIMIT $2
            `, [tagId, limit]);

            return result.rows;
        } catch (error) {
            console.error('Failed to get scan history:', error);
            throw error;
        }
    }

    addScanListener(listener) {
        this.scanListeners.push(listener);
        return () => {
            const index = this.scanListeners.indexOf(listener);
            if (index > -1) {
                this.scanListeners.splice(index, 1);
            }
        };
    }

    getStatus() {
        return {
            readerType: this.readerType,
            isConnected: this.isConnected,
            readersConnected: this.readers.length,
            listeners: this.scanListeners.length
        };
    }
}

// Create singleton instance
const rfidManager = new RFIDManager();

module.exports = rfidManager;
