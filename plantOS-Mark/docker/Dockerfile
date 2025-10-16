# Use official Node.js runtime as base image
FROM node:18-alpine

# Install basic system dependencies
RUN apk add --no-cache \
    build-base \
    python3 \
    make \
    g++

# Set working directory in container
WORKDIR /app

# Copy backend package.json and package-lock.json
COPY backend/package*.json ./

# Install backend dependencies (production only)
RUN npm ci --omit=dev

# Copy application code from backend folder
COPY backend/ .

# Copy frontend files
COPY frontend/ ../frontend/

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Change ownership of the app directory to nodejs user
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# Start the application
CMD ["npm", "start"]
