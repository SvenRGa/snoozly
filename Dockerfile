FROM node:24-alpine
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
RUN mkdir /data && chown node:node /data
USER node
ENV PORT=8080 DB_PATH=/data/snoozly.db NODE_ENV=production
VOLUME /data
EXPOSE 8080
CMD ["node", "server.js"]
