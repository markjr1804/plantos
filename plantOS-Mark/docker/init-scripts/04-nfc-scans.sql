-- Create NFC scans table for mobile app integration
CREATE TABLE IF NOT EXISTS nfc_scans (
    scan_id SERIAL PRIMARY KEY,
    tag_id VARCHAR(100) NOT NULL,
    payload TEXT,
    scanned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    device_type VARCHAR(50) DEFAULT 'mobile',
    source VARCHAR(50) DEFAULT 'nfc-scanner',
    user_agent TEXT,
    ip_address INET,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_nfc_scans_tag_id ON nfc_scans(tag_id);
CREATE INDEX IF NOT EXISTS idx_nfc_scans_scanned_at ON nfc_scans(scanned_at);
CREATE INDEX IF NOT EXISTS idx_nfc_scans_device_type ON nfc_scans(device_type);

-- Add comments for documentation
COMMENT ON TABLE nfc_scans IS 'Log of all NFC tag scans from mobile devices';
COMMENT ON COLUMN nfc_scans.tag_id IS 'NFC tag identifier';
COMMENT ON COLUMN nfc_scans.payload IS 'Optional NDEF text payload from NFC tag';
COMMENT ON COLUMN nfc_scans.device_type IS 'Type of device that performed the scan';
COMMENT ON COLUMN nfc_scans.source IS 'Source application that performed the scan';
