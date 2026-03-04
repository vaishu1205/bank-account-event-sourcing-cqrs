import express from "express";
import dotenv from "dotenv";
import accountRoutes from "./routes/accountRoutes";
import projectionRoutes from "./routes/projectionRoutes";
import pool from "./db/pool";

dotenv.config();

const app = express();
const PORT = process.env.API_PORT || 8080;

app.use(express.json());

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    return res.status(200).json({ status: "healthy" });
  } catch {
    return res.status(503).json({ status: "unhealthy" });
  }
});

app.use("/api/accounts", accountRoutes);
app.use("/api/projections", projectionRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
