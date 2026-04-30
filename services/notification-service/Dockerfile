FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
EXPOSE 3003
HEALTHCHECK --interval=15s --timeout=5s CMD wget -qO- http://localhost:3003/health || exit 1
USER node
CMD ["node", "server.js"]
