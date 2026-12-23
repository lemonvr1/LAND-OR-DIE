FROM node:22-alpine
WORKDIR /app
COPY . .
USER node
ENV PORT=10000
EXPOSE 10000
CMD ["node", "server.js"]
