Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$awaitMethod = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1

function Wait-WinRt($operation, [type]$type) {
    $task = $awaitMethod.MakeGenericMethod($type).Invoke($null, @($operation))
    return $task.GetAwaiter().GetResult()
}

function Read-OfficerName([string]$path) {
    if (!$script:aliases) {
        $source = Join-Path (Split-Path -Parent $PSScriptRoot) 'src/officers.js'
        $rows = & node.exe --input-type=module -e "import {pathToFileURL} from 'node:url';const {officers}=await import(pathToFileURL(process.argv[1]));console.log(JSON.stringify(officers))" $source
        if ($LASTEXITCODE -ne 0) { throw 'Каталог недоступен.' }
        $script:aliases = @{}
        foreach ($entry in ($rows | ConvertFrom-Json).PSObject.Properties) {
            foreach ($alias in @($entry.Value.ru, $entry.Value.en, $entry.Value.name)) {
                if ($alias) {
                    $key = ($alias -replace '[^\p{L}\p{N}]','').ToLowerInvariant()
                    $script:aliases[$key] = @($script:aliases[$key] | Where-Object {$_}) + $entry.Name
                }
            }
        }
        $catalogPath = Join-Path (Split-Path -Parent $PSScriptRoot) 'public/catalog/officers/locales/ru.json'
        if (Test-Path -LiteralPath $catalogPath) {
            $catalog = Get-Content -LiteralPath $catalogPath -Raw -Encoding UTF8 | ConvertFrom-Json
            foreach ($entry in $catalog.PSObject.Properties) {
                foreach ($alias in @($entry.Value.name, $entry.Value.fullName)) {
                    $key = ($alias -replace '[^\p{L}\p{N}]','').ToLowerInvariant()
                    $script:aliases[$key] = @($script:aliases[$key] | Where-Object {$_}) + $entry.Name
                }
            }
        }
    }
    $file = Wait-WinRt ([Windows.Storage.StorageFile]::GetFileFromPathAsync($path)) ([Windows.Storage.StorageFile])
    $stream = Wait-WinRt ($file.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime])
    try {
        $decoder = Wait-WinRt ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
        $bitmap = Wait-WinRt ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime])
        try {
            $ids = @(
                foreach ($language in [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages) {
                    if ($language.LanguageTag -notmatch '^(ru|en)') { continue }
                    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($language)
                    $result = Wait-WinRt ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult,Windows.Foundation,ContentType=WindowsRuntime])
                    foreach ($line in $result.Lines) {
                        $key = ($line.Text -replace '[^\p{L}\p{N}]','').ToLowerInvariant()
                        if ($script:aliases.ContainsKey($key)) { $script:aliases[$key] }
                    }
                }
            ) | Sort-Object -Unique
            if (@($ids | Where-Object {$_}).Count -eq 1) { return $ids }
        } finally { $bitmap.Dispose() }
    } finally { $stream.Dispose() }
}
