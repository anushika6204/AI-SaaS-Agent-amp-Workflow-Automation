FROM node:22-alpine AS build
WORKDIR /app
COPY apps/core-api/package.json ./
RUN npm install
COPY apps/core-api/tsconfig.json ./
COPY apps/core-api/src ./src
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist ./dist
COPY apps/core-api/package.json ./
RUN npm install --omit=dev
EXPOSE 4000
CMD ["node", "dist/server.js"]
