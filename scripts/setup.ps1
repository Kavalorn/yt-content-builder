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
#   -Only tts      лише одна аппа: tts | music | thumbs | web

param(
    [switch]$SkipWeights,
    [ValidateSet("", "tts", "music", "thumbs", "web")]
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
Need npm    "https://nodejs.org (Remotion у відео-аппах ставиться через npm)"
Need uv     "powershell -c `"irm https://astral.sh/uv/install.ps1 | iex`""
Need ffmpeg "winget install -e --id Gyan.FFmpeg  (потрібен озвучці, музиці й рендеру)"

if (Get-Command nvidia-smi -ErrorAction SilentlyContinue) {
    $driver = (& nvidia-smi --query-gpu=driver_version,name,memory.total --format=csv,noheader) -join "; "
    Write-Host "GPU: $driver"
    $major = [int](($driver -split "[.,]")[0])
    if ($major -lt 570) {
        Write-Host "[УВАГА] Драйвер NVIDIA < 570: CUDA 12.8 (music, thumbs) не запуститься." -ForegroundColor Yellow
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

# ── код ──────────────────────────────────────────────────────────────────────
Step "Підмодулі (ACE-Step 1.5)"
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

    # Відео-аппи — на npm зі своїм package-lock, як і були: конвеєр кличе в них
    # `npx remotion` і `npm run lint`, а bun кладе в node_modules/.bin свої
    # обгортки, яких npx не бачить.
    foreach ($video in Get-ChildItem (Join-Path $Root "apps") -Directory -Filter "video-*") {
        Step "$($video.Name) — npm ci"
        Push-Location $video.FullName
        npm ci --no-audit --no-fund
        $code = $LASTEXITCODE
        Pop-Location
        if ($code -ne 0) { exit $code }
    }
}

# ── Python-сервіси ───────────────────────────────────────────────────────────
foreach ($name in @("tts", "music", "thumbs")) {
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
        "thumbs" {
            # Ваги Krea закриті: потрібна прийнята ліцензія й логін у HuggingFace.
            uv run --frozen --project $app thumbs-download
            if ($LASTEXITCODE -ne 0) {
                Write-Host "[УВАГА] Прийміть ліцензію на https://huggingface.co/krea/Krea-2-Turbo і виконайте:" -ForegroundColor Yellow
                Write-Host "        uv run --project apps\thumbs hf auth login" -ForegroundColor Yellow
            }
        }
        "music"  { uv run --frozen --project $app music-download --data $data }
    }
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Step "Готово. Запуск: start.bat"
