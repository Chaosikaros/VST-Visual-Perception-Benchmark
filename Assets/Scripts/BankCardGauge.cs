using UnityEngine;
using UnityEngine.UI;

// Render in screen pixels so both the card span and the stimulus share one scale.
public sealed class BankCardGauge : MonoBehaviour
{
    public const float ShortEdgeMm = 53.98f;
    private VisionTestE test;
    private Canvas canvas;
    public const float LongEdgeMm = 85.60f;
    private RectTransform frame;
    private Renderer stimulus;

    public static void Attach(VisionTestE acuity)
    {
        var root = new GameObject("Bank card scale", typeof(RectTransform), typeof(Canvas));
        root.transform.SetParent(acuity.transform, false);
        var gauge = root.AddComponent<BankCardGauge>();
        gauge.test = acuity;
        gauge.stimulus = acuity.target.GetComponent<Renderer>();
        gauge.canvas = root.GetComponent<Canvas>();
        gauge.canvas.renderMode = RenderMode.ScreenSpaceOverlay;
        gauge.canvas.sortingOrder = 29990;
        var face = new GameObject("Card outline", typeof(RectTransform), typeof(RawImage)).GetComponent<RawImage>();
        face.texture = Resources.Load<Texture2D>("BankCardOutline");
        face.raycastTarget = false;
        gauge.frame = face.rectTransform;
        gauge.frame.SetParent(root.transform, false);
        gauge.frame.anchorMin = gauge.frame.anchorMax = Vector2.zero;
        gauge.frame.pivot = new Vector2(.5f, .5f);
        gauge.LateUpdate();
    }

    private void LateUpdate()
    {
        if (!test || !canvas) return;
        canvas.enabled = test.saveButton.activeInHierarchy;
        if (!canvas.enabled) return;
        float e = test.getFinalRect();
        float h = e * ShortEdgeMm / (1000f * test.calibratESize);
        Vector3 centre = Camera.main.WorldToScreenPoint(stimulus.bounds.center);
        float w = h * LongEdgeMm / ShortEdgeMm;
        bool portrait = Screen.height > Screen.width;
        float width = portrait ? h : w, height = portrait ? w : h;
        bool fits = width > 0 && height > 0 && width <= Screen.width - 8 && height <= Screen.height - 8;
        frame.gameObject.SetActive(fits);
        if (test.sizeText)
        {
            test.sizeText.enableAutoSizing = true;
            test.sizeText.fontSizeMin = 10;
            test.sizeText.text = fits ? (portrait ? "Card upright / E 24 mm" : "Card sideways / E 24 mm") : "Use ruler / E 24 mm";
        }
        if (!fits) return;
        frame.sizeDelta = new Vector2(w, h);
        frame.localRotation = Quaternion.Euler(0, 0, portrait ? -90f : 0f);
        frame.anchoredPosition = new Vector2(
            Mathf.Clamp(centre.x, width / 2 + 4, Screen.width - width / 2 - 4),
            Mathf.Clamp(centre.y, height / 2 + 4, Screen.height - height / 2 - 4));
    }
}
