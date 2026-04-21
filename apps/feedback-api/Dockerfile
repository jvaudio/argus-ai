FROM node:22-alpine AS build
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY apps/feedback-api/package.json apps/feedback-api/package.json
COPY packages/feedback-contracts/package.json packages/feedback-contracts/package.json
RUN npm install
COPY apps/feedback-api apps/feedback-api
COPY packages/feedback-contracts packages/feedback-contracts
RUN npm run build -w @feedback-platform/contracts && npm run build -w @feedback-platform/feedback-api

FROM node:22-alpine
WORKDIR /app
COPY --from=build /workspace/node_modules ./node_modules
COPY --from=build /workspace/apps/feedback-api/dist ./dist
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "dist/main.js"]
