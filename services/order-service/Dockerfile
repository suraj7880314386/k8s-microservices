FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
EXPOSE 3002
HEALTHCHECK --interval=15s --timeout=5s CMD wget -qO- http://localhost:3002/health || exit 1
USER node
CMD ["node", "server.js"]
