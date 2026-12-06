# Study reference distributions

The boxplots summarize the 96 observations in [the study CSV](../../Dataset/summary.csv). All three metrics use the same rows. Each of the 24 participants tested four viewing conditions. IDs 1–12 belong to normal light and IDs 13–24 belong to low light, giving 12 observations in each box. Comparisons across viewing conditions within a light group are paired. The two light groups contain different participants.

The CSV names the devices explicitly. `eyes` means direct viewing, and the other labels are Quest 3, Quest Pro and Vision Pro. The mapping of `light=1` to normal and `light=0` to low reproduces all twelve Mann–Whitney U statistics in Table S3 of the [supplement](../../Dataset/supplementary_material.pdf) when the normal group is supplied first. The `normalVA`, `normalCS` and `normalES` flags are unused. The CSV does not report room illuminance or measured screen luminance.

| Chart key | CSV column | Interpretation |
| --- | --- | --- |
| `logMAR` | `logMAR` | Base-10 logarithm of minimum angle of resolution in arcminutes. Lower values indicate finer detail. |
| `logCS` | `logCS` | Base-10 logarithm of reciprocal contrast threshold. Higher values indicate sensitivity to fainter contrast. |
| `TES` | `errorScore` | Total error score for the cap arrangement. Lower values indicate fewer ordering errors. |

Each box spans the 25th to 75th percentiles. Percentiles use linear interpolation at zero-based position `(n − 1) p` in the sorted sample. The median is the 50th percentile. Whiskers extend to the most extreme observed scores within 1.5 interquartile ranges of the box. Scores beyond the whiskers are retained as outliers. Quartiles are descriptive and do not give a clinical reference interval.

The contrast column is already in logCS and must be plotted as supplied. The Unity controller records a virtual contrast command and the project instructions call for a separate grayscale-to-Weber calibration. Neither the CSV nor the supplement supplies a display transfer curve. A browser estimate from digital gray levels therefore has uncertain agreement with the study logCS. For a within-participant comparison, keep the display, distance, brightness, ambient light and viewing conditions consistent across runs. A headset's exposure and tone mapping can still change the measured response.

Load `data/reference.js` as a classic script. `VSTReference.groups[light][metric]` provides one object per device with `n`, `q1`, `median`, `q3`, whisker endpoints `low` and `high`, and `outliers`. Its `values` array contains all observations for sample-rank comparisons, sorted from lowest to highest, including ties and outliers. The array omits participant identifiers and its order has no meaning across metrics or conditions. Light keys are `normal` and `low`. Metric keys are listed above.

From the repository root, use `python web/tools/build_reference.py` to regenerate or `python web/tools/build_reference.py --check` to verify. The generator uses only the Python standard library.
