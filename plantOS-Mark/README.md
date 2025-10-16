# plantOS - Microgreens Management System

A comprehensive web-based management system for microgreens growing operations, featuring inventory tracking, production planning, sales analytics, and system management.

## 🌱 Overview

plantOS is a full-stack application designed specifically for microgreens growers to manage their entire operation from seed procurement to harvest and sales. The system provides dashboards for different aspects of the business, including systems management, sales tracking, inventory control, and analytics.

## 📁 Project Structure

```
plantos-2/
├── backend/                    # Node.js/Express API server
│   ├── server.js              # Main Express server with REST API
│   ├── database.js            # PostgreSQL connection and queries
│   ├── schema.sql             # Complete database schema
│   ├── healthcheck.js         # Health monitoring endpoint
│   ├── package.json           # Backend dependencies
│   └── scripts/
│       └── setup-db.js        # Database initialization script
├── frontend/                   # Web application frontend
│   ├── index.html             # Main application interface
│   ├── script.js              # Frontend JavaScript logic
│   ├── styles.css             # Application styling
│   └── README.md              # Frontend documentation
├── docker/                     # Docker configuration
│   ├── Dockerfile             # Application container definition
│   ├── docker-compose.yml     # Production environment
│   ├── docker-compose.dev.yml # Development environment
│   └── init-scripts/          # Database initialization
│       ├── 01-init.sql        # Database setup
│       └── 02-schema.sql      # Schema application
├── package.json               # Project scripts and metadata
└── README.md                  # This file
```

## 🗄️ Database Schema

The system uses PostgreSQL with the following core tables:

### Core Data Tables
- **`suppliers`** - Seed suppliers (e.g., Johnny's Seeds)
- **`seed_products`** - Seed varieties with growing specifications
- **`grow_mediums`** - Growing mediums (pads, soil, coco coir, etc.)
- **`systems`** - Growing systems/racks with capacity and specifications
- **`trays`** - Production batches with lifecycle tracking
- **`inventory`** - Stock levels and reorder points
- **`sales`** - Revenue tracking and order management
- **`inventory_movements`** - Complete audit trail of stock changes

### Analysis Views
- **`demand_analysis`** - Sales performance and trends
- **`medium_usage_analysis`** - Grow medium utilization patterns

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js (v16 or higher) - for local development

### Option 1: Easy Deployment Scripts (Recommended)

Use the simple deployment scripts for the easiest setup:

**Windows:**
```bash
# Start everything (Docker + Backend + Frontend)
start.bat

# Stop everything
stop.bat
```

### Option 2: Docker Setup (Manual)

1. **Clone and setup:**
   ```bash
   git clone <repository>
   cd plantos-2
   npm run setup
   ```

2. **Start development environment:**
   ```bash
   npm run dev
   ```

3. **Access the application:**
   - Web Application: http://localhost:3000
   - API: http://localhost:3000/api
   - Health Check: http://localhost:3000/health

### Option 2: Local Development

1. **Install dependencies:**
   ```bash
   npm run install:backend
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your database credentials.

3. **Start the database:**
   ```bash
   npm run docker:dev
   ```

4. **Start the backend server:**
   ```bash
   npm run dev:backend
   ```

5. **Open your browser:**
   ```
   http://localhost:3000
   ```

## 🎯 Key Features

### Systems Management
- **Systems Dashboard** - Visual overview of all growing systems
- **Tray Management** - Track individual tray slots and their contents
- **Progress Tracking** - Visual progress bars based on harvest timelines

### Sales & Analytics
- **Sales Dashboard** - Shopify-inspired sales metrics and overview
- **Orders Management** - Complete order tracking and management
- **Demand Analysis** - Sales performance and trend analysis
- **Medium Usage Analytics** - Chart.js-powered usage visualization

### Inventory Management
- **Inventory Dashboard** - Categorized inventory tracking
- **Automatic Inventory Creation** - Auto-generates inventory for seeds and mediums
- **Stock Alerts** - Low stock warnings and reorder points
- **Movement Tracking** - Complete audit trail of inventory changes

### Core Data Management
- **Suppliers** - Manage seed suppliers and their information
- **Seeds** - Comprehensive seed variety management with growing specs
- **Grow Mediums** - Track different growing mediums and costs
- **Smart Calculations** - Automatic cost and yield calculations

## 🛠️ Available Scripts

### Root Level
- `npm run setup` - Complete project setup (install + start)
- `npm run dev` - Start development environment
- `npm run install:backend` - Install backend dependencies
- `npm run start:backend` - Start backend server
- `npm run dev:backend` - Start backend in development mode

### Docker Commands
- `npm run docker:up` - Start production containers
- `npm run docker:down` - Stop production containers
- `npm run docker:dev` - Start development containers
- `npm run docker:dev:down` - Stop development containers
- `npm run docker:logs` - View container logs
- `npm run docker:clean` - Remove all containers and volumes

### Backend Level (cd backend)
- `npm start` - Start the production server
- `npm run dev` - Start development server with nodemon

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the root directory:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=plantos_db
DB_USER=postgres
DB_PASSWORD=your_password_here

# Application Configuration
NODE_ENV=development
PORT=3000
```

### Docker Services
- **PostgreSQL**: Port 5432
- **Application**: Port 3000

## 📊 Application Features

### Dashboard System
- **Systems Dashboard** - Visual system management with tray grids
- **Sales Dashboard** - Revenue metrics and order management
- **Inventory Dashboard** - Stock levels and alerts
- **Analytics Dashboard** - Usage analysis and charts

### Smart Features
- **Auto-calculations** - Automatic cost and yield calculations
- **Progress Tracking** - Visual progress bars for growing cycles
- **Compatibility Checking** - Ensures seed-medium compatibility
- **Real-time Updates** - Live data refresh and synchronization

### User Interface
- **Responsive Design** - Works on desktop and mobile
- **Dark Theme** - Modern, professional appearance
- **Modal Forms** - Clean, organized data entry
- **Data Validation** - Client and server-side validation
- **Error Handling** - Comprehensive error management

## 🔍 API Endpoints

The backend provides a RESTful API:

- `GET /api/tables/:tableName` - Fetch table data
- `POST /api/tables/:tableName` - Create new records
- `PUT /api/tables/:tableName/:id` - Update existing records
- `DELETE /api/tables/:tableName/:id` - Delete records
- `GET /health` - Health check endpoint

## 🐛 Troubleshooting

### Database Connection Issues
```bash
# Check if PostgreSQL is running
docker-compose ps

# View database logs
docker-compose logs postgres

# Reset database
npm run docker:clean
npm run docker:up
```

### Port Conflicts
If ports are already in use, modify the port mappings in `docker-compose.yml` or `docker-compose.dev.yml`.

### Common Issues
- **Modal not opening**: Check browser console for JavaScript errors
- **Data not loading**: Verify backend server is running on port 3000
- **Database errors**: Ensure PostgreSQL container is running and accessible

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test your changes with Docker
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🌟 What's Next

The plantOS system is designed to be extensible. Future enhancements could include:
- Mobile app integration
- IoT sensor data integration
- Advanced analytics and reporting
- Multi-user support with roles
- Integration with external seed suppliers
- Automated reorder systems