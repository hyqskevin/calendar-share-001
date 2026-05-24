# 日程共享平台
FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/node:20-slim

# 安装 PostgreSQL 客户端（用于 Prisma）
RUN apt-get update && apt-get install -y openssl postgresql-client && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 安装依赖（包括 devDependencies）
COPY package*.json ./
RUN npm install --include=dev

# 复制代码
COPY . .

# 生成 Prisma 客户端
RUN npx prisma generate

# 暴露端口
EXPOSE 3000

# 启动命令
CMD ["npm", "run", "dev"]
