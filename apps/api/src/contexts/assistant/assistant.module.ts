import { Module, type OnModuleInit, type Provider } from "@nestjs/common";
import { WORKERS_ON } from "../../platform/workers";
import { SettingsModule } from "../settings/public-api";
import { AssistantOptions } from "./application/assistant.options";
import { ModelCatalogService } from "./application/catalog/model-catalog.service";
import { ClaudeCatalogSync } from "./application/claude-code/claude-catalog.sync";
import { ClaudeCatalogWatcher } from "./application/claude-code/claude-catalog.watcher";
import { ClaudeCodeUpdater } from "./application/claude-code/claude-code.updater";
import { ClaudeSubscriptionService } from "./application/claude-code/claude-subscription.service";
import { LimitResumeWatcher } from "./application/limits/limit-resume.watcher";
import { ModelLimitService } from "./application/limits/model-limit.service";
import { CallReporter } from "./application/model-call/call-reporter";
import { LiveCallRegistry } from "./application/model-call/live-call.registry";
import { ModelCallHistory } from "./application/model-call/model-call.history";
import { ModelCallService } from "./application/model-call/model-call.service";
import { ModelEngineSelector } from "./application/model-call/model-engine.selector";
import { ModelProfileResolver } from "./application/model-call/model-profile.resolver";
import { AssistantPreferences } from "./application/preferences/assistant-preferences";
import { ProviderKeysService } from "./application/provider-keys/provider-keys.service";
import { SessionTranscriptService } from "./application/sessions/session-transcript.service";
import { MODEL_ENGINES } from "./domain/engine/model-engine";
import { CallLogRepository } from "./domain/ports/call-log.port";
import { ClaudeCatalogRepository } from "./domain/ports/claude-catalog.port";
import { ClaudeCodeInstallation } from "./domain/ports/claude-code-installation.port";
import { ForeignModelCatalog } from "./domain/ports/foreign-model-catalog.port";
import { JobJournal } from "./domain/ports/job-journal.port";
import { JobProfiles } from "./domain/ports/job-profiles.port";
import { LimitedJobs } from "./domain/ports/limited-jobs.port";
import { ProviderKeyStore } from "./domain/ports/provider-key-store.port";
import { PROVIDER_KEY_VERIFIERS } from "./domain/ports/provider-key-verifier.port";
import { SessionTranscripts } from "./domain/ports/session-transcripts.port";
import { ClaudeCodeBinary } from "./infrastructure/claude-code/claude-code.binary";
import { ClaudeCodeCli } from "./infrastructure/claude-code/claude-code.cli";
import { ClaudeCodeEngine } from "./infrastructure/claude-code/claude-code.engine";
import { ClaudeCodeHandshake } from "./infrastructure/claude-code/claude-code.handshake";
import { LocalClaudeCodeInstallation } from "./infrastructure/claude-code/local-claude-code.installation";
import { DrizzleCallLogRepository } from "./infrastructure/persistence/drizzle-call-log.repository";
import { SettingsClaudeCatalogRepository } from "./infrastructure/persistence/settings-claude-catalog.repository";
import { OpenRouterCatalogClient } from "./infrastructure/pi/openrouter-catalog.client";
import { PiModelCatalog } from "./infrastructure/pi/pi-model.catalog";
import { PiRetryPolicy } from "./infrastructure/pi/pi-retry.policy";
import { PiTranscriptWriter } from "./infrastructure/pi/pi-transcript.writer";
import { PiEngine } from "./infrastructure/pi/pi.engine";
import { PiRuntime } from "./infrastructure/pi/pi.runtime";
import { PiToolkit } from "./infrastructure/pi/tools/pi.toolkit";
import { ProductionJobJournal } from "./infrastructure/production/production-job-journal";
import { ProductionJobProfiles } from "./infrastructure/production/production-job-profiles";
import { ProductionLimitedJobs } from "./infrastructure/production/production-limited-jobs";
import { FileProviderKeyStore } from "./infrastructure/provider-keys/file-provider-key.store";
import { GroqKeyVerifier } from "./infrastructure/provider-keys/groq-key.verifier";
import { OpenRouterKeyVerifier } from "./infrastructure/provider-keys/openrouter-key.verifier";
import { FileSessionTranscripts } from "./infrastructure/transcripts/file-session.transcripts";
import { SessionFileLocator } from "./infrastructure/transcripts/session-file.locator";
import { AssistantSettingsController } from "./interface/http/assistant-settings.controller";
import { ClaudeModelsController } from "./interface/http/claude-models.controller";
import { SessionsController } from "./interface/http/sessions.controller";
import { AssistantBridge } from "./interface/legacy/assistant.bridge";

const OPTIONS: Provider = {
  provide: AssistantOptions,
  useFactory: (): AssistantOptions => ({
    liveCatalog: process.env.YCB_NO_LIVE_CATALOG !== "1",
    backgroundWorkers: WORKERS_ON,
  }),
};

const PORTS: Provider[] = [
  { provide: CallLogRepository, useClass: DrizzleCallLogRepository },
  { provide: ClaudeCatalogRepository, useClass: SettingsClaudeCatalogRepository },
  { provide: ClaudeCodeInstallation, useClass: LocalClaudeCodeInstallation },
  { provide: ForeignModelCatalog, useClass: PiModelCatalog },
  { provide: ProviderKeyStore, useClass: FileProviderKeyStore },
  { provide: SessionTranscripts, useClass: FileSessionTranscripts },
  { provide: JobProfiles, useClass: ProductionJobProfiles },
  { provide: JobJournal, useClass: ProductionJobJournal },
  { provide: LimitedJobs, useClass: ProductionLimitedJobs },
  {
    provide: MODEL_ENGINES,
    useFactory: (cli: ClaudeCodeEngine, pi: PiEngine) => [cli, pi],
    inject: [ClaudeCodeEngine, PiEngine],
  },
  {
    provide: PROVIDER_KEY_VERIFIERS,
    useFactory: (openRouter: OpenRouterKeyVerifier, groq: GroqKeyVerifier) => [openRouter, groq],
    inject: [OpenRouterKeyVerifier, GroqKeyVerifier],
  },
];

const INFRASTRUCTURE: Provider[] = [
  ClaudeCodeCli,
  ClaudeCodeHandshake,
  ClaudeCodeBinary,
  ClaudeCodeEngine,
  OpenRouterCatalogClient,
  PiRuntime,
  PiRetryPolicy,
  PiToolkit,
  PiTranscriptWriter,
  PiEngine,
  OpenRouterKeyVerifier,
  GroqKeyVerifier,
  SessionFileLocator,
];

const APPLICATION: Provider[] = [
  AssistantPreferences,
  LiveCallRegistry,
  CallReporter,
  ModelCallHistory,
  ModelProfileResolver,
  ModelEngineSelector,
  ModelCallService,
  ModelCatalogService,
  ClaudeSubscriptionService,
  ClaudeCatalogSync,
  ClaudeCodeUpdater,
  ClaudeCatalogWatcher,
  ModelLimitService,
  LimitResumeWatcher,
  ProviderKeysService,
  SessionTranscriptService,
];

/** Контекст помічника: усе, що стосується викликів моделі. */
@Module({
  imports: [SettingsModule],
  controllers: [ClaudeModelsController, SessionsController, AssistantSettingsController],
  providers: [OPTIONS, ...PORTS, ...INFRASTRUCTURE, ...APPLICATION],
  exports: [ModelCallService, ModelCallHistory, ModelCatalogService, ModelLimitService, SessionTranscriptService],
})
export class AssistantModule implements OnModuleInit {
  constructor(
    private readonly calls: ModelCallService,
    private readonly catalog: ModelCatalogService,
    private readonly limits: ModelLimitService,
    private readonly sessions: SessionTranscriptService,
  ) {}

  onModuleInit(): void {
    AssistantBridge.connect({
      calls: this.calls,
      catalog: this.catalog,
      limits: this.limits,
      sessions: this.sessions,
    });
  }
}
