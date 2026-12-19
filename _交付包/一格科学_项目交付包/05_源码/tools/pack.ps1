# 一格科学 · 打交付包
#
# 把 _交付包\一格科学_项目交付包 压成一个 zip，同时算一份 SHA256 清单。
#
# 用法：
#   pwsh -File pack.ps1
#   pwsh -File pack.ps1 -Src "D:\somewhere\一格科学_项目交付包" -Out "D:\somewhere\dist"
#
# 产出：
#   <Out>\一格科学_项目交付包.zip
#   <Out>\SHA256.txt
param(
    [string]$Src = "",
    [string]$Out = ""
)

if (-not $Src) { $Src = (Resolve-Path "$PSScriptRoot\..\..").Path }
if (-not $Out) { $Out = (Join-Path (Resolve-Path "$PSScriptRoot\..\..\..").Path "dist") }

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $Src)) { throw "源目录不存在: $Src" }
New-Item -ItemType Directory -Force -Path $Out | Out-Null

$name = Split-Path -Leaf $Src
$zip = Join-Path $Out "$name.zip"
if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force }

Write-Output "打包: $Src"
Add-Type -AssemblyName System.IO.Compression.FileSystem
# 用 .NET 而不是 Compress-Archive：后者在 Windows 上会把 zip 内路径写成反斜杠
[System.IO.Compression.ZipFile]::CreateFromDirectory($Src, $zip, [System.IO.Compression.CompressionLevel]::Optimal, $true)

$zipItem = Get-Item -LiteralPath $zip
Write-Output ("zip: {0:N1} MB" -f ($zipItem.Length / 1MB))

# 逐个文件算 SHA256，供收包方核对
$lines = @()
Get-ChildItem -LiteralPath $Src -Recurse -File | Sort-Object FullName | ForEach-Object {
    $rel = $_.FullName.Substring($Src.Length).TrimStart("\")
    $h = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLower()
    $lines += ("{0}  {1}" -f $h, $rel)
}
$shaFile = Join-Path $Out "SHA256.txt"
$lines | Set-Content -LiteralPath $shaFile -Encoding utf8
Write-Output ("SHA256: {0} 个文件 -> {1}" -f $lines.Count, $shaFile)

# 解压冒烟：抽 3 个关键文件确认能读
$check = @("00_README.txt", "04_导图/一格科学_需求与技术分析.xmind", "02_文档/一格科学-项目报告.pdf")
Add-Type -AssemblyName System.IO.Compression.FileSystem
$a = [System.IO.Compression.ZipFile]::OpenRead($zip)
try {
    foreach ($c in $check) {
        $hit = $a.Entries | Where-Object { $_.FullName -like "*$c" }
        if ($hit) { Write-Output ("OK  {0}" -f $c) } else { Write-Output ("MISS {0}" -f $c) }
    }
    Write-Output ("zip 内共 {0} 个条目" -f $a.Entries.Count)
}
finally { $a.Dispose() }
