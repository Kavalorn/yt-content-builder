import { BadRequestException, Injectable, Logger, type OnApplicationShutdown } from "@nestjs/common";
import type { ClaudeLoginState } from "@ycb/contracts";
import { AssistantOptions } from "../assistant.options";
import { ClaudeLoginOutput, type LoginOutcome, type LoginProcess } from "../../domain/claude-code/claude-login";
import { ClaudeCodeInstallation } from "../../domain/ports/claude-code-installation.port";
import { ClaudeCatalogSync } from "./claude-catalog.sync";

const URL_WAIT_MS = 30_000;
const CODE_WAIT_MS = 60_000;
/** Відкриту сторінку входу не тримають годинами — далі CLI гаситься. */
const LOGIN_TTL_MS = 15 * 60_000;

export const LOGIN_OFF = "вхід у Claude тут вимкнений (YCB_NO_LIVE_CATALOG)";

/**
 * Новий вхід Claude Code в акаунт — з вебу, коли OAuth протермінувався.
 *
 * Один `claude auth login` на процес за раз. Посилання з нього віддається
 * сторінці: на цій машині CLI сам відкриє браузер і дочекається колбеку, а з
 * телефона код зі сторінки входу вставляють у поле — CLI читає його зі stdin.
 */
@Injectable()
export class ClaudeLoginService implements OnApplicationShutdown {
  private readonly logger = new Logger("Models");
  private process: LoginProcess | null = null;
  private expiry: NodeJS.Timeout | null = null;
  private phase: ClaudeLoginState["phase"] = "idle";
  private url: string | null = null;
  private note: string | null = null;
  /** Збої входу до цієї мітки полагоджено новим входом. */
  private signedInAt = 0;

  constructor(
    private readonly options: AssistantOptions,
    private readonly installation: ClaudeCodeInstallation,
    private readonly sync: ClaudeCatalogSync,
  ) {}

  state(): ClaudeLoginState {
    const problem = this.installation.signInProblem();
    return {
      phase: this.phase,
      url: this.url,
      note: this.note,
      problem: problem && problem.at > this.signedInAt ? problem.message : null,
    };
  }

  /** Повторне натискання під час входу не плодить другий CLI — віддає той самий стан. */
  async start(): Promise<ClaudeLoginState> {
    if (!this.options.liveCatalog) {
      this.phase = "failed";
      this.note = LOGIN_OFF;
      return this.state();
    }
    if (this.process) return this.state();

    let process: LoginProcess;
    try {
      process = this.installation.login();
    } catch (error) {
      this.phase = "failed";
      this.note = ClaudeLoginService.said(error);
      return this.state();
    }
    this.process = process;
    this.phase = "starting";
    this.url = null;
    this.note = null;
    this.expiry = setTimeout(() => this.stop(process, "час на вхід вийшов — почніть знову"), LOGIN_TTL_MS);
    this.expiry.unref();
    void process.done.then((outcome) => this.finished(process, outcome));

    try {
      const url = await ClaudeLoginService.within(process.url, URL_WAIT_MS);
      if (this.process === process) {
        this.url = url;
        this.phase = "waiting";
      }
    } catch (error) {
      this.stop(process, ClaudeLoginService.said(error));
    }
    return this.state();
  }

  /** Відповідь чекає, поки CLI обміняє код на токен, — щоб сторінка одразу побачила, чим скінчилось. */
  async submit(code: unknown): Promise<ClaudeLoginState> {
    const process = this.process;
    if (!process || this.phase !== "waiting") throw new BadRequestException("вхід не почато — натисніть «увійти» ще раз");
    if (typeof code !== "string" || !ClaudeLoginOutput.isCode(code)) {
      throw new BadRequestException("код неповний — скопіюйте його цілим, разом із частиною після #");
    }
    this.phase = "checking";
    process.submit(code);
    await ClaudeLoginService.within(process.done, CODE_WAIT_MS).catch(() => null);
    return this.state();
  }

  cancel(): ClaudeLoginState {
    if (this.process) this.stop(this.process, null);
    return this.state();
  }

  onApplicationShutdown(): void {
    this.process?.cancel();
  }

  private async finished(process: LoginProcess, outcome: LoginOutcome): Promise<void> {
    if (this.process !== process) return;
    this.release();
    this.url = null;
    if (!outcome.ok) {
      this.phase = "failed";
      this.note = ClaudeLoginOutput.failureOf(outcome.output);
      this.logger.warn(`вхід у Claude не вдався: ${this.note}`);
      return;
    }
    this.phase = "done";
    this.note = null;
    this.signedInAt = Date.now();
    this.logger.log("Claude Code знову в акаунті");
    // Разом із входом міг змінитись тариф, а з ним — і доступні моделі.
    await this.sync.check();
  }

  private stop(process: LoginProcess, note: string | null): void {
    if (this.process !== process) return;
    this.release();
    process.cancel();
    this.phase = note ? "failed" : "idle";
    this.note = note;
    this.url = null;
  }

  private release(): void {
    this.process = null;
    if (this.expiry) clearTimeout(this.expiry);
    this.expiry = null;
  }

  private static within<T>(promise: Promise<T>, ms: number): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Claude Code не відповів за ${Math.round(ms / 1000)} с`)), ms);
    });
    return Promise.race([promise, late]).finally(() => clearTimeout(timer));
  }

  private static said(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
