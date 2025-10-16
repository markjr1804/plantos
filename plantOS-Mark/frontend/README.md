# plantOS Database Browser

A simple, low-code frontend for browsing your plantOS microgreens database tables and views.

## Features

- **Dropdown Selection**: Choose from all available tables and views
- **Data Display**: View data in a clean, paginated table format
- **Real-time Loading**: Fetch data directly from your PostgreSQL database
- **Responsive Design**: Works on desktop and mobile devices
- **Keyboard Shortcuts**: 
  - `Ctrl+L` (or `Cmd+L` on Mac) to load data
  - `Ctrl+R` (or `Cmd+R` on Mac) to refresh

## Available Tables & Views

### Core Tables
- **Suppliers** - Seed suppliers like Johnny's Seeds
- **Seed Products** - Individual seed varieties with pricing and growing info
- **Grow Mediums** - Growing mediums (pads, soil, etc.)
- **Systems** - Growing systems/racks with capacity info
- **Trays** - Production batches with lifecycle tracking
- **Inventory** - Stock levels and reorder points
- **Sales** - Revenue tracking linked to trays
- **Inventory Movements** - Complete audit trail of stock changes

### Analysis Views
- **Demand Analysis** - Sales performance and trends by seed product
- **Medium Usage Analysis** - Grow medium utilization patterns
- **Seed Product Profit** - Theoretical profit margins based on defaults
- **Actual Tray Profit** - Real profit margins from actual performance

## Usage

1. **Start the backend server** (from the project root):
   ```bash
   npm run dev:backend
   ```

2. **Open your browser** and go to:
   ```
   http://localhost:3000
   ```

3. **Select a table or view** from the dropdown

4. **Click "Load Data"** to fetch and display the data

5. **Use pagination** to browse through large datasets

## Technical Details

- **Frontend**: Pure HTML, CSS, and JavaScript (no frameworks)
- **Backend**: Express.js API with PostgreSQL
- **Data Format**: JSON responses from REST API
- **Security**: Table name validation to prevent SQL injection
- **Performance**: Pagination with 50 records per page

## Customization

The frontend is designed to be easily customizable:

- **Styling**: Edit `styles.css` to change colors, fonts, layout
- **Functionality**: Modify `script.js` to add features
- **API Endpoints**: Add new endpoints in `backend/server.js`

## Browser Compatibility

- Chrome/Edge (recommended)
- Firefox
- Safari
- Mobile browsers (responsive design)
