# Media worker chạy riêng, không cần web server.
# Build: docker build -t travel-media-worker media_worker
# Chạy:  docker run -d --restart unless-stopped --env-file .env travel-media-worker
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY index.js ./
CMD ["node", "index.js"]
