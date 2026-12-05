# Run after extracting the official NE2_LR_LC_SR.zip into the ignored trial
# directory. The crop matches the main campaign SVG's equirectangular frame.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$trial = Join-Path $root 'outputs/natural-earth-2-trial'
$source = Join-Path $trial 'NE2_LR_LC_SR.tif'
$output = Join-Path $trial 'mediterranean-ne2.png'
if (-not (Test-Path -LiteralPath $source)) { throw "Missing official source TIFF: $source" }
$image = [System.Drawing.Image]::FromFile($source)
$bitmap = [System.Drawing.Bitmap]::new(4800, 2600, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
try {
  if ($image.Width -ne 16200 -or $image.Height -ne 8100) { throw 'Unexpected Natural Earth II raster dimensions' }
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.DrawImage($image, [System.Drawing.Rectangle]::new(0, 0, 4800, 2600), [System.Drawing.Rectangle]::new(7560, 1575, 2790, 1395), [System.Drawing.GraphicsUnit]::Pixel)
  $bitmap.Save($output, [System.Drawing.Imaging.ImageFormat]::Png)
} finally {
  $graphics.Dispose()
  $bitmap.Dispose()
  $image.Dispose()
}
Write-Output $output
