The A–Z contrast stimuli in `sloan-mask.css` are raster samples of the Sloan SDF atlas already included in this project's Unity scene. The browser adaptation crops, thresholds and packs the letters into an alpha mask. Rebuild it with `python web/tools/build_stimuli.py`.

The [Sloan font](https://github.com/denispelli/Eye-Chart-Fonts) was created by Denis G. Pelli using Louise Sloan’s specifications. The font and this derived strip are provided under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The project's MIT licence does not cover the font or its derivatives. Contact the author for commercial use.

The color test uses the project's Unity palette from `Assets/StreamingAssets/colors.json`. The bundled html2canvas distribution retains its [MIT notice](../vendor/html2canvas.LICENSE).

[JSZip](https://github.com/Stuk/jszip) 3.10.1 packages selected PNG reports in the browser. Its [license notice](../vendor/jszip.LICENSE) is included in the distribution.
