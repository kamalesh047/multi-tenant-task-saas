# Stage 1: Builder
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including devDependencies)
RUN npm install

# Copy the rest of the application code
COPY . .

# (Optional: Build step if you have one, e.g., TypeScript or minification)
# RUN npm run build

# Stage 2: Production Runtime
FROM node:20-alpine AS production

# Set environment variables
ENV NODE_ENV=production

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production

# Copy only the necessary source code from the builder stage
# (Adjust source paths as needed based on your structure)
COPY --from=builder /app/src ./src
COPY --from=builder /app/package.json ./package.json

# Use non-root user 'node' for security (it comes with the image)
RUN chown -R node:node /app
USER node

# Expose the API port
EXPOSE 5000

# Start the application
CMD ["node", "src/index.js"]
