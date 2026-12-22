# Judge operation

Install the current production release of [gVisor](https://gvisor.dev/docs/user_guide/install/) on a dedicated Linux judge host. Register its Docker runtime as `runsc`. Build the toolchain image on the same Docker daemon and set `JUDGE_IMAGE` to the image tag or, in production, an immutable digest.

```sh
docker build -f services/judge/Dockerfile.sandbox -t codenothic-sandbox:local services/judge
docker info --format '{{json .Runtimes}}'
stat -c '%g' /var/run/docker.sock
```

Configure the resulting socket group ID as `JUDGE_DOCKER_GID` for local Compose. The judge service is the only control process with daemon access. In production its daemon should belong to an isolated judge host with no network route or credentials to stores or general application infrastructure. Expose the private HTTPS execution API to workers only. Pass its bearer secret through your secret manager. The local Compose layout uses a single development host.

## Register gVisor on an Arch development host

If Docker's runtime list lacks `runsc`, install the official gVisor release on the host, then register it with the system Docker daemon. The download includes the runtime and its sidecar executables. [Official installation instructions](https://gvisor.dev/docs/user_guide/install/#install-latest-release)

```bash
bash <<'BASH'
set -euo pipefail
gvisor_tmp=$(mktemp -d)
trap 'rm -rf -- "$gvisor_tmp"' EXIT
cd "$gvisor_tmp"
release_url="https://storage.googleapis.com/gvisor/releases/release/latest/$(uname -m)"
for file in gvisor.tar.zstd gvisor.tar.zstd.sha512; do
  curl --fail --location --http1.1 --retry 5 --retry-all-errors \
    --connect-timeout 10 "$release_url/$file" --output "$file"
done
sha512sum -c gvisor.tar.zstd.sha512
sudo tar --zstd --no-same-owner -xf gvisor.tar.zstd -C /usr/local/bin
sudo /usr/local/bin/runsc install
sudo systemctl reload docker
docker info --format '{{range $name, $runtime := .Runtimes}}{{println $name}}{{end}}' | grep -Fx runsc
BASH
```

Build the codenothic sandbox image on that daemon if it is missing. From the project directory, restart the judge with `docker compose restart judge` and submit a fresh run after its health endpoint reports ready.

## Sandbox limits and isolation

Every case starts in a fresh gVisor container. Its root filesystem is read-only, the work and temporary directories are size-limited tmpfs mounts, and networking is disabled. The root supervisor in the sandbox only has the capabilities needed to drop the toolchain and program to UID 10001, which cannot access the supervisor or its output file descriptors. PID and CPU limits, a cgroup memory ceiling, a wall-clock deadline, output limits and process file limits apply. Compilation starts with a dedicated preflight. Most languages rebuild in each case's fresh sandbox. Go compiles once per worker attempt in a dedicated sandbox with a 768 MiB memory ceiling, a 384 MiB temporary filesystem, and a 45-second compiler deadline. The worker holds the output in memory and passes it to each case container. The case receives the problem's configured memory and time limits and does not run the compiler. The judge copies no artifact into a host filesystem, and the private API accepts only a bounded Go executable for the runtime phase. Each container has equal memory and memory-plus-swap limits. [Docker resource limits](https://docs.docker.com/engine/containers/resource_constraints)

Validate the daemon, runtime, kernel, image, OOM reporting and network isolation on the deployment host.

Output comparison is whitespace-token exact. The worker stores outward-facing metadata for hidden tests and suppresses their stdout and diagnostics. The execution service never receives expected output. Container cleanup runs after each invocation and a labeled sweeper removes stale instances.

The worker retries infrastructure failures with exponential backoff. PostgreSQL keeps queued work through Redis interruptions. The outbox dispatcher uses stable BullMQ job IDs, and reconciliation recovers old unfinished submissions if the Redis queue was reset. Terminal transactions compare-and-swap the submission version before storing statistics and events.

Useful checks are `GET /health` inside the judge network, worker logs, queue depth and the age of queued submissions. A healthy judge endpoint requires both the configured image and the explicit gVisor runtime.

The supervisor also applies a per-user process limit inside the sandbox. The authority checks the daemon's OOM state when the sandbox or its child terminates unsuccessfully, including when the supervisor survives an OOM kill of the program.

The supervisor stages source in a sticky sandbox work directory and uses anonymous files for child I/O. It can signal a timed-out process group as the restricted user. This design uses the same limited `SETUID` and `SETGID` capabilities for both setup and cleanup. Docker and supervisor diagnostics appear in private service logs when a launch fails. [Linux capability semantics](https://man7.org/linux/man-pages/man7/capabilities.7.html)

## Local submissions stuck in Queued

When the web service is started on its own, start the judging and live-update services as well. Use the images already built on the host.

```sh
docker compose up -d --no-build worker judge gateway
docker compose ps -a worker judge gateway
```

The worker picks up jobs saved while it was offline. If the services are running and submissions remain queued, inspect `docker compose logs --tail=60 worker judge`. If an image for these services is missing, run `docker compose up -d --build worker judge gateway`.

## Docker socket permission errors

If the judge logs show `permission denied` for `/var/run/docker.sock`, run `stat -c '%g' /var/run/docker.sock` in a terminal on the Docker host. Put that numeric group ID in `JUDGE_DOCKER_GID` in `.env` and recreate the judge to apply its supplemental group.

```sh
docker compose up -d --no-build --force-recreate judge
docker compose exec -T judge docker info --format '{{range $name, $runtime := .Runtimes}}{{println $name}}{{end}}'
```

The runtime list should include `runsc`. If the sandbox image is missing, build it using the command above. Once the judge is ready, run or submit the solution again to get a fresh verdict after an internal error. [gVisor installation](https://gvisor.dev/docs/user_guide/install/)
