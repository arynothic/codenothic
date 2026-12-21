import base64
import importlib.util
import signal
import stat
import tempfile
import unittest
from pathlib import Path
from unittest.mock import call, patch

MODULE_PATH = Path(__file__).resolve().parents[2] / "services" / "judge" / "sandbox.py"
SPEC = importlib.util.spec_from_file_location("sandbox_supervisor", MODULE_PATH)
supervisor = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(supervisor)


class SandboxSupervisorTest(unittest.TestCase):
    def test_source_staging_does_not_change_ownership(self):
        with tempfile.TemporaryDirectory() as parent:
            work = Path(parent) / "job"
            with patch.object(supervisor, "WORK", work):
                with patch.object(supervisor.os, "chown", side_effect=PermissionError):
                    supervisor.stage_source("main.py", "print(42)\n")
            source = work / "main.py"
            self.assertEqual(source.read_text(encoding="utf-8"), "print(42)\n")
            self.assertEqual(stat.S_IMODE(work.stat().st_mode), 0o1777)
            self.assertEqual(stat.S_IMODE(source.stat().st_mode), 0o644)

    def test_go_compile_returns_a_bounded_file_without_running_it(self):
        with tempfile.TemporaryDirectory() as parent:
            work = Path(parent) / "job"
            def compiler(args, input_text, timeout, size_limit):
                self.assertEqual(args[0], "go")
                self.assertEqual(input_text, "")
                self.assertEqual(timeout, 45)
                self.assertGreater(size_limit, 0)
                (work / "program").write_bytes(b"\x7fELFtest executable")
                return 0, False, "", "", 10, 0
            with patch.object(supervisor, "WORK", work), patch.object(supervisor, "invoke", side_effect=compiler) as invoke:
                result = supervisor.main({
                    "language": "go", "compileOnly": True, "source": "package main",
                    "input": "input reserved for runtime", "limitMs": 100, "memoryMb": 64,
                })
            self.assertEqual(result["verdict"], "ACCEPTED")
            self.assertEqual(base64.b64decode(result["goExecutable"]), b"\x7fELFtest executable")
            self.assertEqual(invoke.call_count, 1)

    def test_go_runtime_stages_the_executable_and_only_invokes_the_program(self):
        with tempfile.TemporaryDirectory() as parent:
            work = Path(parent) / "job"
            def run(args, input_text, timeout, size_limit):
                self.assertEqual(args, ["./program"])
                self.assertEqual(input_text, "19 23")
                self.assertEqual(timeout, 0.75)
                self.assertGreater(size_limit, 0)
                self.assertEqual((work / "program").read_bytes(), b"\x7fELFtest executable")
                self.assertEqual(stat.S_IMODE((work / "program").stat().st_mode), 0o755)
                return 0, False, "42", "", 3, 128
            with patch.object(supervisor, "WORK", work), patch.object(supervisor, "invoke", side_effect=run) as invoke:
                result = supervisor.main({
                    "language": "go", "compileOnly": False, "source": "package main",
                    "input": "19 23", "limitMs": 750, "memoryMb": 64,
                    "goExecutable": base64.b64encode(b"\x7fELFtest executable").decode("ascii"),
                })
            self.assertEqual(result["verdict"], "ACCEPTED")
            self.assertEqual(result["output"], "42")
            self.assertNotIn("goExecutable", result)
            self.assertEqual(invoke.call_count, 1)

    def test_go_artifact_collection_does_not_follow_symlinks(self):
        with tempfile.TemporaryDirectory() as parent:
            work = Path(parent)
            sample = work / "fixture"
            sample.write_bytes(b"fixture")
            (work / "program").symlink_to(sample)
            with patch.object(supervisor, "WORK", work), self.assertRaises(OSError):
                supervisor.read_go_executable()

    def test_timeout_uses_the_restricted_uid_and_restores_supervisor_uid(self):
        operations = []
        with patch.object(supervisor.os, "geteuid", return_value=0):
            with patch.object(supervisor.os, "seteuid", side_effect=lambda uid: operations.append(call.seteuid(uid))):
                with patch.object(supervisor.os, "killpg", side_effect=lambda group, sig: operations.append(call.killpg(group, sig))):
                    supervisor.stop_process_group(123)
        self.assertEqual(operations, [call.seteuid(supervisor.UID), call.killpg(123, signal.SIGKILL), call.seteuid(0)])

    def test_timeout_restores_supervisor_uid_when_the_process_exits_first(self):
        with patch.object(supervisor.os, "geteuid", return_value=0):
            with patch.object(supervisor.os, "seteuid") as switch:
                with patch.object(supervisor.os, "killpg", side_effect=ProcessLookupError):
                    supervisor.stop_process_group(123)
        self.assertEqual(switch.call_args_list, [call(supervisor.UID), call(0)])


if __name__ == "__main__":
    unittest.main()
