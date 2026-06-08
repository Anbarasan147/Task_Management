FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy dependency mappings
COPY package*.json ./

# Install packages
RUN npm install

# Copy source tree
COPY . .

# Compile TypeScript
RUN npm run build

# Expose port
EXPOSE 5001

# Start script
CMD ["npm", "start"]
