FROM node:22-alpine AS build
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY apps/feedback-ui/package.json apps/feedback-ui/package.json
COPY packages/feedback-contracts/package.json packages/feedback-contracts/package.json
RUN npm install
COPY apps/feedback-ui apps/feedback-ui
COPY packages/feedback-contracts packages/feedback-contracts
RUN npm run build -w @feedback-platform/contracts && npm run build -w @feedback-platform/feedback-ui

FROM nginx:1.27-alpine
COPY apps/feedback-ui/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY apps/feedback-ui/nginx/entrypoint.sh /entrypoint.sh
COPY --from=build /workspace/apps/feedback-ui/dist/feedback-ui/browser /usr/share/nginx/html
EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
