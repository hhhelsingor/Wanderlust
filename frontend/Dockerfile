FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY server.cjs index.html styles.css app.js earth-land.geojson ./
RUN npm run build
EXPOSE 5173
CMD ["node", "server.cjs"]
