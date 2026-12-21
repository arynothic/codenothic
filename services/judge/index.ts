import { spawn, execFile } from "node:child_process";
import { createServer, type IncomingMessage } from "node:http";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { executionInput, executionResult, maxExecutionMessageBytes, type ExecutionResult } from "../../src/features/submissions/contracts";

const run = promisify(execFile);
const image = process.env.JUDGE_IMAGE;
const token = process.env.JUDGE_TOKEN;
const concurrency = Number(process.env.JUDGE_CONCURRENCY ?? 2);
const docker = process.env.DOCKER_HOST ?? "unix:///var/run/docker.sock";
const dockerEnv = { PATH: process.env.PATH, DOCKER_HOST: docker, HOME: "/tmp", NODE_ENV: "production" as const };
if (!image || !token || token.length < 32 || !Number.isInteger(concurrency) || concurrency < 1) {
  throw new Error("Configure JUDGE_IMAGE, a 32-character JUDGE_TOKEN and a positive JUDGE_CONCURRENCY");
}

const jobLabel = "com.codenothic.sandbox";
const instanceId = randomUUID();
const address = Number(process.env.JUDGE_PORT ?? 4002);
let active = 0;
let ready = false;
let stopping = false;
const activeNames = new Set<string>();
const infraError: ExecutionResult = { verdict: "INTERNAL_ERROR", output: "", diagnostic: "", timeMs: null, memoryKb: null };

async function checkRuntime() {
  try {
    const result = await run("docker", ["info", "--format", "{{json .Runtimes}}"], { timeout: 3000, env: dockerEnv });
    if (!Object.hasOwn(JSON.parse(result.stdout), "runsc")) return false;
    await run("docker", ["image", "inspect", image!], { timeout: 3000, env: dockerEnv });
    return true;
  } catch { return false; }
}

async function remove(name: string) {
  await run("docker", ["rm", "--force", name], { timeout: 8000, env: dockerEnv }).catch(() => undefined);
}

async function reapStale() {
  try {
    const { stdout } = await run("docker", ["ps", "-aq", "--filter", `label=${jobLabel}`], { timeout: 4000, env: dockerEnv });
    for (const id of stdout.trim().split(/\s+/).filter(Boolean)) {
      const result = await run("docker", ["inspect", "--format", "{{.Created}}", id], { timeout: 4000, env: dockerEnv });
      if (Date.now() - Date.parse(result.stdout.trim()) > 180_000) await remove(id);
    }
  } catch (error) { console.error("Sandbox cleanup failed", error); }
}

async function oomKilled(name: string) {
  try {
    const { stdout } = await run("docker", ["inspect", "--format", "{{.State.OOMKilled}}", name], { timeout: 3000, env: dockerEnv });
    return stdout.trim() === "true";
  } catch {
    return false;
  }
}

type ExecutionJob = z.infer<typeof executionInput>;

async function runSandbox(job: ExecutionJob): Promise<ExecutionResult> {
  const name = `codenothic-${randomUUID()}`;
  activeNames.add(name);
  const compilingGo = job.language === "go" && job.compileOnly;
  const memory = compilingGo ? 768 : job.compileOnly ? Math.max(256, job.memoryMb) : job.memoryMb;
  const temporarySpace = compilingGo ? "384m" : "128m";
  const responseLimit = compilingGo ? maxExecutionMessageBytes : 600_000;
  const memoryLimit = `${memory}m`;
  try {
    const child = spawn("docker", [
      "run", "--interactive", "--name", name, "--label", `${jobLabel}=${instanceId}`, "--pull=never",
      "--runtime=runsc", "--network=none", "--ipc=none", "--read-only", "--log-driver=none",
      "--cap-drop=ALL", "--cap-add=SETUID", "--cap-add=SETGID", "--security-opt=no-new-privileges",
      "--pids-limit=64", "--cpus=1", `--memory=${memoryLimit}`, `--memory-swap=${memoryLimit}`,
      "--tmpfs=/work:rw,exec,nodev,nosuid,size=32m,mode=0755",
      `--tmpfs=/tmp:rw,noexec,nodev,nosuid,size=${temporarySpace},mode=1777`,
      "--user=0:0", image!,
    ], { env: dockerEnv, stdio: ["pipe", "pipe", "pipe"] });
    const chunks: Buffer[] = [];
    let bytes = 0;
    let clipped = false;
    let errors = "";
    child.stderr.setEncoding("utf8").on("data", (value: string) => {
      errors += value.slice(0, Math.max(0, 4096 - errors.length));
    });
    child.stdout.on("data", (value: Buffer) => {
      bytes += value.length;
      if (bytes <= responseLimit) chunks.push(value);
      else { clipped = true; child.kill("SIGKILL"); }
    });
    child.stdin.on("error", () => undefined);
    child.stdin.end(JSON.stringify(job));
    const timer = setTimeout(() => child.kill("SIGKILL"), compilingGo ? 54_000 : 44_000);
    const code = await new Promise<number | null>((resolve) => {
      child.once("error", () => resolve(null));
      child.once("close", resolve);
    }).finally(() => clearTimeout(timer));
    if (code !== 0) {
      if (await oomKilled(name)) {
        return job.compileOnly
          ? { ...infraError, verdict: "COMPILATION_ERROR", diagnostic: "The compiler exceeded its memory budget." }
          : { ...infraError, verdict: "MEMORY_LIMIT_EXCEEDED" };
      }
      console.error("Sandbox container exited unsuccessfully", { name, code, errors });
      return infraError;
    }
    if (clipped) {
      console.error("Sandbox supervisor response exceeded its size limit", { name });
      return infraError;
    }
    const result = executionResult.safeParse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
    if (!result.success || result.data.verdict === "INTERNAL_ERROR") {
      console.error("Sandbox supervisor did not complete execution", { name, errors });
      return infraError;
    }
    if (!job.compileOnly && result.data.verdict === "RUNTIME_ERROR" && await oomKilled(name)) {
      return { ...result.data, verdict: "MEMORY_LIMIT_EXCEEDED" };
    }
    if (compilingGo && result.data.verdict === "ACCEPTED" && !result.data.goExecutable) {
      console.error("Go sandbox returned no executable", { name });
      return infraError;
    }
    return result.data;
  } catch (error) {
    console.error("Sandbox lifecycle failed", error);
    return infraError;
  } finally {
    await remove(name);
    activeNames.delete(name);
  }
}

async function evaluate(job: ExecutionJob): Promise<ExecutionResult> {
  if (job.language !== "go" || job.compileOnly || job.goExecutable) return runSandbox(job);
  const compilation = await runSandbox({ ...job, input: "", compileOnly: true });
  if (!compilation.goExecutable) return compilation;
  return runSandbox({ ...job, goExecutable: compilation.goExecutable });
}

function authorized(request: IncomingMessage) {
  const supplied = Buffer.from(request.headers.authorization ?? "");
  const expected = Buffer.from(`Bearer ${token}`);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

const server = createServer({ requestTimeout: 6000, headersTimeout: 4000 }, async (request, response) => {
  const send = (status: number, data: unknown) => {
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    response.end(JSON.stringify(data));
  };
  if (request.method === "GET" && request.url === "/health") return send(ready ? 200 : 503, { ready, active });
  if (request.method !== "POST" || request.url !== "/v1/execute") return send(404, { error: "Not found" });
  if (!authorized(request)) return send(401, { error: "Unauthorized" });
  if (!ready || stopping || active >= concurrency) return send(503, { error: "Executor unavailable" });
  active += 1;
  try {
    const chunks: Buffer[] = [];
    let length = 0;
    for await (const chunk of request) {
      const value = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      length += value.length;
      if (length > maxExecutionMessageBytes) { send(413, { error: "Request too large" }); return; }
      chunks.push(value);
    }
    let parsed: unknown;
    try { parsed = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
    catch { return send(400, { error: "Invalid JSON" }); }
    const input = executionInput.safeParse(parsed);
    if (!input.success) return send(400, { error: "Invalid execution request" });
    const outcome = await evaluate(input.data);
    send(outcome.verdict === "INTERNAL_ERROR" ? 503 : 200, outcome);
  } catch (error) {
    console.error("Execution service error", error);
    send(500, infraError);
  } finally {
    active -= 1;
  }
});

ready = await checkRuntime();
if (!ready) console.error("gVisor runsc or the configured sandbox image is unavailable");
const health = setInterval(async () => { ready = await checkRuntime(); }, 15_000);
const cleanup = setInterval(() => void reapStale(), 60_000);
server.listen(address, "0.0.0.0", () => console.log(`Judge service listening on ${address}`));
for (const sig of ["SIGTERM", "SIGINT"] as const) process.once(sig, async () => {
  stopping = true;
  ready = false;
  clearInterval(health);
  clearInterval(cleanup);
  server.close();
  await Promise.allSettled([...activeNames].map(remove));
});
