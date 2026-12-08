# VST Lab in the browser

[Open VST Lab on GitHub Pages](https://chaosikaros.github.io/VST-Visual-Perception-Benchmark/web/) on a computer or phone. For offline use, download the repository and open `web/index.html` in a desktop browser. No build, package installation, CDN or backend is required. English is the initial language. Switch to 中文 at any point, including during a test. Results and language preference are stored in this browser profile. Download important runs before clearing browser data. The hosted site and local copies have separate histories.

## GitHub Pages

1. In the repository's **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source. See [GitHub's publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow).
2. Push the [deployment workflow](../.github/workflows/pages.yml) and the `web/` directory to `main`. The workflow checks the scoring tests and the study reference data before publishing. To publish again manually, open **Actions → Deploy VST Lab to Pages → Run workflow** and select `main`.
3. Open `https://<owner>.github.io/<repository>/web/` to launch the app. The project root also redirects there.

The deployment contains the browser app, its bundled reference data and license notices. The Unity project, local test recordings and browser verification tools stay outside the site. Participant responses stay on the device that ran the test.

After editing a bundled script or stylesheet, run `python web/tools/version_assets.py` and commit the updated `web/index.html`. Each changed file gets a new URL so browsers can load the matching version when they next open the updated page. The Pages workflow checks these URLs before publishing.

## Open it on a phone

Place the phone and computer on the same trusted Wi-Fi. From the repository root, run

```shell
python web/serve.py --lan
```

Open the printed **Phone** address for the computer's Wi-Fi interface. If several addresses appear, use its local Wi-Fi IPv4 address. The default port is 8000; `--port 8080` selects another. Windows may ask to allow incoming connections on the private network. Only the contents of `web/` are served. There is no upload endpoint. Stop the server with Ctrl+C. Omit `--lan` to serve only on the local computer.

也可以在电脑上双击 `index.html` 离线运行。手机与电脑连接同一可信 Wi-Fi 后，在项目根目录运行上面的命令，手机浏览器打开输出的 **Phone** 地址。在页面右上角切换中文。视力测试可用标准银行卡或直尺校准 E 的尺寸，对比敏感度测试可选用亮度计校准实体屏幕灰阶，用卷尺设置观看距离。没有卷尺时可用银行卡和一根无弹性的绳子估测距离。

## Protocol

### Before testing

- **Check the acuity range with your own eyes first.** View the calibrated E directly, wearing your usual glasses or contacts if needed. The browser can request strokes narrower than one device pixel. On a low-density screen the gaps may blur together. Enlarge the calibration preview and use the corresponding longer viewing distance if the four directions render poorly at 1 m.
- **Match conditions for logCS and 100-hue.** Ambient light and the light emitted by the screen jointly affect contrast and color judgments. For each test, keep the observer, physical screen, viewing distance, room lighting, screen brightness and color mode the same while switching headsets. Turn off automatic brightness and adaptive color settings. If you repeat the comparison later, record these settings so you can reproduce them.

Record the observer, display, viewing device and lighting. When wearing a headset, view the same physical screen through passthrough. Use both eyes, keep vision correction consistent and stabilize head position. A helper or an external keyboard allows the observer to stay at the measured distance while responding. Take breaks and vary the order of the devices to reduce practice and fatigue effects.

| Test | Setup and interaction | Reported score |
| --- | --- | --- |
| Visual acuity | Adjust the entire 5 × 5 E to 24 mm using a standard bank card or a physical ruler. Each gap is 4.8 mm at calibration. Inspect the four logMAR 0 Es up close. If all four render clearly, measure 100 cm from eyes to screen. Otherwise enlarge them until their gaps are distinct and measure the indicated distance. Choose one of the four directions on every trial using the arrow keys or the direction pad. | logMAR from the calibrated angular size of one stroke. Smaller is better. |
| Contrast sensitivity | View fixed-size Sloan letter pairs at 100 cm. Enter both letters on every trial, guessing when unsure. Disable auto-brightness. Optionally use a screen luminance meter to measure white and gray patches. | With a meter, logCS uses measured screen luminance. Without a meter, the score and rank are labeled as ideal sRGB estimates. Larger logCS is better. |
| Color discrimination | Use a color-calibrated monitor at 50 cm for the closest study comparison. Four trays contain 22 positions each, including fixed endpoints. All four trays are on screen together. Select a square cap and its new position in the same tray, or drag it with a mouse. On a narrow display each tray wraps after 11 squares. Submit once to score all four trays. | TES, calculated with the Unity neighbor-error formula over the 20 movable caps per tray. Zero is a perfectly ordered sequence. |

**Visual acuity calibration with a bank card.** Hold a standard [ID-1 card](https://www.iso.org/standard/70483.html) against the display in the orientation shown. Adjust the full 85.60 × 53.98 mm outline until its four outer edges and rounded corners match the card. Rotate the frame if needed. If your card cannot fit completely, use a ruler. The app uses `24 × matched pixels / 53.98` as the E height in CSS pixels. The ruler option lets you measure the full E directly. Repeat calibration after changing the display or zoom.

**Viewing distance.** For acuity, doubling the reference E size doubles the recommended distance. Set the eye-to-screen distance with a tape measure and enter the measured value for scoring. The optional card-and-cord method gives an estimate. For a 1 m target, mark eleven 85.60 mm long edges and one 53.98 mm short edge, then use the marked length for acuity or contrast (99.6 cm) or fold it in half for hue (49.8 cm). For a longer acuity distance, the page gives a new count of card edges. The setup and downloads record the method and the distance used in scoring.

**Optional contrast calibration.** Select each swatch from 0.0 (white) to 1.0 (black) in steps of 0.1 and record all eleven luminance readings on the physical source screen in cd/m². The highlighted swatch, preview and full-screen field all use the same nearest 8-bit RGB code. Each exported calibration point includes the paper grayscale (`paperGray`), displayed RGB channel value (`gray`) and meter reading (`cdM2`). Older runs remain available in history. The web test uses measured values at recorded gray codes and linear interpolation between adjacent readings elsewhere. The [study](https://arxiv.org/pdf/2601.02805v2#page=6) used the same sampling positions and a quadratic fit specific to the Pixel 3 XL. Reuse readings only when the physical screen, brightness setting, display mode and lighting remain unchanged. The web letters stay 68 CSS pixels high during the test. Their physical height varies with the screen and zoom.

On a small screen, choose **Show patch full screen** before aiming the meter. The selected gray fills the screen, or the browser page when native fullscreen is unavailable. Tap anywhere or press Esc to return and enter the reading. Keep the patch size consistent across gray levels and comparison runs.

Acuity and contrast use continuous bisection in protocol `vst-web-5`. Earlier acuity (`vst-web-2`) and contrast (`vst-web-4`) scores used discrete display levels. History and exports retain each run’s original protocol. Within-setup comparisons group by test and protocol. Hue uses `vst-web-3`.

For acuity, the 24 mm calibration E defines scale 1. Eight consecutive correct orientations pass a size and one incorrect orientation fails it. The browser draws antialiased fractional-size Es and stops when the interval is narrower than 0.001 in E scale. For contrast, black on white starts at virtual contrast 1. Each correctly identified letter pair passes its level. The app requests fractional sRGB gray values and stops when the interval is narrower than 0.0001 of the white-to-black range. It converts the threshold to logCS with −log10((Lwhite − Lletter) / Lwhite), using the meter curve or the ideal sRGB response. A display may render adjacent requests identically.

For either test, the score uses the midpoint between the final failed and passed levels. Passing every tested level or failing the easiest gives a one-sided bound at an actual trial and suppresses ranking. Raw exports include the virtual requests, final bounds and tolerance. A change in display scale or viewport width requires fresh calibration. Remeasure when moving the window to another physical display.

The study used a Pixel 3 XL at 100% brightness for acuity and contrast, and a calibrated monitor for hue ordering. Nominal screen brightness percentages do not match luminance across devices. In the [study protocol](https://arxiv.org/html/2601.02805v2), ambient illuminance averaged approximately 572 lux and 117 lux at eye level. For comparisons between participants or sites, control the physical display, stimulus size, measured luminance, room illumination, viewing distance and device settings. For a personal headset comparison, keep these conditions fixed and switch only the viewing device. The resulting difference still depends on the tested lighting and display. The browser does not measure brightness, distance or illuminance automatically.

## Results and downloads

The results page overlays the current score on four boxplots for the selected lighting group. All distributions come from [Dataset/summary.csv](../Dataset/summary.csv). See the [data notes](data/README.md) for source mapping and boxplot conventions. The two lighting groups are independent. The “My results” page keeps completed runs and the report lists previous runs with matching recorded settings when available.

In **My results**, tick individual records or **Select all**, choose a format and click **Export selected**. CSV combines trial and tray-order rows with a run ID. JSON keeps a full record for each run. The ZIP contains one PNG report per run in the current language. Each batch report uses that run’s default study comparison. Open a single report to export a different comparison. **Delete selected** asks you to confirm the count before permanently removing those records from this browser.

The leaderboard inserts the current score among the 12 observations of one selected device and light condition. Rank equals one plus the count of strictly better observations. It uses unrounded scores and assigns the same place to ties. A completed, in-range result therefore has a rank out of 13. Changing the reference selectors changes the comparison and leaves the recorded run intact. For unmeasured lighting the chart initially shows the normal-light group. For a custom headset the default device reference is naked eye. The report flags mismatched conditions. This small study reference does not represent a global user ranking or a clinical norm. The app marks contrast ranks from uncalibrated screens as approximate. Even with a meter, interpreting the rank requires comparable physical testing conditions.

- **PNG** captures the result, interpretation, selected comparison, rank and chart in the active language.
- **JSON** preserves setup, calibration, viewport, timestamps, raw responses and timings, the final score, any range limit and the selected reference group. Meter-calibrated contrast runs include the raw gray/luminance pairs, white and target luminance and how the threshold luminance was obtained. Hue runs include initial and final orders and each move.
- **CSV** includes setup and result fields alongside one record per response or move. Hue runs also contain four tray-order records. Exported text is quoted and spreadsheet formula prefixes are escaped.

## Verification and maintenance

From the repository root, run

```shell
node --test web/tests/core.test.cjs
python web/tools/build_reference.py --check
```

For the optional browser regression check, run `node web/tools/check_ui.cjs` with Playwright available to Node and Chrome installed. It opens the local file, checks both card orientations, exercises all four hue trays on desktop and mobile viewports, and verifies all three downloads. Run `node web/tools/check_contrast_ui.cjs` to exercise both photometry modes, rendered letter gray levels and exports. Set `VST_URL` to test a running server instead.

Use `node web/tools/check_history_ui.cjs` to check batch selection, downloads and deletion. Use `node web/tools/check_letters_ui.cjs` to check the letter edges and displayed gray values at six device pixel ratios, including fractional scaling.

To record the entire benchmark in English on desktop and in Chinese on an emulated touch device, run the preview server, set `VST_URL` to its address, then run the following commands. The recorder uses a temporary browser profile for each device. It submits simulated responses and luminance readings, saves all downloads and checks the reports. The export check requires Pillow. Packaging requires FFmpeg and ffprobe.

```shell
node web/tools/check_startup.cjs
node web/tools/record_walkthrough.cjs output/playwright/full-walkthrough
python web/tools/verify_walkthrough.py output/playwright/full-walkthrough
python web/tools/package_walkthrough.py output/playwright/full-walkthrough
```

Open `output/playwright/full-walkthrough/index.html` for both recordings with chapter controls and the downloadable audit data.

Rebuild the reference distributions with `python web/tools/build_reference.py`. Rebuild the offline stimulus strip and palette from the Unity project with `python web/tools/build_stimuli.py` (requires Pillow). See [asset notices and font licence](assets/NOTICE.md).

