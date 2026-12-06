using System;
using TMPro;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

// The overlay owns its canvas so the existing scene layouts and recorded stimuli stay unchanged.
public static class BenchmarkSetupGuide
{
    public static void Acuity(VisionTestE test)
    {
        BankCardGauge.Attach(test);
        Show("VISUAL ACUITY   /   1 OF 2", "Set the E to 24 mm",
            (Screen.height > Screen.width ? "Hold your bank card upright (long edge vertical)." : "Hold your bank card sideways (long edge horizontal).") +
            " Adjust Size until all four sides and corners match the green card outline.\n\nWith a ruler, adjust the whole E to 24 mm. Center the E and press Save.",
            "Adjust the E", () =>
            {
                Button start = test.startButton.GetComponent<Button>();
                Button save = test.saveButton.GetComponent<Button>();
                start.interactable = false;
                if (!test.saveButton.activeSelf) test.calibrationControl();
                UnityEngine.Events.UnityAction onSave = null;
                onSave = () =>
                {
                    save.onClick.RemoveListener(onSave);
                    if (test.saveButton.activeSelf) test.calibrationControl();
                    Conditions("VISUAL ACUITY   /   2 OF 2", "1 metre",
                        "No tape? Mark 11 long card edges and one short edge on a cord (99.6 cm), then add about 4 mm. Use both eyes and choose an E direction on every trial.",
                        () => start.interactable = true);
                };
                save.onClick.AddListener(onSave);
            });
    }

    public static void Contrast()
    {
        Conditions("CONTRAST SENSITIVITY", "1 metre",
            "Disable auto-brightness. The study used 100%. For calibrated logCS, use a luminance meter to measure screen white and letter grays in cd/m².", null);
    }

    public static void ColorVision()
    {
        Conditions("COLOR DISCRIMINATION", "50 centimetres",
            "Use a calibrated monitor. Disable night mode, adaptive color and other color filters. Arrange all four trays between their fixed ends, then submit.", null);
    }

    private static void Conditions(string label, string distance, string instruction, Action done)
    {
        Show(label, "Set the viewing distance to " + distance,
            "Measure from your eyes to the screen. Fix the screen at eye level. " + instruction +
            "\n\nMatch room light, screen brightness and distance when comparing people. To compare your own headsets with naked eye, keep the same screen and setup and change only the viewing device.",
            "Setup checked", done);
    }

    private static RectTransform Child(Transform parent, string name, float x, float y, float w, float h)
    {
        var rt = new GameObject(name, typeof(RectTransform)).GetComponent<RectTransform>();
        rt.SetParent(parent, false);
        rt.anchorMin = rt.anchorMax = new Vector2(0.5f, 0.5f);
        rt.anchoredPosition = new Vector2(x, y);
        rt.sizeDelta = new Vector2(w, h);
        return rt;
    }

    private static TextMeshProUGUI Label(Transform p, string value, float x, float y, float w, float h, float size)
    {
        var text = Child(p, "Label", x, y, w, h).gameObject.AddComponent<TextMeshProUGUI>();
        text.text = value;
        text.fontSize = size;
        text.color = new Color(0.075f, 0.18f, 0.18f);
        text.raycastTarget = false;
        text.alignment = TextAlignmentOptions.MidlineLeft;
        return text;
    }

    private static void Show(string label, string title, string body, string action, Action done)
    {
        if (EventSystem.current != null) EventSystem.current.SetSelectedGameObject(null);
        var root = new GameObject("Benchmark setup", typeof(RectTransform), typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster));
        var canvas = root.GetComponent<Canvas>();
        canvas.renderMode = RenderMode.ScreenSpaceOverlay;
        canvas.sortingOrder = 30000;
        var scaler = root.GetComponent<CanvasScaler>();
        scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
        scaler.referenceResolution = new Vector2(740, 480);
        scaler.screenMatchMode = CanvasScaler.ScreenMatchMode.Expand;
        var backdrop = Child(root.transform, "Backdrop", 0, 0, 0, 0);
        backdrop.anchorMin = Vector2.zero;
        backdrop.anchorMax = Vector2.one;
        backdrop.offsetMin = backdrop.offsetMax = Vector2.zero;
        backdrop.gameObject.AddComponent<Image>().color = new Color(0.055f, 0.15f, 0.16f, 0.96f);
        var card = Child(backdrop, "Guide", 0, 0, 704, 440);
        card.gameObject.AddComponent<Image>().color = new Color(0.96f, 0.98f, 0.95f);
        Label(card, label, 0, 180, 644, 28, 17).fontStyle = FontStyles.Bold;
        Label(card, title, 0, 125, 644, 78, 32).fontStyle = FontStyles.Bold;
        Label(card, body, 0, -17, 644, 218, 20);
        var target = Child(card, "Continue", 0, -170, 644, 52);
        var bg = target.gameObject.AddComponent<Image>();
        bg.color = new Color(0.07f, 0.24f, 0.22f);
        var button = target.gameObject.AddComponent<Button>();
        button.targetGraphic = bg;
        button.navigation = new Navigation { mode = Navigation.Mode.None };
        var caption = Label(target, action, 0, 0, 624, 50, 22);
        caption.alignment = TextAlignmentOptions.Center;
        caption.color = Color.white;
        button.onClick.AddListener(() =>
        {
            root.SetActive(false);
            UnityEngine.Object.Destroy(root);
            done?.Invoke();
        });
        button.Select();
    }
}
