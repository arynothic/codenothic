import base64
import json
import math
import os
import resource
import signal
import stat
import subprocess
import sys
import tempfile
import time
from pathlib import Path

WORK_ROOT = Path("/work")
WORK = WORK_ROOT / "job"
UID = 10001
MAX_GO_EXECUTABLE_BYTES = 8 * 1024 * 1024

TOOLCHAINS = {
    "cpp17": ("main.cpp", ["g++", "-std=c++17", "-O2", "main.cpp", "-o", "program"], ["./program"]),
    "cpp20": ("main.cpp", ["g++", "-std=c++20", "-O2", "main.cpp", "-o", "program"], ["./program"]),
    "java": ("Main.java", ["javac", "-J-XX:ActiveProcessorCount=1", "Main.java"], ["java", "-XX:ActiveProcessorCount=1", "-XX:+UseSerialGC", "Main"]),
    "python": ("main.py", ["python3", "-I", "-m", "py_compile", "main.py"], ["python3", "-I", "main.py"]),
    "javascript": ("main.cjs", ["node", "--check", "main.cjs"], ["node", "main.cjs"]),
    "typescript": ("main.ts", ["esbuild", "main.ts", "--platform=node", "--format=cjs", "--outfile=main.cjs"], ["node", "main.cjs"]),
    "go": ("main.go", ["go", "build", "-p", "1", "-ldflags=-s -w", "-o", "program", "main.go"], ["./program"]),
}

def result(verdict, output="", diagnostic="", elapsed=None, memory=None):
    return dict(verdict=verdict, output=output, diagnostic=diagnostic, timeMs=elapsed, memoryKb=memory)

def stage_file(filename, contents, permissions):
    # The compiler can create artifacts here. The sticky bit protects the
    # supervisor-owned source, which remains readable by the compiler.
    WORK.mkdir(mode=0o700)
    path = WORK / filename
    path.write_bytes(contents)
    path.chmod(permissions)
    WORK.chmod(0o1777)

def stage_source(filename, source):
    stage_file(filename, source.encode("utf-8"), 0o644)

def stage_go_executable(encoded):
    executable = base64.b64decode(encoded, validate=True)
    if not executable.startswith(b"\x7fELF") or len(executable) > MAX_GO_EXECUTABLE_BYTES:
        raise ValueError("Invalid Go executable size")
    stage_file("program", executable, 0o755)

def read_go_executable():
    fd = os.open(WORK / "program", os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as executable:
        info = os.fstat(executable.fileno())
        if not stat.S_ISREG(info.st_mode):
            raise ValueError("Go compiler output is not a regular file")
        contents = executable.read(MAX_GO_EXECUTABLE_BYTES + 1)
    if len(contents) > MAX_GO_EXECUTABLE_BYTES:
        return None
    if not contents.startswith(b"\x7fELF"):
        raise ValueError("Go compiler did not produce an ELF executable")
    return base64.b64encode(contents).decode("ascii")

def stop_process_group(pid):
    # Signal as the subprocess uid and retain the supervisor's saved uid.
    supervisor_uid = os.geteuid()
    os.seteuid(UID)
    try:
        os.killpg(pid, signal.SIGKILL)
    except ProcessLookupError:
        pass
    finally:
        os.seteuid(supervisor_uid)

def invoke(args, data, timeout, limit):
    # Only the stdio file descriptors are inherited by the restricted process.
    with (
        tempfile.TemporaryFile(dir=WORK_ROOT) as stdin,
        tempfile.TemporaryFile(dir=WORK_ROOT) as stdout,
        tempfile.TemporaryFile(dir=WORK_ROOT) as stderr,
    ):
        stdin.write(data.encode())
        stdin.seek(0)
        def restrict():
            cpu = max(1, math.ceil(timeout))
            resource.setrlimit(resource.RLIMIT_CPU, (cpu, cpu + 1))
            resource.setrlimit(resource.RLIMIT_FSIZE, (limit, limit))
            resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
            resource.setrlimit(resource.RLIMIT_NOFILE, (64, 64))
            resource.setrlimit(resource.RLIMIT_NPROC, (48, 48))
            os.setgroups([])
            os.setgid(UID)
            os.setuid(UID)
        start = time.monotonic()
        child = subprocess.Popen(args, cwd=WORK, stdin=stdin, stdout=stdout, stderr=stderr,
            preexec_fn=restrict, start_new_session=True, env={
                "PATH": "/usr/local/bin:/usr/bin:/bin", "HOME": str(WORK),
                "TMPDIR": "/tmp", "LANG": "C.UTF-8", "GOMAXPROCS": "1",
                "GOTOOLCHAIN": "local", "CGO_ENABLED": "0", "GOPROXY": "off", "GOCACHE": "/tmp/go-cache",
            })
        deadline = start + timeout
        timed_out = False
        while True:
            pid, status, usage = os.wait4(child.pid, os.WNOHANG)
            if pid:
                break
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                timed_out = True
                stop_process_group(child.pid)
                _, status, usage = os.wait4(child.pid, 0)
                break
            time.sleep(min(0.005, remaining))
        code = child.returncode = os.waitstatus_to_exitcode(status)
        elapsed = round((time.monotonic() - start) * 1000)
        stdout.seek(0)
        stderr.seek(0)
        return code, timed_out, stdout.read(limit).decode("utf-8", "replace"), stderr.read(16000).decode("utf-8", "replace"), elapsed, usage.ru_maxrss

def main(request):
    filename, compiler, command = TOOLCHAINS[request["language"]]
    if "goExecutable" in request:
        stage_go_executable(request.pop("goExecutable"))
    else:
        stage_source(filename, request["source"])
        compiling_go = request["language"] == "go"
        code, timed_out, _, diagnostic, _, _ = invoke(compiler, "", 45 if compiling_go else 25, 16 * 1024 * 1024)
        if code:
            return result("COMPILATION_ERROR", diagnostic=("Compilation exceeded its limit." if timed_out else diagnostic or "Compiler exited unsuccessfully."))
        if request["compileOnly"]:
            compiled = result("ACCEPTED")
            if compiling_go:
                executable = read_go_executable()
                if not executable:
                    return result("COMPILATION_ERROR", diagnostic="The Go executable exceeds the 8 MiB artifact limit.")
                compiled["goExecutable"] = executable
            return compiled
    if request["language"] == "java":
        command = command[:-1] + ["-Xmx" + str(max(32, request["memoryMb"] - 48)) + "m", command[-1]]
    code, timed_out, output, diagnostic, elapsed, memory = invoke(command, request["input"], request["limitMs"] / 1000, 64 * 1024)
    if timed_out or code == -signal.SIGXCPU:
        return result("TIME_LIMIT_EXCEEDED", elapsed=elapsed, memory=memory)
    if code:
        if ("OutOfMemoryError" in diagnostic or "MemoryError" in diagnostic) and memory >= request["memoryMb"] * 640:
            return result("MEMORY_LIMIT_EXCEEDED", elapsed=elapsed, memory=memory)
        return result("RUNTIME_ERROR", output, diagnostic or f"Program exited with status {code}.", elapsed, memory)
    return result("ACCEPTED", output, diagnostic, elapsed, memory)

if __name__ == "__main__":
    try:
        print(json.dumps(main(json.load(sys.stdin)), ensure_ascii=True), flush=True)
    except Exception as error:
        print(f"Sandbox supervisor failed: {type(error).__name__}, errno={getattr(error, 'errno', None)}", file=sys.stderr, flush=True)
        print(json.dumps(result("INTERNAL_ERROR", diagnostic="Sandbox runner failed.")), flush=True)
