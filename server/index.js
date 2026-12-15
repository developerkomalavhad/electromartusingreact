const dotenv = require("dotenv");
dotenv.config();

const express = require("express");
const cors = require("cors");
const { pool, initializeDatabase } = require("./db");
const seedDatabase = require("./seed");
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());

app.get("/api/health", async (req, res, next) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, mode: "mysql", database: true });
  } catch (error) {
    next(error);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/users", userRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || "Server error",
  });
});

async function startServer() {
  await initializeDatabase();
  await seedDatabase();

  app.listen(PORT, () => {
    console.log(`\nAPI running on http://localhost:${PORT} (MySQL mode)`);
    console.log(`Frontend will connect to http://localhost:${PORT}/api\n`);
  });
}

startServer().catch(async (error) => {
  console.error("Failed to start API server:", error);
  await pool.end();
  process.exitCode = 1;
});
