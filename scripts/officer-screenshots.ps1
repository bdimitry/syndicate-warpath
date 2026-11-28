Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$root = Join-Path (Split-Path -Parent $PSScriptRoot) 'officer-screenshots'

function Save-OfficerImage([string]$group, [System.Drawing.Image]$image) {
    $name = $group.Trim()
    if (!$name -or $name -match '[. ]$|^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.|$)' -or
        $name.IndexOfAny([IO.Path]::GetInvalidFileNameChars()) -ge 0) {
        throw 'Введите группу без служебных символов Windows.'
    }
    $folder = Join-Path $root $name
    [IO.Directory]::CreateDirectory($folder) | Out-Null
    $bytes = New-Object IO.MemoryStream
    try {
        $image.Save($bytes, [Drawing.Imaging.ImageFormat]::Png)
        $stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
        for ($i = 0; ; $i++) {
            $suffix = if ($i) { "-$i" } else { '' }
            $path = Join-Path $folder ("$stamp$suffix.png")
            try { $stream = [IO.File]::Open($path, 'CreateNew', 'Write', 'None') }
            catch [IO.IOException] { if ([IO.File]::Exists($path)) { continue }; throw }
            try { $bytes.Position = 0; $bytes.CopyTo($stream) }
            finally { $stream.Dispose() }
            return $path
        }
    } finally { $bytes.Dispose() }
}

Add-Type -TypeDefinition @'
using System.Runtime.InteropServices;
public static class OfficerClipboard {
    [DllImport("user32.dll")]
    public static extern uint GetClipboardSequenceNumber();
}
'@

function Get-ClipboardVersion { [OfficerClipboard]::GetClipboardSequenceNumber() }
function Get-CaptureImage { [Windows.Forms.Clipboard]::GetImage() }

function Save-ClipboardCapture([string]$group) {
    $version = Get-ClipboardVersion
    if ($script:lastSaved -eq $version) { return }
    $image = Get-CaptureImage
    if (!$image) { return }
    try {
        if ((Get-ClipboardVersion) -ne $version) { return }
        $path = Save-OfficerImage $group $image
        $script:lastSaved = $version
        return $path
    } finally { $image.Dispose() }
}

function Update-Recognition {
    if ($script:job) {
        if (!$script:job.IsCompleted) { return }
        try { $null = $worker.EndInvoke($script:job) } finally { $script:job = $null }
    }
    if ($pending.Count) {
        $worker.Commands.Clear()
        $null = $worker.AddScript({
            param($path)
            $id = Read-OfficerName $path
            if ($id) { [IO.File]::Move($path, [IO.Path]::ChangeExtension($path, "$id.png")) }
        }).AddArgument($pending.Dequeue())
        $script:job = $worker.BeginInvoke()
    }
}

if ($MyInvocation.InvocationName -eq '.') { return }
[Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
$pending = New-Object 'System.Collections.Generic.Queue[string]'
$worker = [PowerShell]::Create()
$worker.Runspace = [runspacefactory]::CreateRunspace()
$worker.Runspace.ApartmentState = 'STA'
$worker.Runspace.Open()
$null = $worker.AddScript('. $args[0]').AddArgument((Join-Path $PSScriptRoot 'officer-ocr.ps1')).Invoke()
[Windows.Forms.Application]::EnableVisualStyles()
$form = New-Object Windows.Forms.Form
$form.Text = 'SyndiCate — снимки офицеров'
$form.ClientSize = New-Object Drawing.Size(580, 255)
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.StartPosition = 'CenterScreen'
$form.KeyPreview = $true
$form.Font = New-Object Drawing.Font('Segoe UI', 10)
$label = New-Object Windows.Forms.Label
$label.SetBounds(18, 16, 530, 26)
$label.Text = 'Группа офицеров'
$nameBox = New-Object Windows.Forms.ComboBox
$nameBox.Items.AddRange(@('наземные бесплатные', 'наземные платные'))
$nameBox.SetBounds(18, 45, 540, 30)
$tip = New-Object Windows.Forms.Label
$auto = New-Object Windows.Forms.CheckBox
$auto.Text = 'Автосохранение из буфера'
$auto.SetBounds(18, 82, 540, 30)
$tip.SetBounds(18, 119, 540, 60)
$tip.Text = 'Включите автосохранение и нажимайте Alt+PrtSc в игре. Пока оно включено, сохраняется каждое новое изображение из буфера. Для смены группы снимите галочку.'
$status = New-Object Windows.Forms.Label
$status.SetBounds(18, 184, 540, 65)
$form.Controls.AddRange(@($label, $nameBox, $auto, $tip, $status))
$auto.Add_CheckedChanged({
    if ($auto.Checked -and !$nameBox.Text.Trim()) {
        $auto.Checked = $false
        $status.Text = 'Сначала выберите или введите группу.'
        return
    }
    $nameBox.Enabled = !$auto.Checked
    $script:lastSeen = Get-ClipboardVersion
    if ($auto.Checked) { $status.Text = 'Готово к съёмке: ' + $nameBox.Text }
    else { $status.Text = 'Автосохранение выключено. Доступна вставка Ctrl+V.' }
})
function Receive-Screenshot {
    $path = Save-ClipboardCapture $nameBox.Text
    if ($path) {
        $pending.Enqueue($path)
        $status.Text = 'Сохранено: ' + $path.Substring($root.Length + 1)
    }
}
$timer = New-Object Windows.Forms.Timer
$timer.Interval = 120
$timer.Add_Tick({
    try {
        if ($auto.Checked) {
            $version = Get-ClipboardVersion
            if ($version -ne $script:lastSeen) {
                Receive-Screenshot
                if ((Get-ClipboardVersion) -eq $version) { $script:lastSeen = $version }
            }
        }
        Update-Recognition
    } catch { $status.Text = $_.Exception.Message }
})
$form.Add_KeyDown({
    param($sender, $event)
    if (!$event.Control -or $event.KeyCode -ne 'V') { return }
    try {
        if (![Windows.Forms.Clipboard]::ContainsImage()) {
            $status.Text = 'В буфере нет снимка.'
            return
        }
        $event.SuppressKeyPress = $true
        Receive-Screenshot
    } catch { $status.Text = $_.Exception.Message }
})
$form.Add_Shown({ $nameBox.Focus(); $timer.Start() })
[Windows.Forms.Application]::Run($form)
$timer.Dispose()
try {
    while ($script:job -or $pending.Count) {
        if ($script:job) { $null = $script:job.AsyncWaitHandle.WaitOne() }
        Update-Recognition
    }
} finally { $worker.Runspace.Dispose(); $worker.Dispose() }
