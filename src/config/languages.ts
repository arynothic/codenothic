export const languageIds = ["cpp17", "cpp20", "java", "python", "javascript", "typescript", "go"] as const;
export type Language = (typeof languageIds)[number];

const cpp = "#include <iostream>\nusing namespace std;\n\nint main() {\n    cin.tie(nullptr)->sync_with_stdio(false);\n    // Read stdin and write your answer.\n    return 0;\n}\n";

export const languages = {
  cpp17: { label: "C++17", monaco: "cpp", starter: cpp, file: "main.cpp" },
  cpp20: { label: "C++20", monaco: "cpp", starter: cpp, file: "main.cpp" },
  java: { label: "Java 17", monaco: "java", starter: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner input = new Scanner(System.in);\n    }\n}\n", file: "Main.java" },
  python: { label: "Python 3", monaco: "python", starter: "import sys\n\ndef main():\n    data = sys.stdin.read().split()\n    # Write your solution here.\n\nif __name__ == '__main__':\n    main()\n", file: "main.py" },
  javascript: { label: "JavaScript", monaco: "javascript", starter: "const fs = require('node:fs');\nconst tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);\n\n// Write your solution here.\n", file: "main.cjs" },
  typescript: { label: "TypeScript", monaco: "typescript", starter: "import { readFileSync } from 'node:fs';\nconst tokens = readFileSync(0, 'utf8').trim().split(/\\s+/);\n\n// Write your solution here.\n", file: "main.ts" },
  go: { label: "Go", monaco: "go", starter: "package main\n\nimport (\n    \"bufio\"\n    \"fmt\"\n    \"os\"\n)\n\nfunc main() {\n    in := bufio.NewReader(os.Stdin)\n    var n int\n    fmt.Fscan(in, &n)\n}\n", file: "main.go" },
} satisfies Record<Language, { label: string; monaco: string; starter: string; file: string }>;
