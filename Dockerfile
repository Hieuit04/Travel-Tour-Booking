# Web + media worker trong một container (deploy CapRover trên duck11).
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
ENV NODE_ENV=production TZ=Asia/Ho_Chi_Minh
EXPOSE 3000
CMD ["sh", "-c", "node media_worker/index.js & exec node index.js"]
