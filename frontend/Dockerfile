ARG NODE_IMAGE=node:22-slim
FROM ${NODE_IMAGE}

WORKDIR /app

COPY package*.json ./
RUN npm install --registry=https://registry.npmmirror.com

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]
