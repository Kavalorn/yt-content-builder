import os from "node:os";
import path from "node:path";
import { REPO_ROOT } from "../../../../platform/config";

export class TranscriptDirectories {
  /** `~/.claude/projects/<slug-від-cwd>/<uuid>.jsonl` — правило slug ніде не зафіксоване. */
  static readonly CLAUDE_CODE = path.join(os.homedir(), ".claude", "projects");
  /** Стрічки pi пише сам сервер — у форматі Claude Code, щоб їх читав той самий переглядач. */
  static readonly PI = path.join(REPO_ROOT, "logs", "pi-sessions");
}
