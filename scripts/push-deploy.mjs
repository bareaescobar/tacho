// Empaqueta y despliega la Edge Function `send-push` con la API de Supabase.
// Uso: SUPABASE_PROJECT_REF=xxx SUPABASE_ACCESS_TOKEN=yyy node scripts/push-deploy.mjs
// (en el entorno de Claude el token lo inyecta el proxy).
import { build } from "esbuild";
import { readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const ref = process.env.SUPABASE_PROJECT_REF ?? "mpnzwyddvzcfdjdnoufw";
const token = process.env.SUPABASE_ACCESS_TOKEN ?? "proxy-injected";
const out = path.join(root, "supabase/functions/send-push/.dist/index.js");

await build({
  entryPoints: [path.join(root, "supabase/functions/send-push/index.ts")],
  bundle: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  outfile: out,
  alias: { "@": path.join(root, "src") },
  mainFields: ["module", "main"],
  // web-push es de Node: Deno lo carga desde npm.
  plugins: [
    {
      name: "npm-specifiers",
      setup(b) {
        b.onResolve({ filter: /^web-push$/ }, () => ({
          path: "npm:web-push@3.6.7",
          external: true,
        }));
      },
    },
  ],
  logLevel: "warning",
});

const form = new FormData();
form.append(
  "metadata",
  JSON.stringify({ name: "send-push", entrypoint_path: "index.js", verify_jwt: false }),
);
form.append(
  "file",
  new Blob([await readFile(out)], { type: "application/javascript" }),
  "index.js",
);

const res = await fetch(
  `https://api.supabase.com/v1/projects/${ref}/functions/deploy?slug=send-push`,
  { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form },
);
console.log(res.status, (await res.text()).slice(0, 300));
if (!res.ok) process.exit(1);
