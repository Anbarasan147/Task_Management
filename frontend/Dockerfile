FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy dependency mappings
COPY package*.json ./

# Install packages
RUN npm install

# Copy source tree
COPY . .

# Expose port
EXPOSE 5173

# Start dev server with host listening enabled
CMD ["npm", "run", "dev", "--", "--host"]
