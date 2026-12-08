# VST Visual Perception Benchmark

[![IEEE ISMAR 2026](https://img.shields.io/badge/IEEE-ISMAR%202026-00629B.svg)](https://ieeexplore.ieee.org/abstract/document/11764916) [Jump to Citation](#citation)

**Videos** · [Bilibili (中文版)](https://www.bilibili.com/video/BV1pz1tzJE2J) · [YouTube (English)](https://www.youtube.com/watch?v=ystNfjcoxQo)

A low-cost, accessible framework for measuring and comparing the visual perception performance of Video See-Through (VST) head-mounted displays (HMDs) against natural human vision.

## Browser version

**Open VST Lab** · [https://chaosikaros.github.io/VST-Visual-Perception-Benchmark/web/](https://chaosikaros.github.io/VST-Visual-Perception-Benchmark/web/) · [Browser guide](web/README.md) · [GitHub Pages setup](web/README.md#github-pages)

Run all three tests on a computer or phone without installing Unity. Look at the physical screen directly or through a headset in passthrough mode. The interface starts in English. 点击右上角的 **中文** 即可切换语言。

| Test | What to do | How to read the score |
| --- | --- | --- |
| Visual acuity | Match the full bank-card outline to a standard card, or use a ruler to set the calibration E to 24 mm. Inspect the four logMAR 0 Es up close. If their gaps merge, enlarge them and use the indicated viewing distance. At that distance, identify the opening direction on each trial. | Lower **logMAR** means finer detail was resolved. |
| Contrast sensitivity | Read pairs of gray letters at 1 m. With a luminance meter, measure the 11 gray patches from 0.0 (white) to 1.0 (black). Each patch can fill the screen. | Higher **logCS** means a smaller contrast difference was detected. Without meter readings, the score is an ideal sRGB estimate. |
| 100 Hue | At 50 cm, arrange the square color caps in all four trays, then submit once. Use a calibrated monitor for the closest comparison with the study. | Lower **Total Error Score (TES)** means fewer ordering errors. A perfect order scores zero. |

**Before comparing headsets**

- **Visual acuity (logMAR).** Test your eyes first by looking directly at the screen with your usual vision correction. The web test uses fractional E sizes. A low pixel density or a short viewing distance can blur the smallest gaps. If the four calibration Es render poorly, enlarge them and use the indicated longer distance.
- **Contrast sensitivity (logCS) and 100-hue.** Both scores depend on ambient light and the light emitted by the screen. When comparing headsets, have the same person view the same physical screen. Keep room lighting, screen brightness, color settings and viewing distance as consistent as possible across runs of each test. Change only the headset.

The result page explains your score and marks it on the [study dataset](Dataset/summary.csv) boxplots for naked-eye vision, Quest 3, Quest Pro and Vision Pro. For a score within the test range, select a device and lighting condition to see where you rank alongside its 12 study participants. Runs stay in your browser. Download a **PNG** of the report or the raw trials as **CSV** or **JSON**.

In **My results**, select individual runs or the whole list. Export them as one CSV, one JSON file or a ZIP containing a PNG report for each run. You can also delete the selected records from this browser.

When comparing your own headsets against naked-eye vision, change only the viewing device. Keep the screen, brightness, room lighting and viewing distance fixed. Comparisons across people or with the paper also depend on how closely those conditions match.

**Run locally.** After cloning or downloading the repository, open `web/index.html` for offline use. To test a phone over the same Wi-Fi, run `python web/serve.py --lan` on your computer and open the printed **Phone** address.

## Overview

Video see-through (VST) technology aims to seamlessly blend virtual and physical worlds by reconstructing reality through cameras. However, it remains unclear how close these systems are to replicating natural human vision across varying environmental conditions. This benchmark provides a standardized method to quantify the perceptual gap between VST headsets and the human eye.

### What Is It For?

This benchmark is designed to:

- **Evaluate VST HMDs**: Assess the visual perception capabilities of VST headsets (e.g., Apple Vision Pro, Meta Quest 3, Quest Pro) across different lighting conditions
- **Compare with Human Vision**: Quantitatively measure how VST systems perform relative to natural naked eye vision
- **Identify Limitations**: Reveal specific areas where current VST technology falls short, particularly in low-light environments
- **Guide Development**: Provide actionable metrics that can inform the design and optimization of future VST HMDs
- **Support Research**: Offer a standardized, replicable methodology for visual perception assessment in mixed reality systems

### Principles

The benchmark adapts psychophysical methods from vision science to evaluate three fundamental aspects of visual perception:

#### 1. **Visual Acuity** 
Visual acuity measures the clarity or sharpness of vision—the ability to discern fine details. It is quantified using:
- **Visual Angle**: The angle an object subtends at the eye: `Visual Angle = 2 × arctan(Object Size / (2 × Object Distance))`
- **MAR (Minimum Angle of Resolution)**: The smallest gap size that can be resolved, measured in arc minutes
- **Decimal Visual Acuity**: The reciprocal of MAR (normal vision = 1.0)
- **logMAR**: Logarithm of MAR (normal vision = 0)
- **Snellen Fraction**: Traditional notation like 20/20 vision

The test uses a **Tumbling E Chart** with a bisection method to precisely determine the smallest recognizable optotype size.

#### 2. **Contrast Sensitivity**
Contrast sensitivity measures the ability to discern differences between light and dark, particularly important in low-light conditions and for detecting fine details. It is quantified using:
- **Weber Contrast**: `(Luminance_target - Luminance_background) / Luminance_background`
- **Contrast Sensitivity**: The inverse of the contrast threshold
- **logCS**: Logarithm of contrast sensitivity (normal = 2.0 for Pelli-Robson)

The test uses a **Pelli-Robson Chart** that presents letters at fixed size but decreasing contrast levels.

#### 3. **Color Vision**
Color vision assesses the ability to distinguish different hues and perceive accurate color representation. The test uses:
- **Farnsworth-Munsell 100 Hue Test**: Participants arrange 85 colored caps in correct hue order across 4 groups
- **Total Error Score (TES)**: Calculated by summing placement errors: `TES = Σ|O(i-1) - O(i)| + |O(i+1) - O(i)| - 2`

A lower error score indicates better color discrimination ability.

## Unity installation

### Requirements
- **Unity 6000.0.39f1 or later**
- **Platform Support**:
  - PC - All tests supported
  - Android - Visual acuity and contrast sensitivity tests only

### Setup
1. Clone this repository
2. Open the project in Unity
3. Load the desired test scene from `Assets/Scenes/`:
   - `Visual acuity test.unity`
   - `Contrast sensitivity test.unity`
   - `Color vision test.unity`

## Using the Unity version

### General Workflow

All tests follow a similar workflow:

1. **Configure Participant Information**
   - Select Participant ID (1-64)
   - Choose Device type:
     - `eyes` - Testing naked eye vision
     - `A`, `B`, `C` - Testing different VST HMDs
   - Select Trial type:
     - `Both` - Standard test
     - Custom trial conditions

2. **Start the Test**
   - Click the "Start" button to begin
   - Follow the on-screen instructions for each specific test

3. **Complete the Test**
   - Results are automatically saved to CSV files in the `Recordings` folder

### Test 1: Visual Acuity Test

**Platform**: PC and Android

**Purpose**: Measures the smallest visual detail that can be resolved at a given distance.

**How to Use**:
1. Launch the `Visual acuity test` scene
2. **Calibration** (first-time setup):
   - Follow the opening guide and choose "Adjust the E" to open calibration
   - Adjust the vertical and horizontal sliders to center the E optotype
   - Adjust the **Size slider** until all four edges and corners of a standard bank card match the full green outline (85.60 × 53.98 mm). Hold the card in the orientation shown. If the card cannot fit on screen, measure the full **24 mm** E with a ruler
   - Click "Save" to store the measured size, then confirm the viewing distance and environmental conditions. Use "Calibration" to recheck the size after changing displays.
3. **Testing**:
   - Maintain a viewing distance of **1 meter** from the screen
   - Configure participant ID, device, and trial
   - Click "Start Test"
   - A single letter "E" will appear in one of four orientations (↑↓←→)
   - Press the arrow key corresponding to the E's orientation
   - The E size will adjust using a bisection algorithm based on your responses
   - Continue until the test converges on your visual acuity threshold

**Output**: See [Output Format](#output-format) section below.

### Test 2: Contrast Sensitivity Test

**Platform**: PC and Android

**Purpose**: Measures the ability to detect low-contrast patterns, crucial for vision in varying lighting conditions.

**How to Use**:
1. Launch the `Contrast sensitivity test` scene
2. **Screen luminance setup**
   - Disable automatic brightness. The study used the Pixel 3 XL at 100% brightness.
   - For calibrated logCS, use a screen luminance meter to measure the white background and letter gray levels in cd/m² on the physical stimulus screen. Keep the display settings and room lighting fixed. See the [study calibration method and Figure 4](https://arxiv.org/html/2601.02805v2#S2.SS4.SSS1).
3. **Testing**:
   - Maintain a viewing distance of **1 meter** from the screen
   - Configure participant ID, device, and trial
   - Click "Start Test"
4. Two letters will appear with reduced contrast against the background
5. Type the two letters you see using your keyboard
6. The contrast level will adjust based on your responses using a bisection method
7. Continue until the test determines your contrast sensitivity threshold
8. Unity saves virtual contrast values. For a physical logCS score, convert the threshold gray level using the measured luminance curve and calculate `−log10((Lwhite − Lletter) / Lwhite)`. The [browser version](web/README.md) can apply your readings during scoring.

**Output**: See [Output Format](#output-format) section below.

### Test 3: Color Vision Test

**Platform**: PC ONLY (designed for calibrated monitors)

**Purpose**: Evaluates color discrimination ability and the accuracy of color representation through VST systems.

**How to Use**:
1. Launch the `Color vision test` scene on a PC
2. Ensure your monitor is properly calibrated for accurate color reproduction. Maintain a viewing distance of **50 cm** from the monitor
3. Configure participant ID, device, and trial
4. Click "Start Test"
5. You will see 4 rows of colored caps with fixed caps at each end
6. **Drag and drop** the colored caps to arrange them in order of hue
7. Each row should transition smoothly from the starting color to the ending color
8. Click "Submit" after arranging all rows
9. The test calculates your Total Error Score based on placement accuracy

**Output**: See [Output Format](#output-format) section below.

## Output Format

Unity saves test results as CSV files in the following locations:
- **PC**: `Assets/Recordings/`
- **Android**: `Application.persistentDataPath/Recordings/`

### Visual Acuity Output

**Filename**: `VA_ID_{ParticipantID}_Device_{DeviceName}_Trail_{TrailType}{Timestamp}.csv`

**Columns**:
- `Timestamp`: Test execution timestamp (yyyy_MM_dd_hh_mm_ss_ffffff)
- `ID`: Participant ID (1-64)
- `Device`: Device type (eyes, A, B, C)
- `trail`: Trial condition
- `time interval`: Time between responses (seconds)
- `scale`: Current E optotype scale
- `currentMinScale`: Minimum scale in current bisection range
- `currentMaxScale`: Maximum scale in current bisection range
- `Width`: Screen width (pixels)
- `Height`: Screen height (pixels)
- `Correct Button`: Correct orientation (up/down/left/right)
- `Pressed Button`: User's response
- `Is Correct`: Whether response was correct (True/False)
- `VA`: Calculated visual acuity (decimal format)

### Contrast Sensitivity Output

**Filename**: `VCS_ID_{ParticipantID}_Device_{DeviceName}_Trail_{TrailType}{Timestamp}.csv`

**Columns**:
- `Timestamp`: Test execution timestamp
- `ID`: Participant ID
- `Device`: Device type
- `trail`: Trial condition
- `time interval`: Time between responses (seconds)
- `Virtual contrast`: Current contrast level (0-1)
- `currentMinContrast`: Minimum contrast in bisection range
- `currentMaxContrast`: Maximum contrast in bisection range
- `Correct letter`: Correct letter pair
- `Pressed letter`: User's input
- `Is Correct`: Whether response was correct (True/False)
- `Virtual contrast sensitivity`: Calculated contrast sensitivity (1/contrast)

### Color Vision Output

**Filename**: `VC_ID_{ParticipantID}_Device_{DeviceName}_Trail_{TrailType}{Timestamp}.csv`

**Columns**:
- `id`: Participant ID
- `currentDevice`: Device type
- `currentTrail`: Trial condition
- `row1`: Semicolon-separated cap indices for row 1
- `row2`: Semicolon-separated cap indices for row 2
- `row3`: Semicolon-separated cap indices for row 3
- `row4`: Semicolon-separated cap indices for row 4
- `errorScore`: Total Error Score (TES) - lower is better
- `test_time`: Total test duration (seconds)

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests to improve the benchmark.

## Acknowledgments

- **[Eye-Chart-Fonts](https://github.com/denispelli/Eye-Chart-Fonts)**: Special thanks to Denis Pelli for providing the Sloan and Pelli fonts used in this project. Note that these fonts are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).


## Citation

Jialin Wang, Songming Ping, Kemu Xu, Yue Li, and Hai-Ning Liang. [The Perceptual Cost of Passthrough: How Video See-Through HMDs Degrade Human Visual Perception of Acuity, Contrast, and Color](https://ieeexplore.ieee.org/abstract/document/11764916). *2026 IEEE International Symposium on Mixed and Augmented Reality (ISMAR)*, pp. 777–787. [DOI 10.1109/ISMAR70079.2026.00088](https://doi.org/10.1109/ISMAR70079.2026.00088).

```bibtex
@INPROCEEDINGS{11764916,
  author    = {Wang, Jialin and Ping, Songming and Xu, Kemu and Li, Yue and Liang, Hai-Ning},
  booktitle = {2026 IEEE International Symposium on Mixed and Augmented Reality (ISMAR)},
  title     = {The Perceptual Cost of Passthrough: How Video See-Through HMDs Degrade Human Visual Perception of Acuity, Contrast, and Color},
  year      = {2026},
  pages     = {777-787},
  keywords  = {Color;Lighting;Sensitivity;Testing;Visual systems;Visualization;Printing;Displays;Cameras;Eyes;Video See-through;Visual Acuity;Contrast Sensitivity;Color Vision;Head-mounted Display},
  doi       = {10.1109/ISMAR70079.2026.00088}
}
```

## Dataset

The data used for the paper can be found in the [Dataset](Dataset/) folder.

## Contact

For questions or support, please open an issue on this repository.

Contact: chaosikaros@outlook.com
