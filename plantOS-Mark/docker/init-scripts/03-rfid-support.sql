-- Add RFID support to trays table
-- This migration adds RFID tag tracking capabilities

-- Add RFID tag fields to trays table
ALTER TABLE trays ADD COLUMN IF NOT EXISTS rfid_tag_id VARCHAR(50) UNIQUE;
ALTER TABLE trays ADD COLUMN IF NOT EXISTS rfid_tag_type VARCHAR(20) DEFAULT 'NFC';
ALTER TABLE trays ADD COLUMN IF NOT EXISTS rfid_last_scanned TIMESTAMP WITH TIME ZONE;

-- Create index for RFID lookups
CREATE INDEX IF NOT EXISTS idx_trays_rfid_tag_id ON trays(rfid_tag_id);

-- Create RFID scan log table for audit trail
CREATE TABLE IF NOT EXISTS rfid_scans (
    scan_id SERIAL PRIMARY KEY,
    rfid_tag_id VARCHAR(50) NOT NULL,
    tray_id INT REFERENCES trays(tray_id),
    scan_type VARCHAR(20) NOT NULL CHECK (scan_type IN ('read', 'write', 'associate', 'disassociate')),
    scan_timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    scanned_by VARCHAR(100), -- user or system identifier
    device_info TEXT, -- RFID reader device info
    scan_data JSONB, -- additional scan metadata
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for RFID scan log
CREATE INDEX IF NOT EXISTS idx_rfid_scans_rfid_tag_id ON rfid_scans(rfid_tag_id);
CREATE INDEX IF NOT EXISTS idx_rfid_scans_tray_id ON rfid_scans(tray_id);
CREATE INDEX IF NOT EXISTS idx_rfid_scans_scan_timestamp ON rfid_scans(scan_timestamp);
CREATE INDEX IF NOT EXISTS idx_rfid_scans_scan_type ON rfid_scans(scan_type);

-- Create view for tray RFID status
CREATE OR REPLACE VIEW tray_rfid_status AS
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
        WHEN t.rfid_tag_id IS NULL THEN 'No Tag'
        WHEN t.rfid_last_scanned IS NULL THEN 'Never Scanned'
        WHEN t.rfid_last_scanned < CURRENT_TIMESTAMP - INTERVAL '7 days' THEN 'Stale'
        ELSE 'Current'
    END as rfid_status,
    COUNT(rs.scan_id) as total_scans
FROM trays t
LEFT JOIN systems s ON t.system_id = s.system_id
LEFT JOIN seed_products sp ON t.seed_product_id = sp.seed_product_id
LEFT JOIN rfid_scans rs ON t.tray_id = rs.tray_id
GROUP BY t.tray_id, t.rfid_tag_id, t.rfid_tag_type, t.rfid_last_scanned, 
         s.name, sp.name, t.tray_date, t.target_harvest_date, t.actual_harvest_date;

-- Add comments for documentation
COMMENT ON COLUMN trays.rfid_tag_id IS 'Unique RFID/NFC tag identifier for tray tracking';
COMMENT ON COLUMN trays.rfid_tag_type IS 'Type of RFID tag (NFC, UHF, LF, etc.)';
COMMENT ON COLUMN trays.rfid_last_scanned IS 'Timestamp of last RFID scan for this tray';
COMMENT ON TABLE rfid_scans IS 'Audit log of all RFID tag scans and operations';
