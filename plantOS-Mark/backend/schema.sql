-- PostgreSQL Database Schema
-- Plantos Microgreens Growing System Database

-- Enable UUID extension for generating unique identifiers
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Suppliers (e.g., Johnny's Seeds)
CREATE TABLE suppliers (
    supplier_id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    website_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Seed varieties/products (one row per seed type/variety from Johnny's)
CREATE TABLE seed_products (
    seed_product_id SERIAL PRIMARY KEY,
    supplier_id INT NOT NULL REFERENCES suppliers(supplier_id),
    supplier_sku VARCHAR(80),        -- Johnny's SKU if available
    supplier_url TEXT,               -- Johnny's product URL
    seed_type VARCHAR(80) NOT NULL,  -- e.g., "Radish", "Broccoli"
    name VARCHAR(160) NOT NULL,      -- e.g., "Rambo Radish Microgreens"
    cost_per_oz_usd NUMERIC(10,4) NOT NULL,
    oz_per_tray NUMERIC(10,3) NOT NULL, -- sowing rate
    harvest_days INT NOT NULL,          -- days to harvest
    yield_units_per_sqft NUMERIC(10,3),   -- "Product yield per square foot"
    price_per_unit_usd NUMERIC(10,4),   -- "Price per product" (retail)
    temp_min_f NUMERIC(5,2),
    temp_max_f NUMERIC(5,2),
    water_need VARCHAR(40),             -- e.g., "low/med/high" or free text
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Grow mediums
CREATE TABLE grow_mediums (
    grow_medium_id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    depth_inches NUMERIC(5,2) NOT NULL,  -- Depth of medium in inches
    cost_per_cubic_foot_usd NUMERIC(10,4) NOT NULL,  -- Cost per cubic foot
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Many-to-many: which mediums are suitable for which seed products (options)
CREATE TABLE seed_product_mediums (
    seed_product_id INT NOT NULL REFERENCES seed_products(seed_product_id),
    grow_medium_id INT NOT NULL REFERENCES grow_mediums(grow_medium_id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (seed_product_id, grow_medium_id)
);

-- Systems (racks/tables) and capacity
CREATE TABLE systems (
    system_id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    tray_capacity INT NOT NULL CHECK (tray_capacity >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Each seeded tray is a batch
CREATE TABLE trays (
    tray_id SERIAL PRIMARY KEY,
    system_id INT REFERENCES systems(system_id),
    tray_date DATE NOT NULL,               -- seeded date
    seed_product_id INT NOT NULL REFERENCES seed_products(seed_product_id),
    grow_medium_id INT REFERENCES grow_mediums(grow_medium_id),
    sow_oz NUMERIC(10,3),               -- override default oz_per_tray if needed
    target_harvest_date DATE,                      -- optional (tray_date + harvest_days)
    actual_harvest_date DATE,
    yield_units NUMERIC(10,3),               -- measured harvested units
    sell_price_per_unit_usd NUMERIC(10,4),         -- override default price if needed
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Inventory tracking for seeds and grow mediums
CREATE TABLE inventory (
    inventory_id SERIAL PRIMARY KEY,
    item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('seed', 'medium')),
    seed_product_id INT REFERENCES seed_products(seed_product_id),
    grow_medium_id INT REFERENCES grow_mediums(grow_medium_id),
    current_quantity NUMERIC(10,3) NOT NULL DEFAULT 0,
    unit_label VARCHAR(40) NOT NULL,   -- e.g., "oz", "pad", "lb"
    min_quantity NUMERIC(10,3) NOT NULL DEFAULT 0,  -- reorder point
    max_quantity NUMERIC(10,3) NOT NULL DEFAULT 0,  -- max to keep on hand
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    -- Ensure only one of seed_product_id or grow_medium_id is set
    CONSTRAINT check_item_type CHECK (
        (item_type = 'seed' AND seed_product_id IS NOT NULL AND grow_medium_id IS NULL) OR
        (item_type = 'medium' AND grow_medium_id IS NOT NULL AND seed_product_id IS NULL)
    )
);

-- Sales tracking for demand analysis
CREATE TABLE sales (
    sale_id SERIAL PRIMARY KEY,
    tray_id INT NOT NULL REFERENCES trays(tray_id),
    sale_date DATE NOT NULL,
    units_sold NUMERIC(10,3) NOT NULL,
    price_per_unit_usd NUMERIC(10,4) NOT NULL,
    total_revenue_usd NUMERIC(10,2) NOT NULL,
    customer_info TEXT,  -- optional customer details
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Inventory movements (purchases, usage, adjustments)
CREATE TABLE inventory_movements (
    movement_id SERIAL PRIMARY KEY,
    inventory_id INT NOT NULL REFERENCES inventory(inventory_id),
    movement_type VARCHAR(20) NOT NULL CHECK (movement_type IN ('purchase', 'usage', 'adjustment', 'waste')),
    quantity_change NUMERIC(10,3) NOT NULL,  -- positive for additions, negative for usage
    unit_cost_usd NUMERIC(10,4),  -- cost per unit for purchases
    total_cost_usd NUMERIC(10,2),  -- total cost for this movement
    reference_id INT,  -- can reference tray_id for usage, purchase_order_id, etc.
    reference_type VARCHAR(20),  -- 'tray', 'purchase_order', 'adjustment', etc.
    notes TEXT,
    movement_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tray groups functionality has been removed

-- Sellable products inventory (harvested products ready for sale)
CREATE TABLE sellable_products (
    sellable_product_id SERIAL PRIMARY KEY,
    seed_product_id INT NOT NULL REFERENCES seed_products(seed_product_id),
    tray_id INT REFERENCES trays(tray_id), -- Reference to the tray this came from
    product_name VARCHAR(160) NOT NULL, -- e.g., "Radish Microgreens - Clamshell"
    packaging_type VARCHAR(80) NOT NULL, -- e.g., "Clamshell", "Bag", "Bunch"
    quantity_available NUMERIC(10,3) NOT NULL DEFAULT 0, -- Available for sale
    unit_price_usd NUMERIC(10,4) NOT NULL, -- Price per unit
    harvest_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expiry_date DATE, -- Optional expiry date
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Waste tracking for expired products
CREATE TABLE waste (
    waste_id SERIAL PRIMARY KEY,
    sellable_product_id INT REFERENCES sellable_products(sellable_product_id),
    seed_product_id INT NOT NULL REFERENCES seed_products(seed_product_id),
    product_name VARCHAR(160) NOT NULL, -- e.g., "Radish Microgreens - Clamshell"
    packaging_type VARCHAR(80) NOT NULL, -- e.g., "Clamshell"
    quantity_wasted NUMERIC(10,3) NOT NULL, -- Quantity that went to waste
    unit_price_usd NUMERIC(10,4) NOT NULL, -- Price per unit (for loss calculation)
    total_loss_usd NUMERIC(10,2) NOT NULL, -- Total financial loss
    harvest_date DATE NOT NULL, -- Original harvest date
    expiry_date DATE NOT NULL, -- When it expired
    waste_date DATE NOT NULL DEFAULT CURRENT_DATE, -- When it was marked as waste
    reason VARCHAR(100) DEFAULT 'Expired', -- Reason for waste (expired, damaged, etc.)
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Demand analysis view for inventory optimization
CREATE VIEW demand_analysis AS
SELECT 
    sp.seed_product_id,
    sp.name as seed_name,
    sp.seed_type,
    COUNT(t.tray_id) as total_trays,
    SUM(t.yield_units) as total_yield,
    AVG(t.yield_units) as avg_yield_per_tray,
    COUNT(s.sale_id) as total_sales,
    SUM(s.units_sold) as total_units_sold,
    AVG(s.price_per_unit_usd) as avg_sale_price,
    SUM(s.total_revenue_usd) as total_revenue,
    -- Calculate demand trend (last 30 days vs previous 30 days)
    COUNT(CASE WHEN t.tray_date >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as recent_trays,
    COUNT(CASE WHEN s.sale_date >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as recent_sales
FROM seed_products sp
LEFT JOIN trays t ON sp.seed_product_id = t.seed_product_id
LEFT JOIN sales s ON t.tray_id = s.tray_id
GROUP BY sp.seed_product_id, sp.name, sp.seed_type;

-- Medium usage analysis view
CREATE VIEW medium_usage_analysis AS
SELECT 
    gm.grow_medium_id,
    gm.name as medium_name,
    gm.unit_label,
    COUNT(t.tray_id) as total_usage,
    SUM(t.sow_oz) as total_seed_used,
    COUNT(DISTINCT t.seed_product_id) as unique_seed_types_used,
    -- Recent usage (last 30 days)
    COUNT(CASE WHEN t.tray_date >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as recent_usage
FROM grow_mediums gm
LEFT JOIN trays t ON gm.grow_medium_id = t.grow_medium_id
GROUP BY gm.grow_medium_id, gm.name, gm.unit_label;


-- Create indexes for better performance
CREATE INDEX idx_suppliers_name ON suppliers(name);
CREATE INDEX idx_seed_products_supplier_id ON seed_products(supplier_id);
CREATE INDEX idx_seed_products_seed_type ON seed_products(seed_type);
CREATE INDEX idx_seed_products_name ON seed_products(name);
CREATE INDEX idx_seed_products_supplier_sku ON seed_products(supplier_sku);
CREATE INDEX idx_grow_mediums_name ON grow_mediums(name);
CREATE INDEX idx_systems_name ON systems(name);
CREATE INDEX idx_seed_product_mediums_seed_product_id ON seed_product_mediums(seed_product_id);
CREATE INDEX idx_seed_product_mediums_grow_medium_id ON seed_product_mediums(grow_medium_id);

-- Production and inventory indexes
CREATE INDEX idx_trays_system_id ON trays(system_id);
CREATE INDEX idx_trays_seed_product_id ON trays(seed_product_id);
CREATE INDEX idx_trays_grow_medium_id ON trays(grow_medium_id);
CREATE INDEX idx_trays_tray_date ON trays(tray_date);
CREATE INDEX idx_trays_target_harvest_date ON trays(target_harvest_date);
CREATE INDEX idx_trays_actual_harvest_date ON trays(actual_harvest_date);

CREATE INDEX idx_inventory_item_type ON inventory(item_type);
CREATE INDEX idx_inventory_seed_product_id ON inventory(seed_product_id);
CREATE INDEX idx_inventory_grow_medium_id ON inventory(grow_medium_id);
CREATE INDEX idx_inventory_current_quantity ON inventory(current_quantity);

CREATE INDEX idx_sales_tray_id ON sales(tray_id);
CREATE INDEX idx_sales_sale_date ON sales(sale_date);
CREATE INDEX idx_sales_total_revenue_usd ON sales(total_revenue_usd);

CREATE INDEX idx_inventory_movements_inventory_id ON inventory_movements(inventory_id);
CREATE INDEX idx_inventory_movements_movement_type ON inventory_movements(movement_type);
CREATE INDEX idx_inventory_movements_movement_date ON inventory_movements(movement_date);
CREATE INDEX idx_inventory_movements_reference ON inventory_movements(reference_type, reference_id);

-- Sellable products indexes
CREATE INDEX idx_sellable_products_seed_product_id ON sellable_products(seed_product_id);
CREATE INDEX idx_sellable_products_tray_id ON sellable_products(tray_id);
CREATE INDEX idx_sellable_products_harvest_date ON sellable_products(harvest_date);
CREATE INDEX idx_sellable_products_expiry_date ON sellable_products(expiry_date);
CREATE INDEX idx_sellable_products_quantity_available ON sellable_products(quantity_available);

-- Waste table indexes
CREATE INDEX idx_waste_sellable_product_id ON waste(sellable_product_id);
CREATE INDEX idx_waste_seed_product_id ON waste(seed_product_id);
CREATE INDEX idx_waste_waste_date ON waste(waste_date);
CREATE INDEX idx_waste_expiry_date ON waste(expiry_date);
CREATE INDEX idx_waste_reason ON waste(reason);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers to automatically update updated_at columns
CREATE TRIGGER update_suppliers_updated_at BEFORE UPDATE ON suppliers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_seed_products_updated_at BEFORE UPDATE ON seed_products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_grow_mediums_updated_at BEFORE UPDATE ON grow_mediums
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_systems_updated_at BEFORE UPDATE ON systems
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_trays_updated_at BEFORE UPDATE ON trays
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_updated_at BEFORE UPDATE ON inventory
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sales_updated_at BEFORE UPDATE ON sales
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sellable_products_updated_at BEFORE UPDATE ON sellable_products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
