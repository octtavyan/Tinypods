import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-c6f59878/health", (c) => {
  return c.json({ status: "ok" });
});

// ── Cloudinary helpers ────────────────────────────────────────────────────────

/**
 * List all image files in Supabase Storage media/cms bucket.
 * Requires an authenticated request (any valid token).
 */
app.get("/make-server-c6f59878/cloudinary/list-storage", async (c) => {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: files, error } = await supabase.storage
      .from("media")
      .list("cms", { limit: 1000, sortBy: { column: "created_at", order: "asc" } });

    if (error) {
      console.log("list-storage error:", error.message);
      return c.json({ error: error.message }, 500);
    }

    const projectId = Deno.env.get("SUPABASE_URL")?.match(/https:\/\/([^.]+)\./)?.[1] ?? "";
    const imageFiles = (files ?? [])
      .filter((f) => f.name && /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(f.name))
      .map((f) => ({
        name: f.name,
        size: f.metadata?.size ?? 0,
        supabaseUrl: `https://${projectId}.supabase.co/storage/v1/object/public/media/cms/${f.name}`,
      }));

    return c.json({ files: imageFiles, total: imageFiles.length });
  } catch (e: any) {
    console.log("list-storage exception:", e.message);
    return c.json({ error: e.message }, 500);
  }
});

/**
 * Save / merge Cloudinary URL map into KV store.
 * Body: { urlMap: { [supabaseUrl]: cloudinaryUrl } }
 */
app.post("/make-server-c6f59878/cloudinary/save-map", async (c) => {
  try {
    const body = await c.req.json();
    const incoming: Record<string, string> = body.urlMap ?? {};
    const existing: Record<string, string> = (await kv.get("cloudinary:url-map")) ?? {};
    const merged = { ...existing, ...incoming };
    await kv.set("cloudinary:url-map", merged);
    return c.json({ ok: true, total: Object.keys(merged).length });
  } catch (e: any) {
    console.log("save-map error:", e.message);
    return c.json({ error: e.message }, 500);
  }
});

/**
 * Get the current Cloudinary URL map.
 */
app.get("/make-server-c6f59878/cloudinary/get-map", async (c) => {
  try {
    const map = (await kv.get("cloudinary:url-map")) ?? {};
    return c.json({ urlMap: map, total: Object.keys(map).length });
  } catch (e: any) {
    return c.json({ error: e.message }, 500);
  }
});

Deno.serve(app.fetch);