import { configDotenv } from "dotenv";

configDotenv();

interface EnvConfig {
  PORT: number;
  NODE_ENV: "development" | "production" | "test";
  MONGODB_URI: string;
}
export const env: EnvConfig = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: (process.env.NODE_ENV as EnvConfig["NODE_ENV"]) || "development",
  MONGODB_URI: process.env.MONGODB_URI || "",
};
