# 一格科学 · 线上可达性探测

只用 GET。这套托管对 HEAD 一律返回 404，用 HEAD 会误判成挂了。

用法：
  pwsh -File verify_online.ps1
  pwsh -File verify_online.ps1 -Base "https://xcnw6w23ldqi.doubao.link/app/app_17m7cwqtbcn"

退出码：0 全部通过；1 有项失败。
param(
    [string]$Base = "https://xcnw6w23ldqi.doubao.link/app/app_17m7cwqtbcn"
)

$ErrorActionPreference = "Stop"

$targets = @(
    @{ Name = "首页";           Url = "$Base/";                     Min = 2000 },
    @{ Name = "课时页 light-2";  Url = "$Base/light/2";              Min = 2000 },
    @{ Name = "作品墙";          Url = "$Base/wall";                 Min = 2000 },
    @{ Name = "视频 720p";       Url = "$Base/films/light-2.mp4";    Min = 2000000 },
    @{ Name = "视频封面";        Url = "$Base/films/light-2.jpg";    Min = 20000 }
)

$fail = 0
$rows = @()

foreach ($t in $targets) {
    try {
        $r = Invoke-WebRequest -Uri $t.Url -UseBasicParsing -TimeoutSec 25 -MaximumRedirection 5
        $len = $r.RawContentLength
        if ($null -eq $len -or $len -le 0) { $len = $r.Content.Length }
        $ok = ($r.StatusCode -eq 200) -and ($len -ge $t.Min)
        if (-not $ok) { $fail++ }
        $rows += [pscustomobject]@{
            检查项 = $t.Name
            状态码 = $r.StatusCode
            字节   = $len
            下限   = $t.Min
            结果   = if ($ok) { "通过" } else { "失败" }
        }
    }
    catch {
        $fail++
        $rows += [pscustomobject]@{
            检查项 = $t.Name
            状态码 = "-"
            字节   = 0
            下限   = $t.Min
            结果   = "异常: " + $_.Exception.Message
        }
    }
}

$rows | Format-Table -AutoSize | Out-String -Width 200 | Write-Output

if ($fail -eq 0) {
    Write-Output "全部通过（$($targets.Count) 项）"
    exit 0
}
else {
    Write-Output "有 $fail 项失败"
    exit 1
}
