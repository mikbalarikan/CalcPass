# Bootstrap pinned Spec Kit tooling on a fresh source checkout.
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    if (!(Test-Path -LiteralPath '.specify')) {
        & uvx --from specify-cli==1.5.1 specify init --here --force --integration codex --non-interactive --script ps --integration-options="--events false"
        if ($LASTEXITCODE -ne 0) { throw 'Spec Kit init failed' }
        Copy-Item -LiteralPath 'specs/constitution.md' -Destination '.specify/memory/constitution.md'
    }
    $env:SPECIFY_FEATURE_DIRECTORY = (Resolve-Path 'specs/001-calcpass').Path
    & ./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireTasks -IncludeTasks
} finally {
    Pop-Location
}
