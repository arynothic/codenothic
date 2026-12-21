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
