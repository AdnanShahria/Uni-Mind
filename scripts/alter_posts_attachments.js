import { createClient } from "@libsql/client";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".dev.vars") });

const DB_URL = process.env.TURSO_DATABASE_URL;
const DB_AUTH_TOKEN = process.env.TURSO_AUTH_TOKEN;

if (!DB_URL || !DB_AUTH_TOKEN) {
  console.error("Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in .dev.vars");
  process.exit(1);
}

async function main() {
  const turso = createClient({
    url: DB_URL,
    authToken: DB_AUTH_TOKEN,
  });

  try {
    console.log("Adding linked_event_id to posts...");
    await turso.execute(`
      ALTER TABLE posts ADD COLUMN linked_event_id TEXT REFERENCES events(id) ON DELETE SET NULL;
    `);
    console.log("Successfully added linked_event_id!");
  } catch (error) {
    if (error.message && error.message.includes("duplicate column name")) {
      console.log("Column linked_event_id already exists, skipping...");
    } else {
      console.error("Error adding linked_event_id:", error);
    }
  }

  try {
    console.log("Adding linked_resource_id to posts...");
    await turso.execute(`
      ALTER TABLE posts ADD COLUMN linked_resource_id TEXT REFERENCES notes(id) ON DELETE SET NULL;
    `);
    console.log("Successfully added linked_resource_id!");
  } catch (error) {
    if (error.message && error.message.includes("duplicate column name")) {
      console.log("Column linked_resource_id already exists, skipping...");
    } else {
      console.error("Error adding linked_resource_id:", error);
    }
  }

  console.log("Alterations complete.");
  process.exit(0);
}

main();
