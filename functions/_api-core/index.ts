import { corsHeaders } from "./utils";
import { getDbClient, ensureSchemaReady } from "./db";
import { handleAuthRoutes } from "./routes/auth";
import { handleApiRoutes } from "./routes/api";
import { handleMetadataRoutes } from "./routes/metadata";
import { handleCompressRoutes } from "./routes/compress";
import { handleAllPagesRoutes } from "./pagesRouter";
import { handleDynamicRoute } from "./api/dynamicHandler";
import { handleLlamaParseRoutes } from "./routes/llamaparse";
import { handleAiProxyRoutes } from "./routes/aiProxy";
import { handleWebSearchRoutes } from "./routes/webSearch";
import { handleImgbbProxyRoutes } from "./routes/imgbbProxy";
import { handleFeatureRoutes } from "./routes/features";

export interface Env {
  TURSO_DATABASE_URL: string;
  TURSO_AUTH_TOKEN?: string;
  R2_BUCKET_NAME?: string;
  OPENAI_API_KEY?: string;
  LLAMAPARSE_API_KEY?: string;
  VITE_IMGBB_API_KEY?: string;
  VITE_AGENT_ROUTER_API_KEY?: string;
  GROQ_API_KEY?: string;
  JWT_SECRET?: string;
  RATE_LIMITER?: any; // KVNamespace
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const db = getDbClient(env);
    let schemaSelfHealed = false;
    if (db) {
      try {
        schemaSelfHealed = await ensureSchemaReady(db, env.TURSO_DATABASE_URL);
      } catch (err) {
        console.warn("[schema-self-heal] Transient warning:", err);
        schemaSelfHealed = false;
      }
    }

    if (url.pathname === "/status" || url.pathname === "/") {
      const isLocalBridge = !!(
        env.TURSO_DATABASE_URL?.startsWith("http://127.0.0.1") ||
        env.TURSO_DATABASE_URL?.startsWith("http://localhost")
      );
      return new Response(
        JSON.stringify({
          status: "healthy",
          workspace: "unimind-backend (turso-v2)",
          timestamp: new Date().toISOString(),
          schemaSelfHealed,
          configuration: {
            tursoUrlPresent: !!env.TURSO_DATABASE_URL,
            tursoTokenPresent: !!env.TURSO_AUTH_TOKEN,
            dbMode: isLocalBridge ? "local-sqlite-bridge" : "turso-edge",
            jwtConfigured: !!env.JWT_SECRET,
            aiUpstreamConfigured: !!(env.GROQ_API_KEY || env.VITE_AGENT_ROUTER_API_KEY),
            r2BucketNamePresent: !!env.R2_BUCKET_NAME,
          },
        }),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    let response = await handleAiProxyRoutes(url, request, env);
    if (response) return response;

    response = await handleImgbbProxyRoutes(url, request, env);
    if (response) return response;

    response = await handleWebSearchRoutes(url, request, env);
    if (response) return response;

    response = await handleAuthRoutes(url, request, db, env);
    if (response) return response;

    response = await handleFeatureRoutes(url, request, db, env);
    if (response) return response;

    response = await handleApiRoutes(url, request, db, env);
    if (response) return response;

    response = await handleLlamaParseRoutes(url, request, env);
    if (response) return response;

    response = await handleMetadataRoutes(url, request, db, env);
    if (response) return response;

    response = await handleCompressRoutes(url, request, db, env);
    if (response) return response;

    response = await handleDynamicRoute(url, request, db, env);
    if (response) return response;

    response = await handleAllPagesRoutes(url, request, db, env);
    if (response) return response;

    return new Response(
      JSON.stringify({ error: "Not Found" }),
      {
        status: 404,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  },
};
