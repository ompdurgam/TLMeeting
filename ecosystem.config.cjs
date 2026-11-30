module.exports = {
  apps: [
    {
      name: "tl-portal",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start",
      // Cluster mode with 1 instance enables zero-downtime `pm2 reload tl-portal`.
      // Increase `instances` (e.g. 2 or "max") to scale across CPU cores.
      instances: 1,
      exec_mode: "cluster",
      autorestart: true,
      watch: false,
      max_memory_restart: "500M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
    },
  ],
};
