FROM node:24
RUN apt-get update && apt-get install -y --no-install-recommends build-essential python3 pkg-config libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev && rm -rf /var/lib/apt/lists/*
COPY . .
RUN npm ci --omit=dev
EXPOSE 3000
CMD ["node", "index.js"]
