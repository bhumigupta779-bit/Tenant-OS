require('dotenv').config();

const express = require('express');
const connectDB = require('./config/db');

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

const port = Number(process.env.PORT || 5000);

async function startServer() {
  await connectDB();
  app.listen(port, () => {
    console.log(`TenantOS API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('Unable to start TenantOS API:', error.message);
  process.exitCode = 1;
});
