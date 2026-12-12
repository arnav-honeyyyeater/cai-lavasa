import { ensureSchema } from "./index";

ensureSchema()
  .then(() => {
    console.log("PostgreSQL schema applied successfully.");
    process.exit(0);
  })
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
