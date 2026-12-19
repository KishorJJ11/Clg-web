require("dotenv").config();
const { connectDB, disconnectDB } = require("./config/db");
const { seedDatabase } = require("./seed");
const { createApp } = require("./app");

const PORT = parseInt(process.env.PORT, 10) || 5000;
const AUTO_SEED = process.env.AUTO_SEED !== "false";

async function start() {
  await connectDB();

  if (AUTO_SEED) {
    const seedResult = await seedDatabase({ onlyIfEmpty: true });
    if (seedResult.seeded) {
      console.log("Initial seed completed:", seedResult);
    } else {
      console.log(seedResult.message);
    }
  }

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    console.log("Shutting down gracefully...");
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start().catch(async (err) => {
  console.error("Failed to start server:", err);
  await disconnectDB();
  process.exit(1);
});
