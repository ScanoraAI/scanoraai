/** TREAT AS IMMUTABLE - This file is protected by the file-edit tool
 *
 * Database configuration loader
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { env } from 'node:process';

/**
 * Database credentials interface
 */
export interface DatabaseCredentials {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

/**
 * Load database configuration from the task-local config file.
 * Reads from $NOMAD_TASK_DIR/config.json (defaults to /local/config.json).
 *
 * @returns Database connection credentials
 */
export function getDbConfig(): DatabaseCredentials {
  const host = env.DB_HOST;
  const port = env.DB_PORT;
  const user = env.DB_USER;
  const password = env.DB_PASSWORD;
  const database = env.DB_NAME;

  if (!host || !user || !password || !database) {
    throw new Error("Missing DB config");
  }

  return {
    host,
    port: parseInt(port || '3306', 10),
    user,
    password,
    database
  };
}
