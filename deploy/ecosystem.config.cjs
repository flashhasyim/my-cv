// Jalankan di EC2:  pm2 start deploy/ecosystem.config.cjs && pm2 save && pm2 startup
module.exports = {
  apps: [
    {
      name: "cv-api",
      cwd: "./backend",
      script: "dist/main.js",
      env: { NODE_ENV: "production" }, // sisanya dibaca dari backend/.env
    },
    {
      name: "cv-web",
      cwd: "./frontend",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000",
      env: { NODE_ENV: "production", API_URL: "http://127.0.0.1:4000" },
    },
  ],
};
