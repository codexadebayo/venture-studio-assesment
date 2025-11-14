FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies (ignore scripts to skip husky prepare hook)
# Note: bcryptjs is used instead of bcrypt (pure JS, no native bindings needed)
RUN npm ci --omit=dev --ignore-scripts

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

