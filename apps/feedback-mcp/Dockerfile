FROM node:22-alpine AS build
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY apps/feedback-mcp/package.json apps/feedback-mcp/package.json
COPY packages/feedback-contracts/package.json packages/feedback-contracts/package.json
RUN npm install
COPY apps/feedback-mcp apps/feedback-mcp
COPY packages/feedback-contracts packages/feedback-contracts
RUN npm run build -w @feedback-platform/contracts && npm run build -w @feedback-platform/feedback-mcp

FROM node:22-alpine
WORKDIR /app
COPY --from=build /workspace/node_modules ./node_modules
COPY --from=build /workspace/apps/feedback-mcp/dist ./dist
ENV NODE_ENV=production
EXPOSE 3100
CMD ["node", "dist/main.js"]
