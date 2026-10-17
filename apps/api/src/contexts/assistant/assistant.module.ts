import { Module, type Provider } from "@nestjs/common";
import { WORKERS_ON } from "../../platform/workers";
import { SettingsModule } from "../settings/public-api";
import { AssistantOptions } from "./application/assistant.options";
import { ModelCatalogService } from "./application/catalog/model-catalog.service";
import { ClaudeCatalogSync } from "./application/claude-code/claude-catalog.sync";
import { ClaudeCatalogWatcher } from "./application/claude-code/claude-catalog.watcher";
import { ClaudeCodeUpdater } from "./application/claude-code/claude-code.updater";
import { ClaudeLoginService } from "./application/claude-code/claude-login.service";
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
import { UsagePanelService } from "./application/usage/usage-panel.service";
import { SessionTranscriptService } from "./application/sessions/session-transcript.service";
import { MODEL_ENGINES } from "./domain/engine/model-engine";
import { CallLogRepository } from "./domain/ports/call-log.port";
import { ClaudeCatalogRepository } from "./domain/ports/claude-catalog.port";
import { ClaudeCodeInstallation } from "./domain/ports/claude-code-installation.port";
import { ForeignModelCatalog } from "./domain/ports/foreign-model-catalog.port";
import { ProviderKeyStore } from "./domain/ports/provider-key-store.port";
import { PROVIDER_KEY_VERIFIERS } from "./domain/ports/provider-key-verifier.port";
import { SessionTranscripts } from "./domain/ports/session-transcripts.port";
import { ClaudeCodeBinary } from "./infrastructure/claude-code/claude-code.binary";
import { ClaudeCodeCli } from "./infrastructure/claude-code/claude-code.cli";
import { ClaudeCodeEngine } from "./infrastructure/claude-code/claude-code.engine";
import { ClaudeCodeHandshake } from "./infrastructure/claude-code/claude-code.handshake";
import { ClaudeCodeLogin } from "./infrastructure/claude-code/claude-code.login";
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
import { FileProviderKeyStore } from "./infrastructure/provider-keys/file-provider-key.store";
import { GroqKeyVerifier } from "./infrastructure/provider-keys/groq-key.verifier";
import { OpenRouterBalanceClient } from "./infrastructure/provider-keys/openrouter-balance.client";
import { OpenRouterKeyVerifier } from "./infrastructure/provider-keys/openrouter-key.verifier";
import { ClaudeUsageStore } from "./infrastructure/usage/claude-usage.store";
import { FileSessionTranscripts } from "./infrastructure/transcripts/file-session.transcripts";
import { SessionFileLocator } from "./infrastructure/transcripts/session-file.locator";
import { AssistantSettingsController } from "./interface/http/assistant-settings.controller";
import { ClaudeModelsController } from "./interface/http/claude-models.controller";
import { SessionsController } from "./interface/http/sessions.controller";
import { UsageController } from "./interface/http/usage.controller";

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
  ClaudeUsageStore,
  ClaudeCodeCli,
  ClaudeCodeHandshake,
  ClaudeCodeLogin,
  ClaudeCodeBinary,
  ClaudeCodeEngine,
  OpenRouterCatalogClient,
  PiRuntime,
  PiRetryPolicy,
  PiToolkit,
  PiTranscriptWriter,
  PiEngine,
  OpenRouterKeyVerifier,
  OpenRouterBalanceClient,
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
  ClaudeLoginService,
  ClaudeCatalogWatcher,
  ModelLimitService,
  LimitResumeWatcher,
  ProviderKeysService,
  SessionTranscriptService,
  UsagePanelService,
];

/** Контекст помічника: усе, що стосується викликів моделі. */
@Module({
  imports: [SettingsModule],
  controllers: [ClaudeModelsController, SessionsController, AssistantSettingsController, UsageController],
  providers: [OPTIONS, ...PORTS, ...INFRASTRUCTURE, ...APPLICATION],
  exports: [
    ModelCallService,
    ModelCallHistory,
    ModelCatalogService,
    ModelLimitService,
    SessionTranscriptService,
    ProviderKeyStore,
  ],
})
export class AssistantModule {}
