FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY backend ./backend
COPY frontend ./frontend
ENV NODE_ENV=production
EXPOSE 5000
CMD ["npm", "start"]
