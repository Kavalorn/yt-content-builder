import "./index.css";
import { Composition, Still } from "remotion";
import { Thumbnail } from "./thumbnail/Thumbnail";
import { defaultThumbProps, type ThumbProps } from "./thumbnail/props";
import { Thumb } from "./_thumbtest/Thumb";
import { Thumb as HowToLiveHappyThumb } from "./how-to-live-happy/Thumb";
import { Thumb as AiIn2027Thumb } from "./ai-in-2027-what-awaits-us/Thumb";
import { Thumb as TopMlopsThumb } from "./top-mlops-tools-in-2026/Thumb";
import { Main as MusicAiMain } from "./music-ai/Main";
import {
  FPS as MA_FPS,
  TOTAL_DURATION as MA_TOTAL,
  sec as maSec,
} from "./music-ai/timeline";
import { Main as JohnWickMain } from "./how-to-live-like-john-wick/Main";
import {
  FPS as JW_FPS,
  TOTAL_DURATION as JW_TOTAL,
  sec as jwSec,
} from "./how-to-live-like-john-wick/timeline";
import { Main as Top5Main } from "./top-5-local-llm-tools-and-models-in-2026/Main";
import {
  FPS as T5_FPS,
  TOTAL_DURATION as T5_TOTAL,
  sec as t5Sec,
} from "./top-5-local-llm-tools-and-models-in-2026/timeline";
import { Main as WhyLocalTtsMain } from "./why-local-text-to-speech-drifts/Main";
import {
  FPS as WLTD_FPS,
  TOTAL_DURATION as WLTD_TOTAL,
  sec as wltdSec,
} from "./why-local-text-to-speech-drifts/timeline";
import { Main as HowToLiveHappyMain } from "./how-to-live-happy/Main";
import {
  FPS as HTLH_FPS,
  TOTAL_DURATION as HTLH_TOTAL,
  sec as htlhSec,
} from "./how-to-live-happy/timeline";
import { Main as TopMlopsMain } from "./top-mlops-tools-in-2026/Main";
import {
  FPS as MLOPS_FPS,
  TOTAL_DURATION as MLOPS_TOTAL,
  sec as mlopsSec,
} from "./top-mlops-tools-in-2026/timeline";
import { Main as KvCacheMain } from "./stop-wasting-gpu-vram-a-deep-dive-into-k/Main";
import {
  FPS as KV_FPS,
  TOTAL_DURATION as KV_TOTAL,
  sec as kvSec,
} from "./stop-wasting-gpu-vram-a-deep-dive-into-k/timeline";
import { Main as AiIn2027Main } from "./ai-in-2027-what-awaits-us/Main";
import {
  FPS as AI27_FPS,
  TOTAL_DURATION as AI27_TOTAL,
  sec as ai27Sec,
} from "./ai-in-2027-what-awaits-us/timeline";
import { Main as FineTuningMain } from "./llm-fine-tuning-without-millions-saving/Main";
import {
  FPS as FT_FPS,
  TOTAL_DURATION as FT_TOTAL,
  sec as ftSec,
} from "./llm-fine-tuning-without-millions-saving/timeline";
import { Main as BitNetMain } from "./the-end-of-gpus-why-1-58-bit-ai-is-the-f/Main";
import {
  FPS as BN_FPS,
  TOTAL_DURATION as BN_TOTAL,
  sec as bnSec,
} from "./the-end-of-gpus-why-1-58-bit-ai-is-the-f/timeline";
import { Main as PeftBattleMain } from "./the-peft-battle-lora-vs-dora-pissa-and-g/Main";
import {
  FPS as PB_FPS,
  TOTAL_DURATION as PB_TOTAL,
  sec as pbSec,
} from "./the-peft-battle-lora-vs-dora-pissa-and-g/timeline";
import { Main as JalapenoMain } from "./openai-jalape-o-better-than-nvidia-black/Main";
import {
  FPS as JL_FPS,
  TOTAL_DURATION as JL_TOTAL,
  sec as jlSec,
} from "./openai-jalape-o-better-than-nvidia-black/timeline";
import { Main as RustForAiMain } from "./the-real-reason-big-companies-are-bettin/Main";
import {
  FPS as RA_FPS,
  TOTAL_DURATION as RA_TOTAL,
  sec as raSec,
} from "./the-real-reason-big-companies-are-bettin/timeline";
import { Main as OpenaiBrakesMain } from "./the-real-reason-openai-just-hit-the-brak/Main";
import {
  FPS as OB_FPS,
  TOTAL_DURATION as OB_TOTAL,
  sec as obSec,
} from "./the-real-reason-openai-just-hit-the-brak/timeline";
import { Main as TaalasMain } from "./17-000-tokens-a-second-the-chip-that-mak/Main";
import {
  FPS as TL_FPS,
  TOTAL_DURATION as TL_TOTAL,
  sec as tlSec,
} from "./17-000-tokens-a-second-the-chip-that-mak/timeline";
import { Main as PhotonicsMain } from "./forget-transistors-we-are-computing-with/Main";
import {
  FPS as PH_FPS,
  TOTAL_DURATION as PH_TOTAL,
  sec as phSec,
} from "./forget-transistors-we-are-computing-with/timeline";
import { Main as ThreeTechMain } from "./three-technologies-that-will-finally-mak/Main";
import {
  FPS as TT_FPS,
  TOTAL_DURATION as TT_TOTAL,
  sec as ttSec,
} from "./three-technologies-that-will-finally-mak/timeline";
import { Main as Gpt7LeakMain } from "./the-wild-gpt-7-0-leak-that-openai-kept-q/Main";
import {
  FPS as G7_FPS,
  TOTAL_DURATION as G7_TOTAL,
  sec as g7Sec,
} from "./the-wild-gpt-7-0-leak-that-openai-kept-q/timeline";
import { Main as TrillionMain } from "./the-truth-about-trillion-parameter-model/Main";
import {
  FPS as TP_FPS,
  TOTAL_DURATION as TP_TOTAL,
  sec as tpSec,
} from "./the-truth-about-trillion-parameter-model/timeline";
import { Main as FreeTokenMain } from "./how-to-run-a-300-000-ai-model-on-your-ga/Main";
import {
  FPS as HR_FPS,
  TOTAL_DURATION as HR_TOTAL,
  sec as hrSec,
} from "./how-to-run-a-300-000-ai-model-on-your-ga/timeline";
import { Main as ConnectomeMain } from "./modern-ai-is-horribly-inefficient-compar/Main";
import {
  FPS as MI_FPS,
  TOTAL_DURATION as MI_TOTAL,
  sec as miSec,
} from "./modern-ai-is-horribly-inefficient-compar/timeline";
import { Main as TypeSafeMain } from "./the-40-million-bet-against-conversationa/Main";
import {
  FPS as TS_FPS,
  TOTAL_DURATION as TS_TOTAL,
  sec as tsSec,
} from "./the-40-million-bet-against-conversationa/timeline";
import { Main as TrickMain } from "./the-trick-that-let-ai-agents-bypass-a-re/Main";
import {
  FPS as TR_FPS,
  TOTAL_DURATION as TR_TOTAL,
  sec as trSec,
} from "./the-trick-that-let-ai-agents-bypass-a-re/timeline";
import { Main as EmberMain } from "./ember-1/Main";
import {
  FPS as EM_FPS,
  TOTAL_DURATION as EM_TOTAL,
  sec as emSec,
} from "./ember-1/timeline";
import { Main as JevOrLayaMain } from "./jev-or-laya-which-one-to-use/Main";
import {
  FPS as JOL_FPS,
  TOTAL_DURATION as JOL_TOTAL,
  sec as jolSec,
} from "./jev-or-laya-which-one-to-use/timeline";
import { Main as SolMain } from "./gpt-6-1-sol-beats-gpt-6-sol-by-6-4-point/Main";
import {
  FPS as SOL_FPS,
  TOTAL_DURATION as SOL_TOTAL,
  sec as solSec,
} from "./gpt-6-1-sol-beats-gpt-6-sol-by-6-4-point/timeline";
import { Main as SpyingMain } from "./your-ai-chatbot-is-spying-on-you-a-priva/Main";
import {
  FPS as SPY_FPS,
  TOTAL_DURATION as SPY_TOTAL,
  sec as spySec,
} from "./your-ai-chatbot-is-spying-on-you-a-priva/timeline";
import { Main as JeevesMain } from "./this-open-source-model-fixes-jev-s-bigge/Main";
import {
  FPS as JVS_FPS,
  TOTAL_DURATION as JVS_TOTAL,
  sec as jvsSec,
} from "./this-open-source-model-fixes-jev-s-bigge/timeline";
import { Main as LivenerfMain } from "./livenerf-has-opus-5-5-been-nerfed-yet/Main";
import {
  FPS as LN_FPS,
  TOTAL_DURATION as LN_TOTAL,
  sec as lnSec,
} from "./livenerf-has-opus-5-5-been-nerfed-yet/timeline";
import { Main as HumanClicksMain } from "./why-this-ai-agent-s-clicks-look-human-an/Main";
import {
  FPS as HC_FPS,
  TOTAL_DURATION as HC_TOTAL,
  sec as hcSec,
} from "./why-this-ai-agent-s-clicks-look-human-an/timeline";
import { Main as SelfCopyMain } from "./why-ai-agents-are-copying-themselves-wit/Main";
import {
  FPS as SC_FPS,
  TOTAL_DURATION as SC_TOTAL,
  sec as scSec,
} from "./why-ai-agents-are-copying-themselves-wit/timeline";
import { Main as LocalMathMain } from "./the-only-three-times-local-ai-actually-m/Main";
import {
  FPS as LM_FPS,
  TOTAL_DURATION as LM_TOTAL,
  sec as lmSec,
} from "./the-only-three-times-local-ai-actually-m/timeline";
import { Main as Pi10Main } from "./pi-1-0-what-s-actually-new-in-the-minima/Main";
import {
  FPS as PI_FPS,
  TOTAL_DURATION as PI_TOTAL,
  sec as piSec,
} from "./pi-1-0-what-s-actually-new-in-the-minima/timeline";
import { Main as WhistleMain } from "./a-speech-model-that-fits-in-16-9-mb-and/Main";
import {
  FPS as WH_FPS,
  TOTAL_DURATION as WH_TOTAL,
  sec as whSec,
} from "./a-speech-model-that-fits-in-16-9-mb-and/timeline";
import { Main as LearnToCodeMain } from "./should-you-still-learn-to-code-a-cs-prof/Main";
import {
  FPS as LC_FPS,
  TOTAL_DURATION as LC_TOTAL,
  sec as lcSec,
} from "./should-you-still-learn-to-code-a-cs-prof/timeline";
import { Main as DecisionOneMain } from "./microsoft-decision-1-vs-gpt-6-sol-same-q/Main";
import {
  FPS as MD_FPS,
  TOTAL_DURATION as MD_TOTAL,
  sec as mdSec,
} from "./microsoft-decision-1-vs-gpt-6-sol-same-q/timeline";
import { Main as KarpathyGapMain } from "./karpathy-the-ai-understanding-gap-is-get/Main";
import {
  FPS as KG_FPS,
  TOTAL_DURATION as KG_TOTAL,
  sec as kgSec,
} from "./karpathy-the-ai-understanding-gap-is-get/timeline";
import { Main as MuseWonderMain } from "./muse-wonder-full-meta-s-answer-to-gpt-an/Main";
import {
  FPS as MW_FPS,
  TOTAL_DURATION as MW_TOTAL,
  sec as mwSec,
} from "./muse-wonder-full-meta-s-answer-to-gpt-an/timeline";
import { Main as ScionMain } from "./why-anthropic-dropped-git-for-their-own/Main";
import {
  FPS as SN_FPS,
  TOTAL_DURATION as SN_TOTAL,
  sec as snSec,
} from "./why-anthropic-dropped-git-for-their-own/timeline";
import { Main as OpenCodeTwoMain } from "./opencode-2-0-can-now-run-a-thousand-mcp/Main";
import {
  FPS as OC_FPS,
  TOTAL_DURATION as OC_TOTAL,
  sec as ocSec,
} from "./opencode-2-0-can-now-run-a-thousand-mcp/timeline";
import { Main as MuseSparkOpenMain } from "./meta-s-muse-spark-open-816b-parameters-o/Main";
import {
  FPS as MSO_FPS,
  TOTAL_DURATION as MSO_TOTAL,
  sec as msoSec,
} from "./meta-s-muse-spark-open-816b-parameters-o/timeline";
import { Main as NotMessyMain } from "./neural-networks-aren-t-messy-the-ai-inte/Main";
import {
  FPS as NM_FPS,
  TOTAL_DURATION as NM_TOTAL,
  sec as nmSec,
} from "./neural-networks-aren-t-messy-the-ai-inte/timeline";
import { Main as FluxKleinMain } from "./free-fast-fits-on-8gb-flux-3-image-klein/Main";
import {
  FPS as FK_FPS,
  TOTAL_DURATION as FK_TOTAL,
  sec as fkSec,
} from "./free-fast-fits-on-8gb-flux-3-image-klein/timeline";
import { Main as FlashBeatsProMain } from "./deepseek-s-new-model-beats-v4-pro-for-1/Main";
import {
  FPS as DSF_FPS,
  TOTAL_DURATION as DSF_TOTAL,
  sec as dsfSec,
} from "./deepseek-s-new-model-beats-v4-pro-for-1/timeline";
import { Main as TimestralMain } from "./mistral-s-209m-model-just-beat-every-tim/Main";
import {
  FPS as TMS_FPS,
  TOTAL_DURATION as TMS_TOTAL,
  sec as tmsSec,
} from "./mistral-s-209m-model-just-beat-every-tim/timeline";
import { Main as CollisionsMain } from "./the-ai-that-will-learn-from-billions-of/Main";
import {
  FPS as COL_FPS,
  TOTAL_DURATION as COL_TOTAL,
  sec as colSec,
} from "./the-ai-that-will-learn-from-billions-of/timeline";
import { Main as DeepInferMain } from "./deepseek-open-sources-deepinfer-but-not/Main";
import {
  FPS as DI_FPS,
  TOTAL_DURATION as DI_TOTAL,
  sec as diSec,
} from "./deepseek-open-sources-deepinfer-but-not/timeline";
import { Main as VoxtralMain } from "./voxtral-3-beats-whisper-and-scribe-v2-in/Main";
import {
  FPS as VOX_FPS,
  TOTAL_DURATION as VOX_TOTAL,
  sec as voxSec,
} from "./voxtral-3-beats-whisper-and-scribe-v2-in/timeline";
import { Main as MythosMain } from "./dario-amodei-admits-anthropic-sat-on-myt/Main";
import {
  FPS as MY_FPS,
  TOTAL_DURATION as MY_TOTAL,
  sec as mySec,
} from "./dario-amodei-admits-anthropic-sat-on-myt/timeline";
import { Main as NextTokenMain } from "./next-token-prediction-is-dead-stanford-s/Main";
import {
  FPS as NTP_FPS,
  TOTAL_DURATION as NTP_TOTAL,
  sec as ntpSec,
} from "./next-token-prediction-is-dead-stanford-s/timeline";
import { Main as Php8512Main } from "./php-8-5-12-patches-two-critical-rce-bugs/Main";
import {
  FPS as PHP_FPS,
  TOTAL_DURATION as PHP_TOTAL,
  sec as phpSec,
} from "./php-8-5-12-patches-two-critical-rce-bugs/timeline";
import { Main as OldCnnMain } from "./a-10-year-old-cnn-beat-gpt-6-astra-and-c/Main";
import {
  FPS as CNN_FPS,
  TOTAL_DURATION as CNN_TOTAL,
  sec as cnnSec,
} from "./a-10-year-old-cnn-beat-gpt-6-astra-and-c/timeline";
import { Main as MoreWorkMain } from "./ai-didn-t-save-time-it-gave-us-more-work/Main";
import {
  FPS as MWK_FPS,
  TOTAL_DURATION as MWK_TOTAL,
  sec as mwkSec,
} from "./ai-didn-t-save-time-it-gave-us-more-work/timeline";
import { Main as SkillsExpireMain } from "./why-your-90-of-ai-skills-expire-in-6-mon/Main";
import {
  FPS as SKX_FPS,
  TOTAL_DURATION as SKX_TOTAL,
  sec as skxSec,
} from "./why-your-90-of-ai-skills-expire-in-6-mon/timeline";
import { Main as DeskillingMain } from "./ai-isn-t-replacing-engineers-it-s-making/Main";
import {
  FPS as DSK_FPS,
  TOTAL_DURATION as DSK_TOTAL,
  sec as dskSec,
} from "./ai-isn-t-replacing-engineers-it-s-making/timeline";

/* Unused in-progress compositions */
/* import { Main as FrontendAiMain } from "./frontend-ai/Main";
import {
  AUDIO_DURATION as FA_DURATION,
  FPS as FA_FPS,
  sec as faSec,
} from "./frontend-ai/timeline";
import { Main as PendingClarificationMain } from "./pending-clarification/Main";
import { Main as Qwen27BMain } from "./qwen-27b/Main";
import {
  FPS as QW_FPS,
  TOTAL_DURATION as QW_TOTAL,
  sec as qwSec,
} from "./qwen-27b/timeline";
import {
  FPS as PC_FPS,
  TOTAL_DURATION as PC_TOTAL,
  sec as pcSec,
} from "./pending-clarification/timeline";
import { Main as DriftMain } from "./tts-drift/Main";
import {
  FPS as DR_FPS,
  TOTAL_DURATION as DR_TOTAL,
  sec as drSec,
} from "./tts-drift/timeline";
import { Main as StorytellingMain } from "./tts-storytelling/Main";
import {
  FPS as ST_FPS,
  TOTAL_DURATION as ST_TOTAL,
  sec as stSec,
} from "./tts-storytelling/timeline";
import { Main } from "./tts-showdown/Main";
import { AUDIO_DURATION, FPS, sec } from "./tts-showdown/timeline"; */

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Одна мініатюра на весь проєкт: вона нічого не знає про конкретне
          відео, усе приходить у props. Відкривається в Studio як /Thumbnail,
          тож розкладку можна доводити наживо, без пайплайну. */}
      <Still
        id="Thumbnail"
        component={Thumbnail}
        width={1280}
        height={720}
        defaultProps={defaultThumbProps}
      />
      <Still
        id="ThumbTest"
        component={Thumb}
        width={1280}
        height={720}
        defaultProps={{
          title: "Suno vs Udio vs MiniMax",
          subtitle: null,
          background: null,
          accent: "#15F2D6",
          badge: "AI Music",
          logo: true,
          variant: 0,
        } as ThumbProps}
      />
      <Still
        id="ThumbHowToLiveHappy"
        component={HowToLiveHappyThumb}
        width={1280}
        height={720}
        defaultProps={{
          title: "How to Live Happy",
          subtitle: null,
          background: null,
          accent: "#15F2D6",
          badge: null,
          logo: true,
          variant: 0,
        } as ThumbProps}
      />
      <Still
        id="ThumbAiIn2027WhatAwaitsUs"
        component={AiIn2027Thumb}
        width={1280}
        height={720}
        defaultProps={{
          title: "Two endings",
          subtitle: "One of them ends us",
          background: null,
          accent: "#15F2D6",
          badge: "AI 2027 · forecast",
          logo: true,
          variant: 0,
        } as ThumbProps}
      />
      <Still
        id="ThumbTopMlopsToolsIn2026"
        component={TopMlopsThumb}
        width={1280}
        height={720}
        defaultProps={{
          title: "Nine tools. One goes first",
          subtitle: "The stack serious teams actually run",
          background: null,
          accent: "#15F2D6",
          badge: "MLOps · 2026",
          logo: true,
          variant: 0,
        } as ThumbProps}
      />
      <Composition
        id="TheRealReasonBigCompaniesAreBettin"
        component={RustForAiMain}
        durationInFrames={raSec(RA_TOTAL)}
        fps={RA_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="StopWastingGpuVramADeepDiveIntoK"
        component={KvCacheMain}
        durationInFrames={kvSec(KV_TOTAL)}
        fps={KV_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="TopMlopsToolsIn2026"
        component={TopMlopsMain}
        durationInFrames={mlopsSec(MLOPS_TOTAL)}
        fps={MLOPS_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="AiIn2027WhatAwaitsUs"
        component={AiIn2027Main}
        durationInFrames={ai27Sec(AI27_TOTAL)}
        fps={AI27_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="MusicAI"
        component={MusicAiMain}
        durationInFrames={maSec(MA_TOTAL)}
        fps={MA_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Top5LocalLlmToolsAndModelsIn2026"
        component={Top5Main}
        durationInFrames={t5Sec(T5_TOTAL)}
        fps={T5_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="WhyLocalTextToSpeechDrifts"
        component={WhyLocalTtsMain}
        durationInFrames={wltdSec(WLTD_TOTAL)}
        fps={WLTD_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="HowToLiveHappy"
        component={HowToLiveHappyMain}
        durationInFrames={htlhSec(HTLH_TOTAL)}
        fps={HTLH_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="HowToLiveLikeJohnWick"
        component={JohnWickMain}
        durationInFrames={jwSec(JW_TOTAL)}
        fps={JW_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="LlmFineTuningWithoutMillionsSaving"
        component={FineTuningMain}
        durationInFrames={ftSec(FT_TOTAL)}
        fps={FT_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="TheEndOfGpusWhy158BitAiIsTheF"
        component={BitNetMain}
        durationInFrames={bnSec(BN_TOTAL)}
        fps={BN_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="ThePeftBattleLoraVsDoraPissaAndG"
        component={PeftBattleMain}
        durationInFrames={pbSec(PB_TOTAL)}
        fps={PB_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="OpenaiJalapeOBetterThanNvidiaBlack"
        component={JalapenoMain}
        durationInFrames={jlSec(JL_TOTAL)}
        fps={JL_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="TheRealReasonOpenaiJustHitTheBrak"
        component={OpenaiBrakesMain}
        durationInFrames={obSec(OB_TOTAL)}
        fps={OB_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="17000TokensASecondTheChipThatMak"
        component={TaalasMain}
        durationInFrames={tlSec(TL_TOTAL)}
        fps={TL_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="ForgetTransistorsWeAreComputingWith"
        component={PhotonicsMain}
        durationInFrames={phSec(PH_TOTAL)}
        fps={PH_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="ThreeTechnologiesThatWillFinallyMak"
        component={ThreeTechMain}
        durationInFrames={ttSec(TT_TOTAL)}
        fps={TT_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="TheWildGpt70LeakThatOpenaiKeptQ"
        component={Gpt7LeakMain}
        durationInFrames={g7Sec(G7_TOTAL)}
        fps={G7_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="TheTruthAboutTrillionParameterModel"
        component={TrillionMain}
        durationInFrames={tpSec(TP_TOTAL)}
        fps={TP_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="HowToRunA300000AiModelOnYourGa"
        component={FreeTokenMain}
        durationInFrames={hrSec(HR_TOTAL)}
        fps={HR_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="ModernAiIsHorriblyInefficientCompar"
        component={ConnectomeMain}
        durationInFrames={miSec(MI_TOTAL)}
        fps={MI_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="The40MillionBetAgainstConversationa"
        component={TypeSafeMain}
        durationInFrames={tsSec(TS_TOTAL)}
        fps={TS_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="TheTrickThatLetAiAgentsBypassARe"
        component={TrickMain}
        durationInFrames={trSec(TR_TOTAL)}
        fps={TR_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Ember1"
        component={EmberMain}
        durationInFrames={emSec(EM_TOTAL)}
        fps={EM_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="JevOrLayaWhichOneToUse"
        component={JevOrLayaMain}
        durationInFrames={jolSec(JOL_TOTAL)}
        fps={JOL_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Gpt61SolBeatsGpt6SolBy64Point"
        component={SolMain}
        durationInFrames={solSec(SOL_TOTAL)}
        fps={SOL_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="ThisOpenSourceModelFixesJevSBigge"
        component={JeevesMain}
        durationInFrames={jvsSec(JVS_TOTAL)}
        fps={JVS_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="YourAiChatbotIsSpyingOnYouAPriva"
        component={SpyingMain}
        durationInFrames={spySec(SPY_TOTAL)}
        fps={SPY_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="LivenerfHasOpus55BeenNerfedYet"
        component={LivenerfMain}
        durationInFrames={lnSec(LN_TOTAL)}
        fps={LN_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="WhyThisAiAgentSClicksLookHumanAn"
        component={HumanClicksMain}
        durationInFrames={hcSec(HC_TOTAL)}
        fps={HC_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="WhyAiAgentsAreCopyingThemselvesWit"
        component={SelfCopyMain}
        durationInFrames={scSec(SC_TOTAL)}
        fps={SC_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="TheOnlyThreeTimesLocalAiActuallyM"
        component={LocalMathMain}
        durationInFrames={lmSec(LM_TOTAL)}
        fps={LM_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Pi10WhatSActuallyNewInTheMinima"
        component={Pi10Main}
        durationInFrames={piSec(PI_TOTAL)}
        fps={PI_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="ASpeechModelThatFitsIn169MbAnd"
        component={WhistleMain}
        durationInFrames={whSec(WH_TOTAL)}
        fps={WH_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="ShouldYouStillLearnToCodeACsProf"
        component={LearnToCodeMain}
        durationInFrames={lcSec(LC_TOTAL)}
        fps={LC_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="MicrosoftDecision1VsGpt6SolSameQ"
        component={DecisionOneMain}
        durationInFrames={mdSec(MD_TOTAL)}
        fps={MD_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="KarpathyTheAiUnderstandingGapIsGet"
        component={KarpathyGapMain}
        durationInFrames={kgSec(KG_TOTAL)}
        fps={KG_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="MuseWonderFullMetaSAnswerToGptAn"
        component={MuseWonderMain}
        durationInFrames={mwSec(MW_TOTAL)}
        fps={MW_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="WhyAnthropicDroppedGitForTheirOwn"
        component={ScionMain}
        durationInFrames={snSec(SN_TOTAL)}
        fps={SN_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Opencode20CanNowRunAThousandMcp"
        component={OpenCodeTwoMain}
        durationInFrames={ocSec(OC_TOTAL)}
        fps={OC_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="MetaSMuseSparkOpen816bParametersO"
        component={MuseSparkOpenMain}
        durationInFrames={msoSec(MSO_TOTAL)}
        fps={MSO_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="NeuralNetworksArenTMessyTheAiInte"
        component={NotMessyMain}
        durationInFrames={nmSec(NM_TOTAL)}
        fps={NM_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="FreeFastFitsOn8gbFlux3ImageKlein"
        component={FluxKleinMain}
        durationInFrames={fkSec(FK_TOTAL)}
        fps={FK_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="DeepseekSNewModelBeatsV4ProFor1"
        component={FlashBeatsProMain}
        durationInFrames={dsfSec(DSF_TOTAL)}
        fps={DSF_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="MistralS209mModelJustBeatEveryTim"
        component={TimestralMain}
        durationInFrames={tmsSec(TMS_TOTAL)}
        fps={TMS_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="TheAiThatWillLearnFromBillionsOf"
        component={CollisionsMain}
        durationInFrames={colSec(COL_TOTAL)}
        fps={COL_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="DeepseekOpenSourcesDeepinferButNot"
        component={DeepInferMain}
        durationInFrames={diSec(DI_TOTAL)}
        fps={DI_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Voxtral3BeatsWhisperAndScribeV2In"
        component={VoxtralMain}
        durationInFrames={voxSec(VOX_TOTAL)}
        fps={VOX_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="DarioAmodeiAdmitsAnthropicSatOnMyt"
        component={MythosMain}
        durationInFrames={mySec(MY_TOTAL)}
        fps={MY_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="NextTokenPredictionIsDeadStanfordS"
        component={NextTokenMain}
        durationInFrames={ntpSec(NTP_TOTAL)}
        fps={NTP_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Php8512PatchesTwoCriticalRceBugs"
        component={Php8512Main}
        durationInFrames={phpSec(PHP_TOTAL)}
        fps={PHP_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="A10YearOldCnnBeatGpt6AstraAndC"
        component={OldCnnMain}
        durationInFrames={cnnSec(CNN_TOTAL)}
        fps={CNN_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="AiDidnTSaveTimeItGaveUsMoreWork"
        component={MoreWorkMain}
        durationInFrames={mwkSec(MWK_TOTAL)}
        fps={MWK_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="WhyYour90OfAiSkillsExpireIn6Mon"
        component={SkillsExpireMain}
        durationInFrames={skxSec(SKX_TOTAL)}
        fps={SKX_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="AiIsnTReplacingEngineersItSMaking"
        component={DeskillingMain}
        durationInFrames={dskSec(DSK_TOTAL)}
        fps={DSK_FPS}
        width={1920}
        height={1080}
      />
      {/* <Composition
        id="Qwen27B"
        component={Qwen27BMain}
        durationInFrames={qwSec(QW_TOTAL)}
        fps={QW_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="FrontendAI"
        component={FrontendAiMain}
        durationInFrames={faSec(FA_DURATION) + 20}
        fps={FA_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="PendingClarification"
        component={PendingClarificationMain}
        durationInFrames={pcSec(PC_TOTAL)}
        fps={PC_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="TtsDrift"
        component={DriftMain}
        durationInFrames={drSec(DR_TOTAL)}
        fps={DR_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="TTSStorytelling"
        component={StorytellingMain}
        durationInFrames={stSec(ST_TOTAL)}
        fps={ST_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="TTSShowdown"
        component={Main}
        durationInFrames={sec(AUDIO_DURATION) + 20}
        fps={FPS}
        width={1920}
        height={1080}
      /> */}
    </>
  );
};
