// Material factory. Works with URP (preferred) and the Built-in pipeline.
// Template materials in Resources/EVMats are created by the editor setup (Emberveil > Setup Project) so the
// shaders are kept in player builds; in the editor Shader.Find is enough.
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Emberveil
{
    public static class Mats
    {
        static bool? urp;
        public static bool URP
        {
            get
            {
                if (urp == null) urp = GraphicsSettings.currentRenderPipeline != null;
                return urp.Value;
            }
        }

        static Material Template(string res, params string[] shaders)
        {
            var t = Resources.Load<Material>("EVMats/" + res);
            if (t != null && t.shader != null && t.shader.isSupported) return new Material(t);
            foreach (var s in shaders)
            {
                var sh = Shader.Find(s);
                if (sh != null && sh.isSupported) return new Material(sh);
            }
            return new Material(Shader.Find("Hidden/InternalErrorShader"));
        }
        static Material NewLit() => URP ? Template("Lit", "Universal Render Pipeline/Lit", "Universal Render Pipeline/Simple Lit") : Template("LitBuiltin", "Standard");
        static Material NewUnlit() => URP ? Template("Unlit", "Universal Render Pipeline/Unlit", "Unlit/Color") : Template("UnlitBuiltin", "Unlit/Color");
        static Material NewSprite() => Template("Sprite", "Sprites/Default");

        static readonly Dictionary<long, Material> lit = new Dictionary<long, Material>();
        static long Key(Color c, int extra) => ((long)(byte)(c.r * 255) << 32) | ((long)(byte)(c.g * 255) << 24) | ((long)(byte)(c.b * 255) << 16) | ((long)(byte)(c.a * 255) << 8) | (long)(extra & 255);

        public static void SetSmooth(Material m, float smoothness)
        {
            if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", smoothness);
            if (m.HasProperty("_Glossiness")) m.SetFloat("_Glossiness", smoothness);
            if (m.HasProperty("_Metallic")) m.SetFloat("_Metallic", 0);
        }
        public static void SetColor(Material m, Color c)
        {
            if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", c);
            if (m.HasProperty("_Color")) m.SetColor("_Color", c);
        }

        /// <summary>Shared, cached lit material (rough, natural look like the browser build's REAL mode).</summary>
        public static Material Lit(Color c, float smooth = .14f)
        {
            long k = Key(c, (int)(smooth * 100));
            if (lit.TryGetValue(k, out var m) && m != null) return m;
            m = NewLit(); m.name = "ev_lit"; SetColor(m, c); SetSmooth(m, smooth);
            if (m.HasProperty("_SpecularHighlights")) m.SetFloat("_SpecularHighlights", 0);
            lit[k] = m; return m;
        }
        public static Material Lit(int hex, float smooth = .14f) => Lit(EV.Hex(hex), smooth);

        /// <summary>A unique lit material whose emission can be animated (enemy hit flash, sword glow).</summary>
        public static Material LitEmissive(Color c, Color emissive, float intensity = 0)
        {
            var m = NewLit(); m.name = "ev_lit_em"; SetColor(m, c); SetSmooth(m, .14f);
            m.EnableKeyword("_EMISSION"); m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.None;
            SetEmission(m, emissive, intensity); return m;
        }
        public static void SetEmission(Material m, Color e, float k)
        {
            if (m.HasProperty("_EmissionColor")) m.SetColor("_EmissionColor", e * k);
        }

        static readonly Dictionary<long, Material> glow = new Dictionary<long, Material>();
        /// <summary>Unlit "glowing" colour (lanterns, runes, crystals). Shared per colour unless unique.</summary>
        public static Material Glow(Color c, bool unique = false)
        {
            long k = Key(c, 1);
            if (!unique && glow.TryGetValue(k, out var m) && m != null) return m;
            m = NewUnlit(); m.name = "ev_glow"; SetColor(m, c);
            if (!unique) glow[k] = m; return m;
        }
        public static Material Glow(int hex, bool unique = false) => Glow(EV.Hex(hex), unique);

        /// <summary>Unique alpha-blended unlit material (beams, barrier, rings, particles, water foam).</summary>
        public static Material Transparent(Color c)
        {
            var m = NewSprite(); m.name = "ev_transparent"; SetColor(m, c);
            m.renderQueue = 3000; return m;
        }

        /// <summary>Lit transparent material (water, blob bodies).</summary>
        public static Material LitTransparent(Color c, float smooth = .6f)
        {
            Material m;
            if (URP)
            {
                m = Template("LitTransparent", "Universal Render Pipeline/Lit");
                m.SetFloat("_Surface", 1); m.SetFloat("_Blend", 0);
                m.SetOverrideTag("RenderType", "Transparent");
                m.SetInt("_SrcBlend", (int)BlendMode.SrcAlpha); m.SetInt("_DstBlend", (int)BlendMode.OneMinusSrcAlpha);
                if (m.HasProperty("_SrcBlendAlpha")) { m.SetInt("_SrcBlendAlpha", (int)BlendMode.One); m.SetInt("_DstBlendAlpha", (int)BlendMode.OneMinusSrcAlpha); }
                m.SetInt("_ZWrite", 0); m.EnableKeyword("_SURFACE_TYPE_TRANSPARENT"); m.renderQueue = 3000;
            }
            else
            {
                m = Template("LitBuiltinTransparent", "Standard");
                m.SetFloat("_Mode", 3); m.SetOverrideTag("RenderType", "Transparent");
                m.SetInt("_SrcBlend", (int)BlendMode.One); m.SetInt("_DstBlend", (int)BlendMode.OneMinusSrcAlpha); m.SetInt("_ZWrite", 0);
                m.DisableKeyword("_ALPHATEST_ON"); m.DisableKeyword("_ALPHABLEND_ON"); m.EnableKeyword("_ALPHAPREMULTIPLY_ON"); m.renderQueue = 3000;
            }
            m.name = "ev_lit_transparent"; SetColor(m, c); SetSmooth(m, smooth); return m;
        }

        public static Material Textured(Texture2D tex, float smooth = .05f)
        {
            var m = NewLit(); m.name = "ev_tex"; SetColor(m, Color.white); SetSmooth(m, smooth);
            if (m.HasProperty("_BaseMap")) m.SetTexture("_BaseMap", tex);
            if (m.HasProperty("_MainTex")) m.SetTexture("_MainTex", tex);
            return m;
        }
    }
}
