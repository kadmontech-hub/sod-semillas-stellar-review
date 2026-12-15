import { Redis } from "@upstash/redis";
import { requiredEnv } from "./config";

let client: Redis | undefined;
export function redis(): Redis {
  if (!client) {
    client = new Redis({
      url: requiredEnv("UPSTASH_REDIS_REST_URL"),
      token: requiredEnv("UPSTASH_REDIS_REST_TOKEN"),
    });
  }
  return client;
}
