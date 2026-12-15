FROM node:24-alpine
WORKDIR /app
RUN mkdir data && chown node:node data
COPY package.json server.js manage.js LICENSE-* ./
COPY public/ public/
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
EXPOSE 3000
CMD ["node", "server.js"]
