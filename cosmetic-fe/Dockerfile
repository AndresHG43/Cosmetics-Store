# --- Stage 1: Build the Angular Application ---
FROM node:26-alpine3.24 AS builder

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of the application source code
COPY . .

# Build the application
RUN npm run build

# --- Stage 2: Serve the Application with Nginx ---
FROM nginx:1.31.11-alpine

# Copy the built files from the builder stage to Nginx's public directory
RUN rm -rf /usr/share/nginx/html/*
COPY --from=builder /app/dist/cosmetic-fe/browser /usr/share/nginx/html
RUN if [ -f /usr/share/nginx/html/index.csr.html ] && [ ! -f /usr/share/nginx/html/index.html ]; then mv /usr/share/nginx/html/index.csr.html /usr/share/nginx/html/index.html; fi

# Configure Nginx for Angular SPA routing
RUN sed -i 's|try_files \$uri \$uri/ =404;|try_files \$uri \$uri/ /index.html;|g' /etc/nginx/conf.d/default.conf && \
    grep -q "try_files" /etc/nginx/conf.d/default.conf || \
    sed -i '/index  index.html index.htm;/a \        try_files $uri $uri/ /index.html;' /etc/nginx/conf.d/default.conf

# Expose the port Nginx will run on
EXPOSE 4200

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
