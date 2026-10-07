FROM node:22-alpine
WORKDIR /app

# Prima solo i file delle dipendenze: Docker riusa la cache se non cambiano
COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY scripts ./scripts

ENV NODE_ENV=production
EXPOSE 3000

# Esegue come utente non privilegiato
USER node
CMD ["node", "src/server.js"]
