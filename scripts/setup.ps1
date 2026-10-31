# Установка всього монорепо з нуля — або перевірка вже встановленого.
#
#   git clone --recursive <repo> yt-content-builder
#   cd yt-content-builder
#   powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
#
# Скрипт ідемпотентний: повторний запуск нічого не перекачує й не перезбирає,
# якщо все вже на місці. Ваги моделей лягають туди, куди вказує config.json
# (services.*.data), і в кеш HuggingFace ($env:HF_HOME).
#
#   -SkipWeights   не качати ваги (лише код і оточення)
#   -Only tts      лише одна аппа: tts | music | enhance | web

param(
    [switch]$SkipWeights,
    [ValidateSet("", "tts", "music", "enhance", "web")]
    [string]$Only = ""
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

function Step($text) { Write-Host "`n==> $text" -ForegroundColor Cyan }
function Need($cmd, $hint) {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        Write-Host "[ПОМИЛКА] Немає '$cmd' у PATH. $hint" -ForegroundColor Red
        exit 1
    }
}
function Wants($name) { return ($Only -eq "") -or ($Only -eq $name) }

# ── інструменти ──────────────────────────────────────────────────────────────
Step "Перевіряю інструменти"
Need git    "https://git-scm.com/download/win"
Need bun    "powershell -c `"irm bun.sh/install.ps1 | iex`""
Need node   "https://nodejs.org — на Node працює сервер даних (Nest) і збірка інтерфейсу"
Need npm    "https://nodejs.org (Remotion у відео-аппі ставиться через npm)"
Need uv     "powershell -c `"irm https://astral.sh/uv/install.ps1 | iex`""
Need ffmpeg "winget install -e --id Gyan.FFmpeg  (потрібен озвучці, музиці й рендеру)"

if (Get-Command nvidia-smi -ErrorAction SilentlyContinue) {
    $driver = (& nvidia-smi --query-gpu=driver_version,name,memory.total --format=csv,noheader) -join "; "
    Write-Host "GPU: $driver"
    $major = [int](($driver -split "[.,]")[0])
    if ($major -lt 570) {
        Write-Host "[УВАГА] Драйвер NVIDIA < 570: CUDA 12.8 (music) не запуститься." -ForegroundColor Yellow
    }
} else {
    Write-Host "[УВАГА] nvidia-smi не знайдено — моделям потрібна відеокарта NVIDIA." -ForegroundColor Yellow
}

# Кеш uv на тому ж диску, що й репозиторій: тоді оточення збираються жорсткими
# посиланнями з кешу, а не копіями — це ~15 ГБ torch замість ~30.
if (-not $env:UV_CACHE_DIR) {
    $env:UV_CACHE_DIR = Join-Path ([IO.Path]::GetPathRoot($Root)) "uv-cache"
    Write-Host "UV_CACHE_DIR = $env:UV_CACHE_DIR (задайте змінну оточення, щоб змінити)"
}

# Python пише в консоль UTF-8 сам, а у перенаправлений вивід (лог, CI) — кодовою
# сторінкою системи, cp1252: перша ж кирилиця в повідомленні скрипта ваг валила
# установку, хоч ваги вже лежали на місці. Сервер даних сервісам ставить те саме.
$env:PYTHONIOENCODING = "utf-8"

# ── код ──────────────────────────────────────────────────────────────────────
Step "Підмодулі (ACE-Step 1.5, UniPASE)"
git submodule update --init --recursive
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# ── конфіг ───────────────────────────────────────────────────────────────────
$config = Get-Content (Join-Path $Root "config.json") -Raw -Encoding UTF8 | ConvertFrom-Json

# ── JS ───────────────────────────────────────────────────────────────────────
if (Wants "web") {
    Step "bun install (api + web)"
    bun install
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    # Версія Node важлива не сама по собі, а через `better-sqlite3`: він
    # нативний, і готові збірки є лише під актуальні версії.
    $node = (& node --version) -replace "^v", ""
    if ([int]($node -split "\.")[0] -lt 20) {
        Write-Host "[ПОМИЛКА] Node $node застарий — потрібен 20 або новіший." -ForegroundColor Red
        exit 1
    }
    Write-Host "Node $node"

    # Відео-аппа — на npm зі своїм package-lock: конвеєр кличе в ній `npx
    # remotion`, `npx eslint` і `npx tsc`, а bun кладе в node_modules/.bin свої
    # обгортки, яких npx не бачить. Залежності одні на всі канали: теки каналів
    # у `channels/` свого package.json не мають.
    $video = Join-Path $Root $config.video.root
    Step "$($config.video.root) — npm ci"
    Push-Location $video
    npm ci --no-audit --no-fund
    $code = $LASTEXITCODE
    Pop-Location
    if ($code -ne 0) { exit $code }
}

# ── Python-сервіси ───────────────────────────────────────────────────────────
foreach ($name in @("tts", "music", "enhance")) {
    if (-not (Wants $name)) { continue }
    $app = Join-Path $Root "apps\$name"
    $data = $config.services.$name.data

    Step "$name — оточення (uv sync)"
    uv sync --frozen --project $app
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    if (-not (Test-Path $data)) {
        New-Item -ItemType Directory -Force $data | Out-Null
        Write-Host "створено $data"
    }

    if ($SkipWeights) { continue }
    Step "$name — ваги"
    switch ($name) {
        "tts"    { uv run --frozen --project $app tts-download }
        "music"  { uv run --frozen --project $app music-download --data $data }
        "enhance" { uv run --frozen --project $app enhance-download --data $data }
    }
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Step "Готово. Запуск: start.bat"
