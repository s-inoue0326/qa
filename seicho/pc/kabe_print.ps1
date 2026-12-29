# 壁に貼る紙「のびるビル」を、毎日 夕方6時10分に印刷する。予約は 18:10 と 20:10 の2つ（18:10 に刷れたら、20:10 は何もしない）（Windows PowerShell 5.1、文字コードは UTF-8 BOM 付きで保存）
#   -Printer 名前 … 使うプリンター（空なら既定）   -Max 1 … 先頭の何枚だけ刷るか（試し刷り用。0＝全部）   -Date 2026-12-27 … その日の分（試し刷り用）   -Test … 済みの印を見ない・付けない
#   -Dry … 印刷せず、紙が何枚できたかだけ確かめる   -Ntfy … 知らせの送り先（空なら知らせない）   -Prof … Chrome のプロファイルのフォルダー名
param([string]$Printer = '', [int]$Max = 0, [switch]$Test, [switch]$Dry, [string]$Ntfy = '', [string]$Prof = '', [string]$Date = '', [string]$Url = 'https://s-inoue0326.github.io/qa/seicho/')
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'kabe_print'; New-Item -ItemType Directory -Force $dir | Out-Null
$day = if ($Date) { $Date } else { Get-Date -Format 'yyyy-MM-dd' }; $mark = Join-Path $dir "done_$day.txt"
function Log($t) { Add-Content -Path (Join-Path $dir 'log.txt') -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ' + $t) -Encoding UTF8 }
# 知らせの題名の頭（だれあてか）。人の名前はここに書かず、PCの中の ate.txt（UTF-8、1行。例：【勉強アプリ開発→○○さん】）から読む。無ければ名前なし
$ate = Join-Path $dir 'ate.txt'; $to = if (Test-Path $ate) { ([IO.File]::ReadAllText($ate)).Trim() } else { '【勉強アプリ開発】' }
function Tell($title, $body) {
  Log "$title / $body"; if (-not $Ntfy) { return }
  $b = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($to + $title))
  try { [Net.ServicePointManager]::SecurityProtocol = 'Tls12'; Invoke-WebRequest -UseBasicParsing -Method Post -Uri $Ntfy -Headers @{ Title = "=?UTF-8?B?$b?=" } -Body ([Text.Encoding]::UTF8.GetBytes($body)) -TimeoutSec 20 | Out-Null } catch { Log ('知らせを送れない: ' + $_.Exception.Message) }
}
# 同時に2つ動かない・1日に2回刷らない
$mx = New-Object Threading.Mutex($false, 'Local\kabe_print'); if (-not $mx.WaitOne(0)) { exit }
try {
  if (-not $Test -and (Test-Path $mark)) { exit }
  $dl = (New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path
  $chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $chrome) { throw 'Chrome が見つかりません' }
  # 紙を作る。読めなければ、3分あけて3回まで
  $o = $null
  for ($i = 1; $i -le 3; $i++) {
    $t0 = (Get-Date).AddSeconds(-2); $a = @("$Url`?t=$([DateTimeOffset]::Now.ToUnixTimeSeconds())#auto$(if ($Date) { "=$Date" })"); if ($Prof) { $a = @("--profile-directory=`"$Prof`"") + $a }
    Start-Process $chrome -ArgumentList $a
    for ($s = 0; $s -lt 60; $s++) {
      Start-Sleep 3; $f = Get-ChildItem -LiteralPath $dl -Filter "kabe_$day*.json" | Where-Object { $_.LastWriteTime -ge $t0 } | Sort-Object LastWriteTime | Select-Object -Last 1
      if ($f) { Start-Sleep 1; try { $o = [IO.File]::ReadAllText($f.FullName) | ConvertFrom-Json } catch { $o = $null }; if ($o) { Remove-Item -LiteralPath $f.FullName; break } }
    }
    if ($o -and -not $o.err) { break }; if ($i -lt 3) { Log "読めない（$i 回目） $($o.err)"; Start-Sleep 180 }
  }
  if (-not $o) { Tell '壁の紙を印刷できませんでした' '紙を作る画面から、ファイルが届きませんでした。PCの Chrome を確かめてください。'; exit 1 }
  $n = @($o.pages).Count; Log "できた紙 $n 枚 種類 $($o.kind) 記録 $($o.seen) $($o.err)"
  if ($o.err) { Tell '壁の紙を印刷できませんでした' "お子さんの記録を読めませんでした（$($o.err)）。親の画面「お子さんの成長」から、後で印刷できます。"; if (-not $Test) { Set-Content $mark 'err' }; exit 1 }
  if ($n -eq 0 -and -not $Test -and (Get-Date).Hour -lt 20) { Log '紙がまだ無い。20時すぎにもう一度見る'; exit }
  if ($n -eq 0) { Tell '今日の壁の紙はありません' "宿題の紙を解いた記録が、今日は届いていません（最後に届いたのは $($o.seen)）。"; if (-not $Test) { Set-Content $mark '0' }; exit }
  if ($Dry) { "dry: $n"; exit }
  if (-not $Printer) { $Printer = (Get-CimInstance Win32_Printer -Filter 'Default=TRUE').Name }
  # 紙切れなどの時は送らない（ためておかない）。18:10 に1回だけ知らせ、20:10 にもう一度見て、直っていれば刷る
  $bad = 'PaperOut|PaperJam|Offline|DoorOpen|NoToner'; $told = Join-Path $dir "told_$day.txt"; $st = [string](Get-Printer -Name $Printer).PrinterStatus
  if ($st -match $bad) {
    if (Test-Path $told) { Log "まだ刷れない（$st）" } else { Set-Content $told $st; Tell '壁の紙を印刷できません' "プリンターが刷れない状態です（$(if ($st -match 'PaperOut') { '用紙切れ' } else { $st })）。夜8時10分までに直ると、$n 枚が自動で出ます。" }
    exit 1
  }
  # 印刷：A4 に、縦横の比を変えずに、紙の刷れる範囲いっぱいで
  Add-Type -AssemblyName System.Drawing
  $img = @($o.pages | ForEach-Object { [Drawing.Image]::FromStream((New-Object IO.MemoryStream(, [Convert]::FromBase64String($_)))) }); if ($Max -gt 0) { $img = @($img | Select-Object -First $Max) }
  $script:k = 0; $pd = New-Object Drawing.Printing.PrintDocument; $pd.PrinterSettings.PrinterName = $Printer; if (-not $pd.PrinterSettings.IsValid) { throw "プリンター $Printer が見つかりません" }
  $pd.DocumentName = "nobiru_biru_$day"; $pd.PrintController = New-Object Drawing.Printing.StandardPrintController; $pd.DefaultPageSettings.Landscape = $false; $pd.PrinterSettings.Duplex = 'Simplex'   # 1人1枚。両面のままだと、2人分が1枚の表と裏になる
  $a4 = $pd.PrinterSettings.PaperSizes | Where-Object { $_.Kind -eq 'A4' } | Select-Object -First 1; if ($a4) { $pd.DefaultPageSettings.PaperSize = $a4 }
  $pd.add_PrintPage({ param($q, $e)
      $m = $img[$script:k]; $r = $e.PageSettings.PrintableArea; $z = [Math]::Min($r.Width / $m.Width, $r.Height / $m.Height); $w = $m.Width * $z; $h = $m.Height * $z
      $e.Graphics.InterpolationMode = 'HighQualityBicubic'; $e.Graphics.DrawImage($m, [single](($r.Width - $w) / 2), [single](($r.Height - $h) / 2), [single]$w, [single]$h); $script:k++; $e.HasMorePages = $script:k -lt $img.Count })
  $pd.Print(); if (-not $Test) { Set-Content $mark $img.Count }   # 送った時点で印を付ける（後で電源が入った時に二重に出ないように）
  # 4分待っても終わらなければ、取り消して知らせる。刷り終わった物を待ちに残すプリンターもあるので、「印刷済み」で紙切れでなければ終わりとみなす
  $left = @()
  for ($s = 0; $s -lt 24; $s++) {
    Start-Sleep 10; $st = [string](Get-Printer -Name $Printer).PrinterStatus
    $left = @(Get-PrintJob -PrinterName $Printer | Where-Object { $_.DocumentName -eq "nobiru_biru_$day" -and -not ([string]$_.JobStatus -match 'Printed|Complete' -and $st -notmatch $bad) }); if (-not $left.Count) { break }
  }
  if ($left.Count) { $left | Remove-PrintJob -ErrorAction SilentlyContinue; Set-Content $told $st; Tell '壁の紙が途中で止まりました' "$($img.Count)枚を送りましたが、最後まで出ませんでした（$st）。残りは取り消しました。「お子さんの成長」の画面から、あとで印刷できます。" } else { Tell '壁の紙を印刷しました' "$($img.Count)枚です。壁の紙を貼りかえてください。" }
} catch { Tell '壁の紙を印刷できませんでした' $_.Exception.Message; exit 1 } finally { $mx.ReleaseMutex() }
