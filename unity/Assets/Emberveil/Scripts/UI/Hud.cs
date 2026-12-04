// HUD and menus in IMGUI (no packages needed): hearts, stamina wheel, gear, gems, clock, objective, minimap,
// prompts, enemy alerts and health bars, boss bar, toasts, banners, dialogue, item-get panel, title, pause menu
// (map with fast travel, quests, settings, controls, system), inventory, cooking, death and win screens.
// Dark panels with cream text, icons drawn procedurally (no emoji), like the browser build.
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace Emberveil
{
    /// <summary>Player settings (graphics preset, volumes, camera). Stored in PlayerPrefs, separate from the save.</summary>
    public static class Settings
    {
        const string KEY = "emberveil_cfg";
        public static string preset = "high"; public static float music = .55f, sfx = .8f, sens = 1, view = 600, grass = 9000; public static int shadows = 2; public static bool invertY, fps;
        public static void Load()
        {
            var d = Json.D(Json.Read(PlayerPrefs.GetString(KEY, "{}")));
            preset = Json.Get(d, "preset") as string ?? (Application.isMobilePlatform ? "low" : "high");
            music = Json.F(Json.Get(d, "music"), .55f); sfx = Json.F(Json.Get(d, "sfx"), .8f); sens = Json.F(Json.Get(d, "sens"), 1);
            invertY = Json.B(Json.Get(d, "invertY")); fps = Json.B(Json.Get(d, "fps"));
            Preset(preset, false);
            if (Json.Get(d, "view") != null) view = Json.F(Json.Get(d, "view")); if (Json.Get(d, "grass") != null) grass = Json.F(Json.Get(d, "grass")); if (Json.Get(d, "shadows") != null) shadows = Json.I(Json.Get(d, "shadows"));
            Apply();
        }
        public static void Save()
        {
            PlayerPrefs.SetString(KEY, Json.Write(new Dictionary<string, object> { { "preset", preset }, { "music", music }, { "sfx", sfx }, { "sens", sens }, { "invertY", invertY }, { "fps", fps }, { "view", view }, { "grass", grass }, { "shadows", shadows } }));
            PlayerPrefs.Save();
        }
        public static void Preset(string p, bool apply = true)
        {
            preset = p;
            switch (p) { case "low": view = 320; grass = 2500; shadows = 0; break; case "medium": view = 450; grass = 6000; shadows = 1; break; case "ultra": view = 900; grass = 16000; shadows = 3; break; default: view = 600; grass = 9000; shadows = 2; break; }
            if (apply) { Apply(); Save(); }
        }
        public static void Apply()
        {
            Sfx.sfxVol = sfx; Sfx.musicVol = music; Hero.sens = sens; Hero.invertY = invertY;
            WorldView.viewDist = view; WorldView.grassWant = (int)grass;
            if (Game.cam) Game.cam.farClipPlane = Mathf.Max(view * 1.6f, 900);
            QualitySettings.shadowDistance = shadows == 0 ? 0 : shadows == 1 ? 60 : shadows == 2 ? 110 : 180;
            if (WorldView.sun) WorldView.sun.shadows = shadows == 0 ? LightShadows.None : LightShadows.Soft;
            QualitySettings.shadowResolution = shadows >= 3 ? ShadowResolution.VeryHigh : shadows == 2 ? ShadowResolution.High : ShadowResolution.Medium;
        }
    }

    /// <summary>Tiny anti-aliased rasterizer for HUD icons (64x64, y down like SVG, 0..1 units).</summary>
    public class Paint
    {
        public const int N = 64; readonly Color[] px = new Color[N * N];
        public delegate float Shape(float x, float y); // signed distance-ish: inside when < 0
        public void Fill(Shape s, Color c, float outline = 0)
        {
            for (int j = 0; j < N; j++) for (int i = 0; i < N; i++)
                {
                    int cov = 0, ocov = 0;
                    for (int sy = 0; sy < 3; sy++) for (int sx = 0; sx < 3; sx++) { float x = (i + (sx + .5f) / 3) / N, y = (j + (sy + .5f) / 3) / N, d = s(x, y); if (d < 0) cov++; else if (outline > 0 && d < outline) ocov++; }
                    int k = (N - 1 - j) * N + i;
                    if (ocov > 0) px[k] = Over(px[k], new Color(.08f, .067f, .05f, ocov / 9f + cov / 9f));
                    if (cov > 0) px[k] = Over(px[k], new Color(c.r, c.g, c.b, c.a * cov / 9f));
                }
        }
        public void Cut(Shape s)
        {
            for (int j = 0; j < N; j++) for (int i = 0; i < N; i++)
                {
                    int cov = 0; for (int sy = 0; sy < 3; sy++) for (int sx = 0; sx < 3; sx++) if (s((i + (sx + .5f) / 3) / N, (j + (sy + .5f) / 3) / N) < 0) cov++;
                    int k = (N - 1 - j) * N + i; px[k].a *= 1 - cov / 9f;
                }
        }
        static Color Over(Color a, Color b) { float o = b.a + a.a * (1 - b.a); if (o <= 0) return Color.clear; return new Color((b.r * b.a + a.r * a.a * (1 - b.a)) / o, (b.g * b.a + a.g * a.a * (1 - b.a)) / o, (b.b * b.a + a.b * a.a * (1 - b.a)) / o, o); }
        public Texture2D Tex() { var t = new Texture2D(N, N, TextureFormat.RGBA32, false) { filterMode = FilterMode.Bilinear, wrapMode = TextureWrapMode.Clamp }; t.SetPixels(px); t.Apply(); return t; }
        // shapes
        public static Shape Circle(float cx, float cy, float r) => (x, y) => EV.Hypot(x - cx, y - cy) - r;
        public static Shape Ring(float cx, float cy, float r, float w) => (x, y) => Mathf.Abs(EV.Hypot(x - cx, y - cy) - r) - w;
        public static Shape Seg(float ax, float ay, float bx, float by, float w) => (x, y) =>
        {
            float dx = bx - ax, dy = by - ay, t = Mathf.Clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-6f));
            return EV.Hypot(x - ax - dx * t, y - ay - dy * t) - w;
        };
        public static Shape Poly(params float[] p) => (x, y) =>
        {
            int n = p.Length / 2; bool inside = false; float md = 1e9f;
            for (int i = 0, j = n - 1; i < n; j = i++)
            {
                float xi = p[i * 2], yi = p[i * 2 + 1], xj = p[j * 2], yj = p[j * 2 + 1];
                if (((yi > y) != (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi + 1e-9f) + xi)) inside = !inside;
                float dx = xj - xi, dy = yj - yi, t = Mathf.Clamp01(((x - xi) * dx + (y - yi) * dy) / (dx * dx + dy * dy + 1e-9f)); md = Mathf.Min(md, EV.Hypot(x - xi - dx * t, y - yi - dy * t));
            }
            return inside ? -md : md;
        };
        public static Shape Rect(float x0, float y0, float x1, float y1, float r = 0) => (x, y) => { float dx = Mathf.Max(x0 + r - x, x - x1 + r), dy = Mathf.Max(y0 + r - y, y - y1 + r); return (dx > 0 && dy > 0 ? EV.Hypot(dx, dy) : Mathf.Max(dx, dy)) - r; };
        public static Shape Union(params Shape[] s) => (x, y) => { float d = 1e9f; foreach (var q in s) d = Mathf.Min(d, q(x, y)); return d; };
        public static Shape Heart => Union(Circle(.32f, .36f, .2f), Circle(.68f, .36f, .2f), Poly(.14f, .42f, .86f, .42f, .5f, .9f));
    }

    public static class Hud
    {
        public enum Screen { Title, None, Menu, Inventory, Cooking, Over, Win }
        public static Screen screen = Screen.Title; public static string menuTab = "map";
        public static string story; public static bool skipStory;
        static float VW, VH = 900, scale = 1;
        static Texture2D white; static readonly Dictionary<string, Texture2D> ICONS = new Dictionary<string, Texture2D>();
        static GUIStyle sText, sSmall, sTitle, sBanner, sBannerSub, sBtn, sBtnOn, sCenter, sRich, sNum, sStory, sKey;
        static readonly Color CREAM = EV.Hex(0xefe6cf), GOLD = EV.Hex(0xe9c46a), PANEL = new Color(.08f, .066f, .05f, .86f), PANEL2 = new Color(.16f, .13f, .1f, .92f);

        // ---------- toasts / banner / fade ----------
        class ToastT { public string t; public float life; }
        static readonly List<ToastT> toasts = new List<ToastT>();
        public static void Toast(string t, string icon = null) { toasts.Add(new ToastT { t = t, life = 3 }); while (toasts.Count > 4) toasts.RemoveAt(0); }
        static string bannerT, bannerS; static float bannerLife, bannerDur;
        public static void Banner(string title, string sub = "", float dur = 3.2f) { bannerT = title; bannerS = sub; bannerLife = dur; bannerDur = dur; }
        static float gemBump, hurtFlash, fadeA, fadeTarget;
        public static void BumpGems() => gemBump = .12f;
        public static void FlashHurt() => hurtFlash = .35f;
        public static IEnumerator Fade(bool on) { fadeTarget = on ? 1 : 0; yield return new WaitForSecondsRealtime(.72f); fadeA = fadeTarget; }

        public static void Init() { white = Texture2D.whiteTexture; screen = Screen.Title; }

        public static void Tick(float dt)
        {
            foreach (var t in toasts) t.life -= dt; toasts.RemoveAll(t => t.life <= 0);
            bannerLife -= dt; gemBump -= dt; hurtFlash -= dt;
            fadeA = Mathf.MoveTowards(fadeA, fadeTarget, dt / .7f);
            Dialog.Tick(dt);
            Game.current = G.started && screen == Screen.None ? Game.NearestInter() : null;
            if (story != null && (GameInput.Down(KeyCode.Escape) || GameInput.Down(KeyCode.Space) || GameInput.Down(KeyCode.Return) || GameInput.MouseDown(0))) skipStory = true;
            fpsAcc += dt; fpsN++; if (fpsAcc > .5f) { fpsShown = Mathf.RoundToInt(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
        }
        static float fpsAcc; static int fpsN, fpsShown = 60;

        // ---------- screens ----------
        public static void OpenMenu(string tab)
        {
            if (G.dialog || G.cine || P.dead) return;
            if (tab == "inv") { OpenInventory(); return; }
            menuTab = tab ?? "map"; screen = Screen.Menu; G.paused = true; Inp.atk = Inp.shield = false; if (P.aim) Hero.AimEnd(false); GameInput.Lock(false); Sfx.UI();
        }
        public static void CloseMenu() { if (screen == Screen.Menu) screen = G.started ? Screen.None : Screen.Title; G.paused = false; }
        public static void CloseAll()
        {
            if (screen == Screen.Inventory && invAte) { invAte = false; Hero.OneShot("Eat", 1.7f); }
            if (!G.started) { screen = Screen.Title; return; }
            screen = Screen.None; G.paused = false; Sfx.UI(); GameInput.Lock(true);
        }
        public static void OpenInventory(string tab = null)
        {
            if (!G.started || G.dialog || G.cine || P.dead) return;
            screen = Screen.Inventory; G.paused = true; Inp.atk = Inp.shield = false; if (P.aim) Hero.AimEnd(false); GameInput.Lock(false);
            if (tab != null) invTab = tab; invSel = Mathf.Min(invSel, Mathf.Max(0, InvEntries(invTab).Count - 1)); Sfx.UI();
        }
        public static void OpenCooking()
        {
            if (!G.started || G.dialog) return; screen = Screen.Cooking; pot.Clear(); cookRes = null; G.paused = true; GameInput.Lock(false); Sfx.UI();
        }
        public static void ShowOver() { screen = Screen.Over; GameInput.Lock(false); }
        public static void ShowWin() { screen = Screen.Win; G.paused = true; GameInput.Lock(false); }

        // ---------- styles & icons ----------
        static void Styles()
        {
            if (sText != null) return;
            sText = new GUIStyle(GUI.skin.label) { fontSize = 18, richText = true, wordWrap = true }; sText.normal.textColor = CREAM;
            sSmall = new GUIStyle(sText) { fontSize = 14 }; sSmall.normal.textColor = new Color(CREAM.r, CREAM.g, CREAM.b, .8f);
            sTitle = new GUIStyle(sText) { fontSize = 26, fontStyle = FontStyle.Bold }; sTitle.normal.textColor = GOLD;
            sBanner = new GUIStyle(sText) { fontSize = 46, fontStyle = FontStyle.Bold, alignment = TextAnchor.MiddleCenter, wordWrap = false };
            sBannerSub = new GUIStyle(sText) { fontSize = 20, alignment = TextAnchor.MiddleCenter, fontStyle = FontStyle.Italic };
            sCenter = new GUIStyle(sText) { alignment = TextAnchor.MiddleCenter };
            sRich = new GUIStyle(sText) { fontSize = 20 };
            sNum = new GUIStyle(sText) { fontSize = 20, fontStyle = FontStyle.Bold, wordWrap = false };
            sStory = new GUIStyle(sText) { fontSize = 30, alignment = TextAnchor.MiddleCenter, fontStyle = FontStyle.Italic };
            sKey = new GUIStyle(sText) { fontSize = 14, fontStyle = FontStyle.Bold, alignment = TextAnchor.MiddleCenter, wordWrap = false }; sKey.normal.textColor = EV.Hex(0x14110d);
            sBtn = new GUIStyle(GUI.skin.button) { fontSize = 17, richText = true, alignment = TextAnchor.MiddleLeft, padding = new RectOffset(14, 14, 8, 8) };
            var bg = Solid(PANEL2); var hv = Solid(new Color(.3f, .24f, .16f, .95f)); var on = Solid(new Color(.45f, .34f, .18f, .95f));
            sBtn.normal.background = bg; sBtn.hover.background = hv; sBtn.active.background = on; sBtn.focused.background = bg;
            sBtn.normal.textColor = sBtn.hover.textColor = sBtn.active.textColor = sBtn.focused.textColor = CREAM;
            sBtnOn = new GUIStyle(sBtn); sBtnOn.normal.background = on; sBtnOn.normal.textColor = GOLD;
        }
        static Texture2D Solid(Color c) { var t = new Texture2D(1, 1); t.SetPixel(0, 0, c); t.Apply(); return t; }
        static Color C(int hex, float a = 1) => EV.Hex(hex, a);
        public static Texture2D Icon(string key)
        {
            if (key == null) key = "?"; if (ICONS.TryGetValue(key, out var t)) return t;
            var p = new Paint(); const float O = .045f;
            ItemDef d = Items.ITEMS.TryGetValue(key, out var dd) ? dd : null;
            string k = d != null ? (d.cat == "weapons" ? (d.model == "axe" || d.model == "boneaxe" || d.model == "greataxe" ? "axe" : "sword") : d.cat == "shields" ? "shield" : d.cat == "bows" ? (d.xbow ? "xbow" : "bow") : key) : key;
            switch (k)
            {
                case "heart": p.Fill(Paint.Heart, C(0xe8424a), O); p.Fill(Paint.Circle(.3f, .3f, .07f), new Color(1, 1, 1, .7f)); break;
                case "heartE": p.Fill(Paint.Heart, C(0x3a1c1a), O); break;
                case "heartG": p.Fill(Paint.Heart, C(0xffd23a), O); p.Fill(Paint.Circle(.3f, .3f, .07f), new Color(1, 1, 1, .7f)); break;
                case "gem": p.Fill(Paint.Poly(.5f, .1f, .82f, .4f, .5f, .92f, .18f, .4f), C(0x4fd08a), O); p.Fill(Paint.Poly(.5f, .1f, .62f, .4f, .5f, .92f, .38f, .4f), C(0x9ff0c0)); break;
                case "shard": p.Fill(Paint.Poly(.5f, .06f, .78f, .45f, .5f, .94f, .22f, .45f), C(0xff9a4a), O); p.Fill(Paint.Poly(.5f, .06f, .58f, .45f, .5f, .94f, .42f, .45f), C(0xffd8a0)); break;
                case "shardOff": p.Fill(Paint.Poly(.5f, .06f, .78f, .45f, .5f, .94f, .22f, .45f), C(0x3a3028), O); break;
                case "arrow": case "quiver": p.Fill(Paint.Seg(.2f, .8f, .78f, .22f, .035f), C(0xb08050), O); p.Fill(Paint.Poly(.86f, .14f, .64f, .22f, .78f, .36f), C(0xcfd6de), O); p.Fill(Paint.Poly(.2f, .8f, .1f, .74f, .16f, .66f, .28f, .72f), C(0xe8e0d0), O); break;
                case "potion": p.Fill(Paint.Union(Paint.Circle(.5f, .62f, .28f), Paint.Rect(.4f, .14f, .6f, .4f)), C(0xd8304a), O); p.Fill(Paint.Rect(.38f, .08f, .62f, .18f, .03f), C(0x8a5a35)); p.Fill(Paint.Circle(.4f, .54f, .07f), new Color(1, 1, 1, .6f)); break;
                case "stamina": p.Fill(Paint.Ring(.5f, .5f, .32f, .09f), C(0x9be36b), O); break;
                case "sword": p.Fill(Paint.Seg(.3f, .7f, .82f, .18f, .055f), C(0xdfe6ee), O); p.Fill(Paint.Seg(.18f, .56f, .44f, .82f, .045f), C(0xd9a441), O); p.Fill(Paint.Seg(.12f, .88f, .3f, .7f, .045f), C(0x7a4e2e), O); break;
                case "axe": p.Fill(Paint.Seg(.2f, .86f, .7f, .2f, .04f), C(0x8a5a35), O); p.Fill(Paint.Poly(.55f, .12f, .9f, .3f, .82f, .5f, .6f, .38f), C(0xcfd6de), O); break;
                case "shield": p.Fill(Paint.Poly(.5f, .08f, .86f, .2f, .84f, .5f, .5f, .92f, .16f, .5f, .14f, .2f), C(0xefe6cf), O); p.Fill(Paint.Poly(.5f, .22f, .7f, .3f, .68f, .5f, .5f, .74f, .32f, .5f, .3f, .3f), C(0xc8433a)); break;
                case "bow": p.Fill(Paint.Ring(.2f, .5f, .45f, .04f), C(0x8a5a35), O); p.Cut(Paint.Rect(0, 0, .2f, 1)); p.Fill(Paint.Seg(.33f, .1f, .33f, .9f, .012f), C(0xeeeeee)); break;
                case "xbow": p.Fill(Paint.Rect(.44f, .2f, .56f, .9f, .02f), C(0x7a4e2e), O); p.Fill(Paint.Seg(.14f, .34f, .86f, .34f, .04f), C(0x9aa3ad), O); break;
                case "glider": p.Fill(Paint.Poly(.08f, .5f, .5f, .2f, .92f, .5f, .5f, .4f), C(0xf1e4c4), O); p.Fill(Paint.Seg(.5f, .4f, .5f, .82f, .025f), C(0x8a5a35)); break;
                case "satchel": p.Fill(Paint.Rect(.16f, .34f, .84f, .86f, .08f), C(0x9a6a3e), O); p.Fill(Paint.Ring(.5f, .34f, .2f, .035f), C(0x6b4329)); p.Fill(Paint.Rect(.16f, .34f, .84f, .52f, .04f), C(0x7a4e2e)); break;
                case "lantern": p.Fill(Paint.Rect(.3f, .3f, .7f, .78f, .05f), C(0xffc86a), O); p.Fill(Paint.Poly(.26f, .3f, .5f, .14f, .74f, .3f), C(0x3a2a20), O); p.Fill(Paint.Rect(.26f, .78f, .74f, .86f), C(0x3a2a20)); break;
                case "food": p.Fill(Paint.Poly(.1f, .5f, .9f, .5f, .74f, .84f, .26f, .84f), C(0xb07a44), O); p.Fill(Paint.Circle(.5f, .5f, .3f), C(0xe9a050)); p.Cut(Paint.Rect(.1f, .5f, .9f, .9f)); p.Fill(Paint.Poly(.1f, .5f, .9f, .5f, .74f, .84f, .26f, .84f), C(0xb07a44), O); break;
                case "dubious": p.Fill(Paint.Poly(.1f, .5f, .9f, .5f, .74f, .84f, .26f, .84f), C(0x6a6a50), O); p.Fill(Paint.Circle(.5f, .42f, .16f), C(0x8a8a60)); break;
                case "apple": p.Fill(Paint.Union(Paint.Circle(.4f, .58f, .26f), Paint.Circle(.6f, .58f, .26f)), C(0xd8382e), O); p.Fill(Paint.Seg(.5f, .34f, .56f, .14f, .025f), C(0x5a3a20)); p.Fill(Paint.Poly(.56f, .22f, .78f, .14f, .66f, .3f), C(0x5fa040)); break;
                case "mushroom": p.Fill(Paint.Rect(.4f, .5f, .6f, .88f, .06f), C(0xefe6cf), O); p.Fill(Paint.Union(Paint.Circle(.5f, .52f, .36f)), C(0xc8563a), O); p.Cut(Paint.Rect(0, .52f, 1, 1)); p.Fill(Paint.Rect(.4f, .5f, .6f, .88f, .06f), C(0xefe6cf), O); p.Fill(Paint.Circle(.38f, .36f, .05f), C(0xffffff)); break;
                case "ironcap": p.Fill(Paint.Rect(.4f, .5f, .6f, .88f, .06f), C(0xd0d0c0), O); p.Fill(Paint.Circle(.5f, .52f, .34f), C(0x7a8a9a), O); p.Cut(Paint.Rect(0, .52f, 1, 1)); p.Fill(Paint.Rect(.4f, .5f, .6f, .88f, .06f), C(0xd0d0c0), O); break;
                case "herb": p.Fill(Paint.Seg(.5f, .9f, .5f, .3f, .025f), C(0x3f7a30)); p.Fill(Paint.Poly(.5f, .2f, .7f, .4f, .5f, .6f, .3f, .4f), C(0x6fc050), O); p.Fill(Paint.Poly(.5f, .5f, .8f, .56f, .52f, .74f), C(0x5fb040), O); break;
                case "pepper": p.Fill(Paint.Poly(.3f, .3f, .7f, .3f, .62f, .7f, .44f, .92f, .38f, .66f), C(0xe0402a), O); p.Fill(Paint.Rect(.42f, .16f, .58f, .3f), C(0x4f8a30)); break;
                case "vigor": p.Fill(Paint.Seg(.3f, .2f, .5f, .85f, .08f), C(0xb08a5a), O); p.Fill(Paint.Seg(.6f, .25f, .5f, .7f, .05f), C(0xb08a5a), O); break;
                case "jelly": p.Fill(Paint.Union(Paint.Circle(.5f, .58f, .3f), Paint.Rect(.2f, .58f, .8f, .86f, .08f)), C(0x7ad0a0, .9f), O); p.Fill(Paint.Circle(.4f, .5f, .06f), new Color(1, 1, 1, .7f)); break;
                case "bone": p.Fill(Paint.Union(Paint.Seg(.28f, .72f, .72f, .28f, .07f), Paint.Circle(.22f, .7f, .09f), Paint.Circle(.3f, .8f, .09f), Paint.Circle(.7f, .2f, .09f), Paint.Circle(.8f, .3f, .09f)), C(0xe8dcc0), O); break;
                case "essence": p.Fill(Paint.Circle(.5f, .5f, .3f), C(0xb07cff, .9f), O); p.Fill(Paint.Circle(.44f, .44f, .12f), C(0xf0e0ff)); break;
                case "goal": p.Fill(Paint.Circle(.5f, .5f, .3f), C(0xffd23a), O); p.Fill(Paint.Rect(.47f, .3f, .53f, .56f), C(0x14110d)); p.Fill(Paint.Rect(.47f, .62f, .53f, .68f), C(0x14110d)); break;
                case "shrine": p.Fill(Paint.Poly(.5f, .08f, .82f, .5f, .5f, .92f, .18f, .5f), C(0xff8a3d), O); break;
                case "shrineDone": p.Fill(Paint.Poly(.5f, .08f, .82f, .5f, .5f, .92f, .18f, .5f), C(0x6fd0ff), O); break;
                case "tower": p.Fill(Paint.Poly(.5f, .08f, .84f, .88f, .16f, .88f), C(0xefe6cf), O); break;
                case "towerDone": p.Fill(Paint.Poly(.5f, .08f, .84f, .88f, .16f, .88f), C(0x6fe8ff), O); break;
                case "village": p.Fill(Paint.Poly(.1f, .5f, .5f, .1f, .9f, .5f, .8f, .5f, .8f, .86f, .2f, .86f, .2f, .5f), C(0xefe6cf), O); break;
                case "spire": case "spireDone": { var pts = new float[20]; for (int i = 0; i < 10; i++) { float a = i / 10f * EV.TAU - Mathf.PI / 2, r = i % 2 == 1 ? .2f : .44f; pts[i * 2] = .5f + Mathf.Cos(a) * r; pts[i * 2 + 1] = .5f + Mathf.Sin(a) * r; } p.Fill(Paint.Poly(pts), C(k == "spire" ? 0xc4361f : 0xffd080), O); } break;
                case "camp": p.Fill(Paint.Union(Paint.Seg(.25f, .25f, .75f, .75f, .07f), Paint.Seg(.75f, .25f, .25f, .75f, .07f)), C(0xa3302a), .03f); break;
                case "player": p.Fill(Paint.Poly(.5f, .06f, .82f, .9f, .5f, .7f, .18f, .9f), C(0xffd23a), O); break;
                case "enemy": p.Fill(Paint.Circle(.5f, .5f, .3f), C(0xe0483e)); break;
                case "alert": p.Fill(Paint.Poly(.5f, .06f, .94f, .9f, .06f, .9f), C(0xffd23a), O); p.Fill(Paint.Rect(.46f, .34f, .54f, .66f, .02f), C(0x14110d)); p.Fill(Paint.Circle(.5f, .76f, .05f), C(0x14110d)); break;
                case "next": p.Fill(Paint.Poly(.15f, .25f, .85f, .25f, .5f, .8f), C(0xe9c46a)); break;
                case "dot": p.Fill(Paint.Circle(.5f, .5f, .42f), Color.white); break;
                case "ring": p.Fill(Paint.Ring(.5f, .5f, .42f, .06f), Color.white); break;
                case "moon": p.Fill(Paint.Circle(.5f, .5f, .36f), C(0xdfe6ff)); p.Cut(Paint.Circle(.66f, .4f, .3f)); break;
                case "sun": p.Fill(Paint.Circle(.5f, .5f, .22f), C(0xffd36a)); for (int i = 0; i < 8; i++) { float a = i * Mathf.PI / 4; p.Fill(Paint.Seg(.5f + Mathf.Cos(a) * .32f, .5f + Mathf.Sin(a) * .32f, .5f + Mathf.Cos(a) * .44f, .5f + Mathf.Sin(a) * .44f, .035f), C(0xffd36a)); } break;
                default: p.Fill(Paint.Circle(.5f, .5f, .3f), C(0x8a7a5a), O); break;
            }
            t = p.Tex(); ICONS[key] = t; return t;
        }

        // ---------- drawing helpers ----------
        static void Box(Rect r, Color c) { var o = GUI.color; GUI.color = c; GUI.DrawTexture(r, white); GUI.color = o; }
        static void Panel(Rect r, float a = .86f) { Box(r, new Color(PANEL.r, PANEL.g, PANEL.b, a)); Box(new Rect(r.x, r.y, r.width, 2), new Color(GOLD.r, GOLD.g, GOLD.b, .45f)); }
        static void Ic(Rect r, string key, float a = 1) { var o = GUI.color; GUI.color = new Color(1, 1, 1, a * o.a); GUI.DrawTexture(r, Icon(key)); GUI.color = o; }
        static void Shadow(Rect r, string s, GUIStyle st)
        {
            var c = st.normal.textColor; st.normal.textColor = new Color(0, 0, 0, .75f * c.a); GUI.Label(new Rect(r.x + 2, r.y + 2, r.width, r.height), s, st);
            st.normal.textColor = c; GUI.Label(r, s, st);
        }
        static void Key(float x, float y, string k) { float w = Mathf.Max(24, 10 + k.Length * 9); Box(new Rect(x, y, w, 24), CREAM); GUI.Label(new Rect(x, y, w, 24), k, sKey); }
        static bool Button(Rect r, string label, bool on = false) { bool b = GUI.Button(r, label, on ? sBtnOn : sBtn); if (b) Sfx.UI(); return b; }
        static Vector2? Project(Vector3 js)
        {
            var cam = Game.cam; var sp = cam.WorldToScreenPoint(EV.ToWorld(js)); if (sp.z < .1f) return null;
            return new Vector2(sp.x / scale, (UnityEngine.Screen.height - sp.y) / scale);
        }
        static float Mw(float x) => (x + World.HALF) / World.WS; // world -> 0..1 map (x right, z down)

        // ---------- main ----------
        public static void Draw()
        {
            Styles();
            scale = UnityEngine.Screen.height / VH; VW = UnityEngine.Screen.width / scale;
            GUI.matrix = Matrix4x4.Scale(new Vector3(scale, scale, 1));
            if (G.started && screen != Screen.Title) DrawHud();
            if (story != null) { Box(new Rect(0, VH * .62f, VW, 120), new Color(0, 0, 0, .35f)); Shadow(new Rect(VW * .1f, VH * .62f, VW * .8f, 120), story, sStory); GUI.Label(new Rect(VW - 260, VH - 40, 240, 30), "Click or Space to skip", sSmall); }
            if (Dialog.open) DrawDialog();
            if (G.getOpen) DrawGet();
            switch (screen)
            {
                case Screen.Title: DrawTitle(); break;
                case Screen.Menu: DrawMenu(); break;
                case Screen.Inventory: DrawInventory(); break;
                case Screen.Cooking: DrawCooking(); break;
                case Screen.Over: DrawOver(); break;
                case Screen.Win: DrawWin(); break;
            }
            DrawToastsBanner();
            if (hurtFlash > 0) Box(new Rect(0, 0, VW, VH), new Color(.8f, .05f, .05f, hurtFlash * .5f));
            if (fadeA > 0) Box(new Rect(0, 0, VW, VH), new Color(0, 0, 0, fadeA));
            if (Settings.fps) GUI.Label(new Rect(VW - 90, VH - 30, 80, 24), fpsShown + " fps", sSmall);
        }

        static void DrawToastsBanner()
        {
            float y = VH * .3f;
            foreach (var t in toasts)
            {
                float a = Mathf.Clamp01(t.life / .45f) * Mathf.Clamp01((3 - t.life) / .2f + .2f); var sz = sText.CalcSize(new GUIContent(t.t)); float w = Mathf.Min(VW * .8f, sz.x + 40);
                var o = GUI.color; GUI.color = new Color(1, 1, 1, a); Panel(new Rect(VW / 2 - w / 2, y, w, 38), .8f); GUI.Label(new Rect(VW / 2 - w / 2, y + 4, w, 30), t.t, sCenter); GUI.color = o; y += 44;
            }
            if (bannerLife > 0 && bannerT != null)
            {
                float k = Mathf.Clamp01(bannerLife / .5f) * Mathf.Clamp01((bannerDur - bannerLife) / .4f); var o = GUI.color; GUI.color = new Color(1, 1, 1, k);
                Box(new Rect(0, VH * .16f, VW, 110), new Color(0, 0, 0, .3f)); Box(new Rect(VW / 2 - 200, VH * .16f + 72, 400, 2), GOLD);
                Shadow(new Rect(0, VH * .16f + 6, VW, 64), bannerT, sBanner); if (!string.IsNullOrEmpty(bannerS)) Shadow(new Rect(0, VH * .16f + 76, VW, 30), bannerS, sBannerSub); GUI.color = o;
            }
        }

        // ---------- in-game HUD ----------
        static void DrawHud()
        {
            if (G.cine) return;
            // hearts
            float xh = G.extraHp, n = Mathf.Ceil((P.maxHp + xh) / 4);
            for (int i = 0; i < n; i++)
            {
                float x = 24 + (i % 10) * 34, y = 22 + (i / 10) * 34, f = Mathf.Clamp(P.hp - i * 4, 0, 4) / 4; float pulse = P.hp <= 4 && f > 0 ? 1 + Mathf.Sin(Time.unscaledTime * 8) * .08f : 1;
                var r = new Rect(x + 15 - 15 * pulse, y + 15 - 15 * pulse, 30 * pulse, 30 * pulse); Ic(r, "heartE");
                if (f > 0) { var tex = Icon(i >= P.maxHp / 4 ? "heartG" : "heart"); GUI.DrawTextureWithTexCoords(new Rect(r.x, r.y, r.width * f, r.height), tex, new Rect(0, 0, f, 1)); }
            }
            float gy = 22 + Mathf.Ceil(n / 10) * 34 + 6;
            // shards
            for (int i = 0; i < 4; i++) Ic(new Rect(24 + i * 24, gy, 22, 22), i < G.shards ? "shard" : "shardOff");
            // gems / arrows / potions
            float by = VH - 70;
            float gs = gemBump > 0 ? 1.25f : 1;
            Ic(new Rect(24, by, 30 * gs, 30 * gs), "gem"); Shadow(new Rect(60, by + 2, 120, 30), G.gems.ToString(), sNum);
            Ic(new Rect(150, by, 30, 30), "arrow"); Shadow(new Rect(184, by + 2, 120, 30), $"{G.arrows}/{G.maxArrows}", sNum);
            Ic(new Rect(280, by, 30, 30), "potion"); Shadow(new Rect(314, by + 2, 60, 30), G.potions.ToString(), sNum); Key(340, by + 4, "1");
            // gear Z/X/C
            string[] cats = { "weapons", "shields", "bows" }; string[] keys = { "Z", "X", "C" };
            for (int i = 0; i < 3; i++)
            {
                var e = G.inv != null ? Items.Equipped(cats[i]) : null; var r = new Rect(VW - 300 + i * 92, VH - 100, 80, 80);
                Panel(r, .7f); if (e != null) { Ic(new Rect(r.x + 10, r.y + 6, 60, 60), e.id); float df = e.dur / Items.ITEMS[e.id].dur; Box(new Rect(r.x + 8, r.y + 70, 64, 5), new Color(0, 0, 0, .6f)); Box(new Rect(r.x + 8, r.y + 70, 64 * df, 5), df < .25f ? C(0xe0483e) : df < .5f ? C(0xf0c23a) : C(0x9be36b)); }
                Key(r.x - 6, r.y - 8, keys[i]);
            }
            // buff
            if (G.buff != null && Items.BUFFS.TryGetValue(G.buff.type, out var bf)) { var c = C(bf.col); var o = sSmall.normal.textColor; sSmall.normal.textColor = c; Shadow(new Rect(24, gy + 28, 300, 24), $"{bf.name} · {Mathf.CeilToInt(G.buff.t)}s", sSmall); sSmall.normal.textColor = o; }
            // clock
            float hcl = G.clock % 24; int hh = Mathf.FloorToInt(hcl), mm = Mathf.FloorToInt((hcl - hh) * 6) * 10;
            Ic(new Rect(VW - 236, 22, 24, 24), G.IsNight ? "moon" : "sun"); Shadow(new Rect(VW - 206, 22, 200, 26), $"Day {G.day} · {hh:00}:{mm:00}", sText);
            // minimap
            var o0 = Game.CurrentObjective(); DrawMini(new Rect(VW - 236, 56, 212, 212), o0);
            // objective
            Panel(new Rect(VW - 360, 280, 336, 66), .62f); GUI.Label(new Rect(VW - 350, 284, 320, 26), $"<b>{o0.title}</b>", sText); GUI.Label(new Rect(VW - 350, 308, 320, 40), o0.text, sSmall);
            // trial / challenge bar
            if (Game.trialText != null) { Panel(new Rect(VW / 2 - 220, 20, 440, 40)); GUI.Label(new Rect(VW / 2 - 220, 24, 440, 32), Game.trialText, sCenter); }
            // boss bar
            var B = Enemies.BOSS;
            if (B != null && B.alive) { float w = Mathf.Min(700, VW * .6f); Panel(new Rect(VW / 2 - w / 2 - 6, VH - 150, w + 12, 56)); GUI.Label(new Rect(VW / 2 - w / 2, VH - 148, w, 26), "<b>The Hollow Warden</b>", sCenter); Box(new Rect(VW / 2 - w / 2, VH - 118, w, 14), new Color(0, 0, 0, .6f)); Box(new Rect(VW / 2 - w / 2, VH - 118, w * Mathf.Clamp01(B.hp / B.maxHp), 14), C(0xc4361f)); }
            // enemies: alert marks and health bars
            foreach (var e in Enemies.ENEMIES)
            {
                if (!e.alive || e.boss || !e.visible) continue; float d = EV.Hypot(e.x - P.pos.x, e.z - P.pos.z); if (d > 45) continue;
                var sp = Project(new Vector3(e.x, e.y + e.h * (e.baseScale > 0 ? e.baseScale : 1) + .9f, e.z)); if (sp == null) continue; var s = sp.Value;
                if (e.alertOn || e.state == "alert") Ic(new Rect(s.x - 14, s.y - 34, 28, 28), "alert");
                if (e.hp < e.maxHp) { Box(new Rect(s.x - 26, s.y, 52, 7), new Color(0, 0, 0, .65f)); Box(new Rect(s.x - 25, s.y + 1, 50 * Mathf.Clamp01(e.hp / e.maxHp), 5), C(0xe0483e)); }
            }
            // lock reticle
            if (P.lockE != null && P.lockE.alive) { var sp = Project(P.lockE.pos + Vector3.up * .2f); if (sp != null) { float rr = 28 + Mathf.Sin(Time.unscaledTime * 6) * 3; var o = GUI.color; GUI.color = C(0xffd23a, .9f); GUI.DrawTexture(new Rect(sp.Value.x - rr, sp.Value.y - rr, rr * 2, rr * 2), Icon("ring")); GUI.color = o; } }
            // crosshair
            if (P.aim) { Box(new Rect(VW / 2 - 1, VH / 2 - 10, 2, 20), CREAM); Box(new Rect(VW / 2 - 10, VH / 2 - 1, 20, 2), CREAM); }
            // stamina wheel
            if ((P.sta < P.maxSta - .5f || P.exhausted) && !P.dead)
            {
                var sp = Project(P.pos + Vector3.up * 1.7f);
                if (sp != null)
                {
                    float R = 18 * Mathf.Min(1.6f, P.maxSta / 100), cx = sp.Value.x + 52, cy = sp.Value.y - 6, k = P.sta / P.maxSta; int segs = 40;
                    var col = P.exhausted ? C(0xe0483e) : k < .25f ? C(0xf0c23a) : C(0x9be36b); var dot = Icon("dot"); var o = GUI.color;
                    for (int i = 0; i < segs; i++) { float a = i / (float)segs * EV.TAU - Mathf.PI / 2; GUI.color = (i + .5f) / segs <= k ? col : new Color(0, 0, 0, .45f); GUI.DrawTexture(new Rect(cx + Mathf.Cos(a) * R - 3.5f, cy + Mathf.Sin(a) * R - 3.5f, 7, 7), dot); }
                    GUI.color = o;
                }
            }
            // interact prompt
            var it = Game.current;
            if (it != null && Hero.CanAct()) { var l = it.label(); if (l != null) { var sz = sText.CalcSize(new GUIContent(l)); float w = sz.x + 64; Panel(new Rect(VW / 2 - w / 2, VH * .7f, w, 40), .75f); Key(VW / 2 - w / 2 + 10, VH * .7f + 8, "E"); GUI.Label(new Rect(VW / 2 - w / 2 + 44, VH * .7f + 7, sz.x + 10, 28), l, sText); } }
            if (!GameInput.Locked && screen == Screen.None && !G.dialog) GUI.Label(new Rect(0, VH - 30, VW, 26), "Click the game to control the camera", new GUIStyle(sSmall) { alignment = TextAnchor.MiddleCenter });
        }

        static void Markers(System.Func<float, float, Vector2> toXY, float s, System.Func<Vector2, bool> inView)
        {
            void M(string k, float x, float z, float sz) { var p = toXY(x, z); if (inView(p)) Ic(new Rect(p.x - sz / 2, p.y - sz / 2, sz, sz), k); }
            foreach (var c in World.CAMPS) if (!c.cleared && Game.FogAt(c.x, c.z)) M("camp", c.x, c.z, s * .9f);
            M("village", World.VILLAGE.x, World.VILLAGE.y, s);
            M(G.bossDone ? "spireDone" : "spire", 0, -100, s * 1.2f);
            foreach (var t in World.TOWERS) M(G.towers.Contains(t.id) ? "towerDone" : "tower", t.x, t.z, s);
            foreach (var sh in World.SHRINES) if (G.known.Contains(sh.id)) M(G.shrines.Contains(sh.id) ? "shrineDone" : "shrine", sh.x, sh.z, s);
        }
        static void DrawPlayerArrow(Vector2 p, float sz, float yaw)
        {
            var m = GUI.matrix; GUIUtility.RotateAroundPivot((-yaw + Mathf.PI) * Mathf.Rad2Deg, p * scale); Ic(new Rect(p.x - sz / 2, p.y - sz / 2, sz, sz), "player"); GUI.matrix = m;
        }
        static void DrawMini(Rect r, Objective o)
        {
            Box(new Rect(r.x - 4, r.y - 4, r.width + 8, r.height + 8), C(0x3a2814, .9f));
            float span = r.width; // 1 px per meter
            float u0 = Mw(P.pos.x - span / 2), v0 = Mw(P.pos.z - span / 2), us = span / World.WS;
            Box(r, C(0x8fb8c4));
            if (WorldView.mapTex) GUI.DrawTextureWithTexCoords(r, WorldView.mapTex, new Rect(u0, 1 - v0 - us, us, us));
            if (Game.fogTex) GUI.DrawTextureWithTexCoords(r, Game.fogTex, new Rect(u0, 1 - v0 - us, us, us));
            Vector2 toXY(float x, float z) => new Vector2(r.x + r.width / 2 + (x - P.pos.x), r.y + r.height / 2 + (z - P.pos.z));
            bool inV(Vector2 p) => r.Contains(p) && p.x > r.x + 5 && p.x < r.xMax - 5 && p.y > r.y + 5 && p.y < r.yMax - 5;
            Markers(toXY, 16, inV);
            foreach (var e in Enemies.ENEMIES) { if (!e.alive || !(e.state == "chase" || e.state == "windup" || e.state == "attack" || e.state == "alert")) continue; var p = toXY(e.x, e.z); if (inV(p)) Ic(new Rect(p.x - 4, p.y - 4, 8, 8), "enemy"); }
            if (o.HasPos)
            {
                var p = toXY(o.x, o.z); var c = r.center; var d = p - c; float lim = r.width / 2 - 10; if (Mathf.Abs(d.x) > lim || Mathf.Abs(d.y) > lim) { float k = lim / Mathf.Max(Mathf.Abs(d.x), Mathf.Abs(d.y)); p = c + d * k; }
                Ic(new Rect(p.x - 9, p.y - 9, 18, 18), "goal");
            }
            DrawPlayerArrow(r.center, 18, P.yaw);
            Shadow(new Rect(r.x + r.width / 2 - 10, r.y - 2, 20, 22), "N", new GUIStyle(sSmall) { alignment = TextAnchor.UpperCenter, fontStyle = FontStyle.Bold });
        }

        // ---------- dialogue ----------
        static void DrawDialog()
        {
            float w = Mathf.Min(860, VW - 40), h = 170, x = VW / 2 - w / 2, y = VH - h - 30;
            Panel(new Rect(x, y, w, h), .9f);
            Box(new Rect(x + 18, y - 18, sTitle.CalcSize(new GUIContent(Dialog.who)).x + 30, 36), C(0x3a2814, .95f)); GUI.Label(new Rect(x + 32, y - 16, 400, 34), Dialog.who, sTitle);
            GUI.Label(new Rect(x + 24, y + 26, w - 48, h - 40), Dialog.Current, sRich);
            if (!Dialog.showOpts && !Dialog.typing) { float b = Mathf.Sin(Time.unscaledTime * 5) * 2; Ic(new Rect(x + w - 40, y + h - 32 + b, 18, 18), "next"); }
            if (Dialog.showOpts && !Dialog.typing)
            {
                var o = Dialog.opts; float bw = 360, bh = 40, oy = y - 16 - o.Length * (bh + 8);
                for (int k = 0; k < o.Length; k++) if (Button(new Rect(x + w - bw, oy + k * (bh + 8), bw, bh), $"<color=#e9c46a><b>{k + 1}</b></color>   {Dialog.Rich(o[k])}")) Dialog.Choose(k);
            }
            else if (Event.current.type == EventType.MouseDown && Event.current.button == 0 && new Rect(x, y, w, h).Contains(Event.current.mousePosition)) { Dialog.Click(); Event.current.Use(); }
        }
        static void DrawGet()
        {
            Box(new Rect(0, 0, VW, VH), new Color(0, 0, 0, .45f));
            float w = 520, h = 330, x = VW / 2 - w / 2, y = VH / 2 - h / 2; Panel(new Rect(x, y, w, h), .95f);
            float s = 1 + Mathf.Sin(Time.unscaledTime * 3) * .04f; Ic(new Rect(VW / 2 - 60 * s, y + 24, 120 * s, 120 * s), Dialog.getIcon);
            GUI.Label(new Rect(x, y + 150, w, 40), $"<b>{Dialog.getTitle}</b>", new GUIStyle(sTitle) { alignment = TextAnchor.MiddleCenter });
            GUI.Label(new Rect(x + 30, y + 196, w - 60, 90), Dialog.getDesc, new GUIStyle(sText) { alignment = TextAnchor.UpperCenter });
            GUI.Label(new Rect(x, y + h - 36, w, 26), "Press E or click", new GUIStyle(sSmall) { alignment = TextAnchor.MiddleCenter });
            if (Event.current.type == EventType.MouseDown) { Dialog.CloseGet(); Event.current.Use(); }
        }

        // ---------- title ----------
        static string titleSub;
        static void DrawTitle()
        {
            if (Game.cam == null) return;
            Box(new Rect(0, 0, VW, VH), new Color(0, 0, 0, .25f));
            var big = new GUIStyle(sBanner) { fontSize = 86 }; Shadow(new Rect(0, VH * .14f, VW, 110), "EMBERVEIL", big);
            Shadow(new Rect(0, VH * .14f + 104, VW, 34), "An open-world adventure", sBannerSub);
            if (titleSub != null) { DrawMenuBody(new Rect(VW / 2 - 380, VH * .36f, 760, VH * .54f), titleSub); if (Button(new Rect(VW / 2 - 80, VH * .92f, 160, 40), "Back")) titleSub = null; return; }
            float bw = 300, x = VW / 2 - bw / 2, y = VH * .48f;
            if (Game.HasSave && Button(new Rect(x, y, bw, 48), "<b>Continue</b>")) Game.Run(Game.StartGame(false)); if (Game.HasSave) y += 58;
            if (Button(new Rect(x, y, bw, 48), Game.HasSave ? "New Game" : "<b>New Game</b>")) { if (Game.HasSave && !confirmNew) confirmNew = true; else { confirmNew = false; Game.Run(Game.StartGame(true)); } }
            if (confirmNew) GUI.Label(new Rect(x + bw + 10, y + 10, 300, 30), "Click again: this erases your save", sSmall);
            y += 58; if (Button(new Rect(x, y, bw, 44), "Settings")) titleSub = "settings";
            y += 54; if (Button(new Rect(x, y, bw, 44), "Controls")) titleSub = "controls";
            y += 54; if (Button(new Rect(x, y, bw, 44), "Patch notes")) titleSub = "notes";
            GUI.Label(new Rect(16, VH - 32, VW - 32, 26), $"{Game.PATCH_NOTES[0].v} · Unity version", sSmall);
        }
        static bool confirmNew;

        // ---------- pause menu ----------
        static readonly (string id, string n)[] TABS = { ("map", "Map"), ("quests", "Quests"), ("inv", "Inventory"), ("settings", "Settings"), ("controls", "Controls"), ("system", "System") };
        static void DrawMenu()
        {
            Box(new Rect(0, 0, VW, VH), new Color(0, 0, 0, .55f));
            float w = Mathf.Min(1100, VW - 40), h = VH - 60, x = VW / 2 - w / 2, y = 30; Panel(new Rect(x, y, w, h), .95f);
            float tx = x + 16; foreach (var t in TABS) { if (Button(new Rect(tx, y + 14, 140, 40), t.n, menuTab == t.id)) { if (t.id == "inv") { CloseMenu(); OpenInventory(); return; } menuTab = t.id; } tx += 148; }
            if (Button(new Rect(x + w - 56, y + 14, 40, 40), "  X")) { CloseAll(); return; }
            DrawMenuBody(new Rect(x + 20, y + 70, w - 40, h - 90), menuTab);
        }
        static Vector2 scroll;
        static void DrawMenuBody(Rect r, string tab)
        {
            if (tab == "map") { DrawBigMap(r); return; }
            GUILayout.BeginArea(r); scroll = GUILayout.BeginScrollView(scroll);
            if (tab == "quests") Quests();
            else if (tab == "settings") SettingsUI();
            else if (tab == "controls") Controls();
            else if (tab == "system") SystemUI();
            else if (tab == "notes") foreach (var pn in Game.PATCH_NOTES) { GUILayout.Label($"<b>{pn.v}</b>  <color=#bfb6a0>{pn.d}</color>", sTitle); foreach (var l in pn.n) GUILayout.Label("•  " + l, sText); GUILayout.Space(10); }
            GUILayout.EndScrollView(); GUILayout.EndArea();
        }
        static void Card(string title, string desc, (string t, bool ok)[] steps, bool done = false)
        {
            GUILayout.BeginVertical(GUI.skin.box); GUILayout.Label($"<b>{(done ? "<color=#9be36b>" : "<color=#e9c46a>")}{title}</color></b>", sTitle);
            if (desc != null) GUILayout.Label(desc, sSmall);
            foreach (var s in steps) GUILayout.Label(s.ok ? $"<color=#9be36b>{s.t}  (done)</color>" : "-  " + s.t, sText);
            GUILayout.EndVertical(); GUILayout.Space(8);
        }
        static void Quests()
        {
            float main = G.Q("main"), pip = G.Q("pip"); int n = G.lanterns.Count;
            Card("The Fading Ember", "The Ember that keeps the wilds alive is fading. Something hollow has taken the Spire.", new[] { ("Speak with Elder Maren", main > 0), ($"Gather the four Ember Shards ({G.shards}/4)", G.shards >= 4), ("Defeat the Hollow Warden", G.bossDone), ("Return to Elder Maren", main >= 4) }, main >= 4);
            if (pip > 0) Card("Pip's Satchel", "Skeletons stole Pip's satchel and took it to their camp in Thornwood.", new[] { ("Find the satchel", pip >= 2), ("Return it to Pip", pip >= 3) }, pip >= 3);
            if (G.Q("lant") > 0) Card("Festival Lanterns", "Old festival lanterns are scattered across the wilds, often on high ground. Maren rewards you at 5, 10 and 15.", new[] { ($"Lanterns found: {n}/15", n >= 15) }, n >= 15 && G.rewards.Contains("l15"));
            if (G.V("hollis") > 0) Card("Apples for Hollis", null, new[] { ("Bring Hollis 5 apples", G.V("hollis") >= 2) }, G.V("hollis") >= 2);
            if (G.V("dov") > 0) Card("Dov's Parcel", null, new[] { ("Deliver the parcel to Pip", G.V("dov") >= 2) }, G.V("dov") >= 2);
            Card("Shrines", null, World.SHRINES.Select(s => (G.known.Contains(s.id) ? s.name + " · " + World.RegionAt(s.x, s.z).name : "Undiscovered shrine", G.shrines.Contains(s.id))).ToArray());
            int m = Mathf.FloorToInt(G.stats["play"] / 60); GUILayout.Label($"Played {(m >= 60 ? $"{m / 60}h {m % 60}m" : $"{m}m")} · {G.stats["kills"]} foes defeated · {G.chests.Count}/{Game.CHESTS.Count} chests", sSmall);
        }
        static void Row(string label, System.Action ctl) { GUILayout.BeginHorizontal(); GUILayout.Label(label, sText, GUILayout.Width(220)); ctl(); GUILayout.EndHorizontal(); GUILayout.Space(4); }
        static bool Seg(string[] names, int sel, out int pick)
        {
            pick = sel; for (int i = 0; i < names.Length; i++) if (GUILayout.Button(names[i], i == sel ? sBtnOn : sBtn, GUILayout.Width(110))) { pick = i; Sfx.UI(); }
            return pick != sel;
        }
        static bool delSure;
        static void SettingsUI()
        {
            GUILayout.Label("<b>Graphics</b>", sTitle);
            string[] pre = { "low", "medium", "high", "ultra" };
            Row("Preset", () => { if (Seg(new[] { "Low", "Medium", "High", "Ultra" }, System.Array.IndexOf(pre, Settings.preset), out int p)) Settings.Preset(pre[p]); });
            Row("Shadows", () => { if (Seg(new[] { "Off", "Low", "High", "Ultra" }, Settings.shadows, out int p)) { Settings.shadows = p; Settings.Apply(); Settings.Save(); } });
            Row($"Grass · {(Settings.grass < 1 ? "Off" : Mathf.RoundToInt(Settings.grass / 1000) + "k")}", () => { float v = GUILayout.HorizontalSlider(Settings.grass, 0, 22000, GUILayout.Width(300)); if (Mathf.Abs(v - Settings.grass) > 1) { Settings.grass = Mathf.Round(v / 500) * 500; Settings.Apply(); Settings.Save(); } });
            Row($"View distance · {Settings.view:0} m", () => { float v = GUILayout.HorizontalSlider(Settings.view, 250, 900, GUILayout.Width(300)); if (Mathf.Abs(v - Settings.view) > .5f) { Settings.view = Mathf.Round(v / 10) * 10; Settings.Apply(); Settings.Save(); } });
            Row("Show FPS", () => { if (Seg(new[] { "On", "Off" }, Settings.fps ? 0 : 1, out int p)) { Settings.fps = p == 0; Settings.Save(); } });
            GUILayout.Label("<b>Sound</b>", sTitle);
            Row($"Music · {Settings.music * 100:0}%", () => { float v = GUILayout.HorizontalSlider(Settings.music, 0, 1, GUILayout.Width(300)); if (v != Settings.music) { Settings.music = v; Settings.Apply(); Settings.Save(); } });
            Row($"Effects · {Settings.sfx * 100:0}%", () => { float v = GUILayout.HorizontalSlider(Settings.sfx, 0, 1, GUILayout.Width(300)); if (v != Settings.sfx) { Settings.sfx = v; Settings.Apply(); Settings.Save(); } });
            GUILayout.Label("<b>Controls</b>", sTitle);
            Row($"Camera speed · {Settings.sens:0.0}×", () => { float v = GUILayout.HorizontalSlider(Settings.sens, .3f, 2.5f, GUILayout.Width(300)); if (v != Settings.sens) { Settings.sens = v; Settings.Apply(); Settings.Save(); } });
            Row("Invert camera Y", () => { if (Seg(new[] { "On", "Off" }, Settings.invertY ? 0 : 1, out int p)) { Settings.invertY = p == 0; Settings.Apply(); Settings.Save(); } });
            GUILayout.Label("<b>Save data</b>", sTitle);
            Row("Start over", () => { if (GUILayout.Button(delSure ? "Click again to delete everything" : "Delete save and restart", sBtn, GUILayout.Width(320))) { if (delSure) { G.started = false; PlayerPrefs.DeleteKey(Game.SAVE); PlayerPrefs.Save(); delSure = false; Restart(); } else delSure = true; } });
        }
        static void Controls()
        {
            (string, string)[] rows = { ("Move", "W A S D"), ("Camera", "Mouse (click the game first)"), ("Sprint", "Shift"), ("Jump / glide", "Space, again in mid-air"), ("Attack", "Left click or J"), ("Spin attack", "Hold attack, release"), ("Shield / parry", "Right click or K"), ("Roll", "F or L"), ("Aim bow", "Hold R, release to fire"), ("Lock on", "Q"), ("Interact", "E"), ("Red Tonic", "1 or H"), ("Switch weapon / shield / bow", "Z / X / C"), ("Inventory", "Tab or I"), ("Map", "M"), ("Menu", "Esc or P") };
            foreach (var (a, b) in rows) Row(a, () => GUILayout.Label($"<color=#e9c46a><b>{b}</b></color>", sText));
            GUILayout.Space(10); GUILayout.Label("Tip: climbing steep slopes, gliding and sprinting all use stamina. When the wheel turns red you are exhausted and must rest until it refills.", sSmall);
        }
        static void SystemUI()
        {
            GUILayout.BeginVertical(GUILayout.Width(340));
            if (GUILayout.Button("<b>Resume</b>", sBtn, GUILayout.Height(44))) CloseAll();
            if (GUILayout.Button("Save game", sBtn, GUILayout.Height(44))) { Game.SaveGame(); Toast("Game saved"); Sfx.UI(); }
            if (GUILayout.Button("Save and return to title", sBtn, GUILayout.Height(44))) Restart();
            if (GUILayout.Button("<color=#e9c46a>Unlock everything (test)</color>", sBtn, GUILayout.Height(44))) Game.UnlockAll();
            if (GUILayout.Button("Patch notes", sBtn, GUILayout.Height(44))) menuTab = "notes";
            if (GUILayout.Button("Quit", sBtn, GUILayout.Height(44))) { Game.SaveGame(); Application.Quit(); }
            GUILayout.EndVertical();
        }
        static void Restart()
        {
            // back to the title screen without reloading the scene: Continue reloads the save, New Game resets everything
            if (Game.HasSave && G.started) Game.SaveGame();
            G.started = false; G.paused = false; G.dialog = false; screen = Screen.Title; titleSub = null; GameInput.Lock(false);
        }
        static void DrawBigMap(Rect area)
        {
            float W = Mathf.Min(area.width - 220, area.height); var r = new Rect(area.x, area.y, W, W);
            Box(r, C(0x7fa8b4)); if (WorldView.mapTex) GUI.DrawTexture(r, WorldView.mapTex); if (Game.fogTex) GUI.DrawTexture(r, Game.fogTex);
            Box(new Rect(r.x, r.y, W, 3), C(0x3c2814)); Box(new Rect(r.x, r.yMax - 3, W, 3), C(0x3c2814)); Box(new Rect(r.x, r.y, 3, W), C(0x3c2814)); Box(new Rect(r.xMax - 3, r.y, 3, W), C(0x3c2814));
            Vector2 toXY(float x, float z) => new Vector2(r.x + Mw(x) * W, r.y + Mw(z) * W);
            var rs = new GUIStyle(sText) { alignment = TextAnchor.MiddleCenter, fontStyle = FontStyle.Bold, fontSize = 16 }; rs.normal.textColor = C(0x342416, .9f);
            foreach (var rg in World.REGIONS) { if (!Game.FogAt(rg.x, rg.z)) continue; var p = toXY(rg.x, rg.z); GUI.Label(new Rect(p.x - 120, p.y - 30, 240, 24), rg.name.ToUpper(), rs); }
            Markers(toXY, 22, p => true);
            var o = Game.CurrentObjective(); if (o.HasPos) { var p = toXY(o.x, o.z); Ic(new Rect(p.x - 12, p.y + 10, 24, 24), "goal"); }
            DrawPlayerArrow(toXY(P.pos.x, P.pos.z), 26, P.yaw);
            // legend
            float lx = r.xMax + 20, ly = r.y;
            void L(string k, string t) { Ic(new Rect(lx, ly, 22, 22), k); GUI.Label(new Rect(lx + 30, ly, 180, 24), t, sSmall); ly += 30; }
            L("shrine", "Shrine"); L("shrineDone", "Shrine complete"); L("tower", "Watchtower"); L("towerDone", "Lit watchtower"); L("village", "Village"); L("camp", "Skeleton camp"); L("goal", "Objective");
            GUI.Label(new Rect(lx, ly + 10, 190, 120), "Click a lit tower, finished shrine or the village to fast travel.", sSmall);
            // fast travel
            var e = Event.current;
            if (e.type == EventType.MouseDown && e.button == 0 && r.Contains(e.mousePosition) && G.started)
            {
                float mx = (e.mousePosition.x - r.x) / W * World.WS - World.HALF, mz = (e.mousePosition.y - r.y) / W * World.WS - World.HALF;
                var pts = new List<(float x, float z, string id, string n)> { (World.VILLAGE.x, World.VILLAGE.y, "village", "Meadowrest") };
                foreach (var t in World.TOWERS) if (G.towers.Contains(t.id)) pts.Add((t.x, t.z, t.id, t.name));
                foreach (var s in World.SHRINES) if (G.shrines.Contains(s.id)) pts.Add((s.x, s.z, s.id, s.name));
                var hit = pts.Where(p => EV.Hypot(p.x - mx, p.z - mz) < 30).ToList();
                if (hit.Count > 0)
                {
                    if (G.arenaLock || G.trial != null) Toast("You cannot travel right now");
                    else { var p = hit[0]; G.paused = false; screen = Screen.None; Game.Run(Game.FastTravel(p.id, p.x, p.z, p.n)); }
                    e.Use();
                }
            }
        }

        // ---------- inventory ----------
        static readonly (string id, string n)[] INV_TABS = { ("weapons", "Weapons"), ("bows", "Bows"), ("shields", "Shields"), ("mats", "Materials"), ("food", "Food"), ("key", "Key Items") };
        static string invTab = "weapons"; static int invSel; static bool invAte;
        class Entry { public string id, key, name, desc; public Gear it; public int idx = -1, n; public bool eq, off; public float dur = -1; public Dish food; }
        static List<Entry> InvEntries(string tab)
        {
            var I = G.inv; var l = new List<Entry>(); if (I == null) return l;
            if (tab == "weapons" || tab == "bows" || tab == "shields") { var c = I.Cat(tab); for (int i = 0; i < c.Count; i++) l.Add(new Entry { id = c[i].id, it = c[i], idx = i, eq = I.eq[tab] == i, dur = c[i].dur / Items.ITEMS[c[i].id].dur }); }
            else if (tab == "mats") foreach (var kv in I.mats) { if (kv.Value > 0) l.Add(new Entry { id = kv.Key, n = kv.Value }); }
            else if (tab == "food") foreach (var f in I.food) l.Add(new Entry { id = f.dubious ? "dubious" : "food", food = f });
            else
            {
                if (Hero.HasGlider) l.Add(new Entry { key = "glider", name = "Windsail", desc = "Elder Maren's old sailcloth. Press jump in mid-air to glide." });
                if (G.satchel) l.Add(new Entry { key = "satchel", name = "Pip's Satchel", desc = "Return it to Pip in Meadowrest." });
                l.Add(new Entry { key = "shard", name = $"Ember Shards {G.shards}/4", desc = "Pieces of the old light. Gather all four to open the Ember Spire.", off = G.shards == 0 });
                l.Add(new Entry { key = "lantern", name = $"Festival Lanterns {G.lanterns.Count}/15", desc = "Bring word of them to Elder Maren.", off = G.lanterns.Count == 0 });
                l.Add(new Entry { key = "potion", name = $"Red Tonic ×{G.potions}", desc = "Press 1 to restore 3 hearts.", off = G.potions == 0 });
                l.Add(new Entry { key = "quiver", name = $"Arrows {G.arrows}/{G.maxArrows}", desc = "Buy more from Pip or find them in chests." });
            }
            return l;
        }
        static bool IsGear(string t) => t == "weapons" || t == "bows" || t == "shields";
        public static void InvKeys()
        {
            var tabs = INV_TABS.Select(t => t.id).ToArray(); int ti = System.Array.IndexOf(tabs, invTab), n = Mathf.Max(1, InvEntries(invTab).Count);
            if (GameInput.Down(KeyCode.Tab) || GameInput.Down(KeyCode.I)) { CloseAll(); return; }
            if (GameInput.Down(KeyCode.Q) || GameInput.Down(KeyCode.PageUp)) { invTab = tabs[(ti + tabs.Length - 1) % tabs.Length]; invSel = 0; Sfx.UI(); }
            else if (GameInput.Down(KeyCode.R) || GameInput.Down(KeyCode.PageDown)) { invTab = tabs[(ti + 1) % tabs.Length]; invSel = 0; Sfx.UI(); }
            for (int k = 0; k < 6; k++) if (GameInput.Down(KeyCode.Alpha1 + k)) { invTab = tabs[k]; invSel = 0; Sfx.UI(); }
            if (GameInput.Down(KeyCode.RightArrow) || GameInput.Down(KeyCode.D)) { invSel = Mathf.Min(n - 1, invSel + 1); Sfx.Talk(); }
            if (GameInput.Down(KeyCode.LeftArrow) || GameInput.Down(KeyCode.A)) { invSel = Mathf.Max(0, invSel - 1); Sfx.Talk(); }
            if (GameInput.Down(KeyCode.DownArrow) || GameInput.Down(KeyCode.S)) { invSel = Mathf.Min(n - 1, invSel + 5); Sfx.Talk(); }
            if (GameInput.Down(KeyCode.UpArrow) || GameInput.Down(KeyCode.W)) { invSel = Mathf.Max(0, invSel - 5); Sfx.Talk(); }
            if (GameInput.Down(KeyCode.E) || GameInput.Down(KeyCode.Return) || GameInput.Down(KeyCode.Space)) InvUse();
            if (GameInput.Down(KeyCode.X) || GameInput.Down(KeyCode.Delete)) InvAction("drop");
        }
        static void InvUse()
        {
            var e = InvEntries(invTab).ElementAtOrDefault(invSel); if (e == null) return;
            if (IsGear(invTab)) { if (!e.eq) InvAction("equip"); else Sfx.Talk(); }
            else if (invTab == "mats" || invTab == "food") InvAction("eat");
            else if (e.key == "potion") InvAction("potion");
        }
        static void InvAction(string a)
        {
            var list = InvEntries(invTab); var e = list.ElementAtOrDefault(invSel); if (e == null) return; var I = G.inv;
            if (a == "equip") { I.eq[invTab] = e.idx; Hero.RefreshEquipVisuals(); Sfx.Block(); }
            else if (a == "unequip") { I.eq[invTab] = -1; Hero.RefreshEquipVisuals(); Sfx.UI(); }
            else if (a == "drop")
            {
                float fx = P.pos.x + Mathf.Sin(P.yaw) * 1.4f, fz = P.pos.z + Mathf.Cos(P.yaw) * 1.4f;
                if (IsGear(invTab)) { int was = I.eq[invTab]; I.Cat(invTab).RemoveAt(e.idx); if (was == e.idx) I.eq[invTab] = -1; else if (was > e.idx) I.eq[invTab]--; Items.DropItem(e.id, fx, fz, float.NaN, e.it.dur); Hero.RefreshEquipVisuals(); }
                else if (invTab == "mats") { Items.Take(e.id, 1); Items.DropItem(e.id, fx, fz); }
                else if (invTab == "food") I.food.Remove(e.food);
                else return;
                Sfx.Thunk(); invSel = Mathf.Max(0, Mathf.Min(invSel, InvEntries(invTab).Count - 1));
            }
            else if (a == "eat")
            {
                bool extra = e.food != null && (e.food.buff != null || e.food.sta > 0 || e.food.extra > 0);
                if (P.hp >= P.maxHp + G.extraHp && !extra) { Toast("Already at full health"); return; }
                if (e.food != null) Items.EatDish(e.food); else Items.EatMat(e.id); invAte = true;
                invSel = Mathf.Max(0, Mathf.Min(invSel, InvEntries(invTab).Count - 1));
            }
            else if (a == "potion") { G.paused = false; Game.DrinkPotion(); G.paused = true; }
        }
        static void DrawInventory()
        {
            Box(new Rect(0, 0, VW, VH), new Color(0, 0, 0, .6f));
            float w = Mathf.Min(1180, VW - 40), h = VH - 60, x = VW / 2 - w / 2, y = 30; Panel(new Rect(x, y, w, h), .95f);
            float tx = x + 16; for (int i = 0; i < INV_TABS.Length; i++) { var t = INV_TABS[i]; if (Button(new Rect(tx, y + 14, 150, 40), $"<color=#bfb6a0>{i + 1}</color>  {t.n}", invTab == t.id)) { invTab = t.id; invSel = 0; } tx += 156; }
            if (Button(new Rect(x + w - 56, y + 14, 40, 40), "  X")) { CloseAll(); return; }
            var list = InvEntries(invTab); string title = INV_TABS.First(t => t.id == invTab).n + (Items.MAX.ContainsKey(invTab) ? $" · {G.inv.Cat(invTab).Count}/{Items.MAX[invTab]}" : "");
            GUI.Label(new Rect(x + 24, y + 64, 500, 34), $"<b>{title}</b>", sTitle);
            // grid
            int cols = 5; float cs = 96, gx = x + 24, gyy = y + 104; int cap = invTab == "key" ? list.Count : Mathf.Max(Items.MAX.TryGetValue(invTab, out var mx) ? mx : 20, 15, Mathf.CeilToInt((list.Count + 1) / 5f) * 5);
            for (int i = 0; i < cap; i++)
            {
                var r = new Rect(gx + (i % cols) * (cs + 8), gyy + (i / cols) * (cs + 8), cs, cs); if (r.yMax > y + h - 70) break;
                var e = i < list.Count ? list[i] : null;
                bool locked = Items.MAX.ContainsKey(invTab) && i >= Items.MAX[invTab];
                Box(r, locked ? new Color(0, 0, 0, .6f) : i == invSel && e != null ? new Color(.42f, .32f, .16f, .95f) : new Color(.18f, .15f, .11f, .9f));
                if (e == null) continue;
                if (e.eq) { Box(new Rect(r.x, r.y, r.width, 3), GOLD); Box(new Rect(r.x, r.yMax - 3, r.width, 3), GOLD); }
                Ic(new Rect(r.x + 14, r.y + 10, cs - 28, cs - 28), e.key ?? e.id, e.off ? .35f : 1);
                if (e.n > 1) Shadow(new Rect(r.x, r.yMax - 28, r.width - 8, 26), e.n.ToString(), new GUIStyle(sNum) { alignment = TextAnchor.LowerRight });
                if (e.dur >= 0) { Box(new Rect(r.x + 8, r.yMax - 10, r.width - 16, 5), new Color(0, 0, 0, .6f)); Box(new Rect(r.x + 8, r.yMax - 10, (r.width - 16) * Mathf.Max(.04f, e.dur), 5), e.dur < .25f ? C(0xe0483e) : e.dur < .5f ? C(0xf0c23a) : C(0x9be36b)); }
                if (GUI.Button(r, GUIContent.none, GUIStyle.none)) { if (invSel == i) InvUse(); else { invSel = i; Sfx.Talk(); } }
            }
            // info panel
            float ix = gx + cols * (cs + 8) + 20, iw = x + w - ix - 24; var ir = new Rect(ix, y + 104, iw, h - 180); Box(ir, new Color(.12f, .1f, .08f, .9f));
            var en = list.ElementAtOrDefault(invSel);
            if (en == null) GUI.Label(new Rect(ir.x + 20, ir.y + 20, ir.width - 40, 200), invTab == "food" ? "Cook meals at a campfire or the hearthstone in Meadowrest." : invTab == "mats" ? "Pick apples, herbs and mushrooms in the wild, and collect parts from defeated foes." : "Nothing here yet.", sText);
            else
            {
                ItemDef d = en.key == null && en.food == null ? Items.ITEMS[en.id] : null;
                string nm = en.key != null ? en.name : en.food != null ? en.food.name : d.name, ds = en.key != null ? en.desc : en.food != null ? en.food.desc : d.desc;
                Ic(new Rect(ir.x + ir.width / 2 - 60, ir.y + 16, 120, 120), en.key ?? en.id);
                GUI.Label(new Rect(ir.x + 20, ir.y + 144, ir.width - 40, 34), $"<b>{nm}</b>", new GUIStyle(sTitle) { alignment = TextAnchor.MiddleCenter });
                var st = new List<string>();
                if (d != null && (d.cat == "weapons" || d.cat == "bows")) { st.Add($"Attack  <b>{Mathf.RoundToInt(d.p * 10)}</b>"); st.Add($"Durability  <b>{Mathf.CeilToInt(en.it.dur)}/{d.dur}</b>"); if (d.heavy) st.Add("<color=#e9c46a>Two-handed</color>"); if (d.fast) st.Add("<color=#e9c46a>Fast</color>"); if (d.xbow) st.Add("<color=#e9c46a>Crossbow</color>"); }
                if (d != null && d.cat == "shields") { st.Add($"Guard  <b>{d.def * 10}</b>"); st.Add($"Durability  <b>{Mathf.CeilToInt(en.it.dur)}/{d.dur}</b>"); }
                if (d != null && d.cat == "mats") { if (d.heal > 0) st.Add($"Raw  <b>+{d.heal / 4} hearts</b>"); if (d.buff != null) st.Add($"<color=#{ColorUtility.ToHtmlStringRGB(C(Items.BUFFS[d.buff].col))}>{Items.BUFFS[d.buff].name} ingredient</color>"); if (d.sell > 0) st.Add($"Sells for  <b>{d.sell}</b>"); }
                if (en.food != null) { st.Add($"Hearts  <b>{(en.food.heal >= 999 ? "Full" : "+" + en.food.heal / 4)}</b>"); if (en.food.buff != null) st.Add($"<color=#{ColorUtility.ToHtmlStringRGB(C(Items.BUFFS[en.food.buff].col))}>{Items.BUFFS[en.food.buff].name} · {en.food.dur:0}s</color>"); if (en.food.extra > 0) st.Add($"<color=#ffd23a>+{en.food.extra / 4} extra hearts</color>"); if (en.food.sta > 0) st.Add($"<color=#9be36b>+{en.food.sta:0} stamina</color>"); }
                GUI.Label(new Rect(ir.x + 24, ir.y + 184, ir.width - 48, 120), string.Join("\n", st), sText);
                GUI.Label(new Rect(ir.x + 24, ir.y + 190 + st.Count * 24, ir.width - 48, 120), ds ?? "", sSmall);
                float ay = ir.yMax - 56, bw = (ir.width - 60) / 2;
                if (IsGear(invTab)) { if (Button(new Rect(ir.x + 20, ay, bw, 40), en.eq ? "Unequip" : "<b>E</b>  Equip")) InvAction(en.eq ? "unequip" : "equip"); if (Button(new Rect(ir.x + 40 + bw, ay, bw, 40), "<b>X</b>  Drop")) InvAction("drop"); }
                else if (invTab == "mats") { if (d.heal > 0 && Button(new Rect(ir.x + 20, ay, bw, 40), "<b>E</b>  Eat")) InvAction("eat"); if (Button(new Rect(ir.x + 40 + bw, ay, bw, 40), "<b>X</b>  Drop one")) InvAction("drop"); }
                else if (invTab == "food") { if (Button(new Rect(ir.x + 20, ay, bw, 40), "<b>E</b>  Eat")) InvAction("eat"); if (Button(new Rect(ir.x + 40 + bw, ay, bw, 40), "<b>X</b>  Drop")) InvAction("drop"); }
                else if (en.key == "potion" && G.potions > 0 && Button(new Rect(ir.x + 20, ay, bw, 40), "<b>E</b>  Drink")) InvAction("potion");
            }
            // footer
            var sd = Items.EqDef("shields");
            GUI.Label(new Rect(x + 24, y + h - 50, w - 48, 30), $"Attack <b>{Mathf.RoundToInt(Items.WeaponPower() * 10)}</b>     Guard <b>{(sd != null ? sd.def * 10 : 0)}</b>     Hearts <b>{P.hp / 4:0.#}/{P.maxHp / 4:0}</b>     Stamina <b>{P.maxSta:0}</b>     Gems <b>{G.gems}</b>          <color=#bfb6a0>Q/R switch tab · arrows select · E use · X drop · Tab close</color>", sText);
        }

        // ---------- cooking ----------
        static readonly List<string> pot = new List<string>(); static Dish cookRes; static bool cooking;
        static void DrawCooking()
        {
            Box(new Rect(0, 0, VW, VH), new Color(0, 0, 0, .55f));
            float w = Mathf.Min(900, VW - 40), h = 600, x = VW / 2 - w / 2, y = VH / 2 - h / 2; Panel(new Rect(x, y, w, h), .95f);
            GUI.Label(new Rect(x + 24, y + 16, 400, 36), "<b>Cooking pot</b>", sTitle);
            if (Button(new Rect(x + w - 56, y + 14, 40, 40), "  X")) { CloseAll(); return; }
            var I = G.inv; var avail = I.mats.Where(kv => kv.Value > 0).Select(kv => kv.Key).ToList();
            int Left(string id) => Items.Mat(id) - pot.Count(p => p == id);
            GUI.Label(new Rect(x + 24, y + 60, 400, 28), "Ingredients", sText);
            if (avail.Count == 0) GUI.Label(new Rect(x + 24, y + 92, w - 48, 60), "You have no ingredients. Pick apples, herbs and mushrooms out in the wild.", sSmall);
            for (int i = 0; i < avail.Count; i++)
            {
                var id = avail[i]; var r = new Rect(x + 24 + (i % 8) * 102, y + 92 + (i / 8) * 102, 94, 94); int lft = Left(id);
                Box(r, new Color(.18f, .15f, .11f, .9f)); Ic(new Rect(r.x + 12, r.y + 8, 70, 70), id, lft <= 0 ? .3f : 1); Shadow(new Rect(r.x, r.yMax - 28, r.width - 8, 26), lft.ToString(), new GUIStyle(sNum) { alignment = TextAnchor.LowerRight });
                if (GUI.Button(r, new GUIContent("", Items.ITEMS[id].name), GUIStyle.none) && !cooking && pot.Count < 5 && lft > 0) { pot.Add(id); Sfx.Talk(); cookRes = null; }
            }
            float py = y + 320; GUI.Label(new Rect(x + 24, py - 30, 400, 28), "In the pot (click to take out)", sText);
            for (int i = 0; i < 5; i++)
            {
                var r = new Rect(x + 24 + i * 102, py, 94, 94); Box(r, new Color(.1f, .08f, .06f, .95f));
                if (i < pot.Count) { Ic(new Rect(r.x + 12, r.y + 8, 70, 70), pot[i]); if (GUI.Button(r, GUIContent.none, GUIStyle.none) && !cooking) { pot.RemoveAt(i); break; } }
            }
            GUI.Label(new Rect(x + 24, py + 104, w - 48, 30), pot.Count > 0 ? "Ingredients: " + string.Join(", ", pot.Select(id => Items.ITEMS[id].name)) : "Choose up to five ingredients.", sSmall);
            GUI.enabled = pot.Count > 0 && !cooking;
            if (Button(new Rect(x + w - 244, py + 20, 200, 54), "<b>Cook</b>")) Game.Run(DoCook());
            GUI.enabled = true;
            if (cooking) GUI.Label(new Rect(x + 24, y + h - 100, w - 48, 40), "<i>Cooking…</i>", sRich);
            else if (cookRes != null) { Ic(new Rect(x + 24, y + h - 110, 80, 80), cookRes.dubious ? "dubious" : "food"); GUI.Label(new Rect(x + 116, y + h - 110, w - 140, 34), $"<b>{cookRes.name}</b>", sTitle); GUI.Label(new Rect(x + 116, y + h - 74, w - 140, 60), cookRes.desc, sSmall); }
        }
        static IEnumerator DoCook()
        {
            if (pot.Count == 0 || cooking) yield break; cooking = true;
            var dish = Items.CookDish(new List<string>(pot)); foreach (var id in pot) Items.Take(id, 1); pot.Clear();
            for (int i = 0; i < 6; i++) { Sfx.Play("splash", .25f); yield return new WaitForSecondsRealtime(.27f); }
            G.inv.food.Add(dish); Sfx.Chest(); if (!dish.dubious) Sfx.Get(); cookRes = dish; cooking = false; Game.SaveGame();
        }

        // ---------- death / win ----------
        static void DrawOver()
        {
            Box(new Rect(0, 0, VW, VH), new Color(.12f, 0, 0, .6f));
            Shadow(new Rect(0, VH * .32f, VW, 70), "You have fallen", sBanner);
            Shadow(new Rect(0, VH * .32f + 70, VW, 30), "The Ember still flickers. Rise again.", sBannerSub);
            if (Button(new Rect(VW / 2 - 130, VH * .55f, 260, 52), "<b>   Rise again</b>")) { screen = Screen.None; Game.Run(Game.Revive()); GameInput.Lock(true); }
        }
        static void DrawWin()
        {
            Box(new Rect(0, 0, VW, VH), new Color(0, 0, 0, .55f));
            Shadow(new Rect(0, VH * .22f, VW, 70), "The Ember burns again", sBanner);
            Shadow(new Rect(0, VH * .22f + 70, VW, 30), "Warmth returns to the wilds.", sBannerSub);
            int m = Mathf.FloorToInt(G.stats["play"] / 60);
            GUI.Label(new Rect(0, VH * .42f, VW, 120), $"Time played: {(m >= 60 ? $"{m / 60}h {m % 60}m" : $"{m}m")}\nFoes defeated: {G.stats["kills"]}\nFalls: {G.stats["deaths"]}\nChests: {G.chests.Count}/{Game.CHESTS.Count} · Lanterns: {G.lanterns.Count}/15", sCenter);
            if (Button(new Rect(VW / 2 - 150, VH * .64f, 300, 52), "<b>   Keep exploring</b>")) { screen = Screen.None; G.paused = false; GameInput.Lock(true); Toast("Return to Elder Maren in Meadowrest"); }
        }
    }
}
