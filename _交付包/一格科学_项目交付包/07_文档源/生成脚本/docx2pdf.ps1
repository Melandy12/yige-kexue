param(
    [Parameter(Mandatory = $true)][string[]]$Files
)

$ErrorActionPreference = "Stop"
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0

try {
    foreach ($f in $Files) {
        $full = (Resolve-Path -LiteralPath $f).Path
        $pdf = [System.IO.Path]::ChangeExtension($full, ".pdf")
        $doc = $word.Documents.Open($full, $false, $true)
        # 17 = wdExportFormatPDF; CreateBookmarks=1 用标题样式生成书签
        try {
            $doc.ExportAsFixedFormat($pdf, 17, $false, 0, 0, 0, 0, 0, $true, $true, 1, $true, $true, $false)
        }
        catch {
            Write-Output ("ExportAsFixedFormat 失败，回退 SaveAs2: {0}" -f $_.Exception.Message)
            $doc.SaveAs2($pdf, 17)
        }
        $doc.Close(0)
        $size = (Get-Item -LiteralPath $pdf).Length
        Write-Output ("{0}  {1:N0} bytes" -f $pdf, $size)
    }
}
finally {
    $word.Quit()
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
}
