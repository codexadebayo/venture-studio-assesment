FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies (ignore scripts to skip husky prepare hook)
# Note: bcryptjs is used instead of bcrypt (pure JS, no native bindings needed)
# Use npm install if package-lock.json is missing, otherwise use npm ci
RUN if [ -f package-lock.json ]; then npm ci --omit=dev --ignore-scripts; else npm install --omit=dev --ignore-scripts; fi

# Verify bcryptjs is installed
RUN test -d node_modules/bcryptjs || (echo "ERROR: bcryptjs not installed" && exit 1)

# Copy application code
COPY . .

# Expose port
EXPOSE 3000

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Start the application
CMD ["node", "bootstrap.js"]

