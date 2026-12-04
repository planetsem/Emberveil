// Emberveil (Unity port) - shared math, noise, seeded random and colour helpers.
// The whole game simulation runs in the original game's coordinate space ("JS space").
// Presentation goes through a mirror root (scale -1 on X) so the world looks exactly like the browser version.
using System;
using System.Collections.Generic;
using UnityEngine;

namespace Emberveil
{
    public static class EV
    {
        public const float TAU = Mathf.PI * 2f;
        public const float PI = Mathf.PI;

        public static float Clamp(float v, float a, float b) => v < a ? a : v > b ? b : v;
        public static float Lerp(float a, float b, float t) => a + (b - a) * t;
        public static float Smooth(float e0, float e1, float x)
        {
            float t = Clamp((x - e0) / (e1 - e0), 0f, 1f);
            return t * t * (3f - 2f * t);
        }
        public static float AngDiff(float a, float b)
        {
            float d = (b - a) % TAU;
            if (d > PI) d -= TAU;
            if (d < -PI) d += TAU;
            return d;
        }
        public static float Hypot(float a, float b) => Mathf.Sqrt(a * a + b * b);
        public static float Hypot(float a, float b, float c) => Mathf.Sqrt(a * a + b * b + c * c);
        public static float Damp(float rate, float dt) => 1f - Mathf.Exp(-rate * dt);

        static readonly System.Random rng = new System.Random();
        public static float Rand(float a, float b) => a + (float)rng.NextDouble() * (b - a);
        public static int RandI(int a, int b) => Mathf.FloorToInt(Rand(a, b + 1));
        public static float Rnd() => (float)rng.NextDouble();

        // --- deterministic hash / noise, identical to the browser build ---
        public static float Hash2(int x, int y)
        {
            unchecked
            {
                uint h = (uint)x * 374761393u + (uint)y * 668265263u;
                h = (h ^ (h >> 13)) * 1274126177u;
                h ^= h >> 16;
                return (float)(h / 4294967296.0);
            }
        }
        public static int Round(float v) => (int)Math.Floor(v + 0.5);
        public static float VNoise(float x, float y)
        {
            int xi = Mathf.FloorToInt(x), yi = Mathf.FloorToInt(y);
            float xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
            float a = Hash2(xi, yi), b = Hash2(xi + 1, yi), c = Hash2(xi, yi + 1), d = Hash2(xi + 1, yi + 1);
            return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
        }
        public static float Fbm(float x, float y, int o = 5)
        {
            float s = 0, a = .5f, f = 1, n = 0;
            for (int i = 0; i < o; i++) { s += a * VNoise(x * f + i * 17.3f, y * f - i * 9.1f); n += a; f *= 2.03f; a *= .5f; }
            return s / n;
        }
        public static float Ridge(float x, float y, int o = 4)
        {
            float s = 0, a = .5f, f = 1, n = 0;
            for (int i = 0; i < o; i++) { s += a * (1 - Mathf.Abs(VNoise(x * f + i * 31.7f, y * f + i * 5.3f) * 2 - 1)); n += a; f *= 2.1f; a *= .5f; }
            return s / n;
        }

        // seeded random (Park-Miller), same sequence as the browser build
        public static long seedN = 1;
        public static float SRand() { seedN = (seedN * 16807) % 2147483647; return (seedN - 1) / 2147483646f; }
        public static float SR(float a, float b) => a + SRand() * (b - a);

        public static Color Hex(int hex) => new Color(((hex >> 16) & 255) / 255f, ((hex >> 8) & 255) / 255f, (hex & 255) / 255f, 1f);
        public static Color Hex(int hex, float a) { var c = Hex(hex); c.a = a; return c; }
        public static Color OffsetHSL(Color c, float dh, float ds, float dl)
        {
            Color.RGBToHSV(c, out float h, out float s, out float v);
            h = Mathf.Repeat(h + dh, 1f); s = Mathf.Clamp01(s + ds); v = Mathf.Clamp01(v + dl);
            return Color.HSVToRGB(h, s, v);
        }

        // three.js style Euler (order XYZ) -> quaternion. Rotation matrices about the same axis are numerically
        // identical in both engines, so values from the original code can be used as they are (in JS space).
        public static Quaternion EulerXYZ(float x, float y, float z)
        {
            return Quaternion.AngleAxis(x * Mathf.Rad2Deg, Vector3.right) * Quaternion.AngleAxis(y * Mathf.Rad2Deg, Vector3.up) * Quaternion.AngleAxis(z * Mathf.Rad2Deg, Vector3.forward);
        }
        public static Quaternion EulerYXZ(float x, float y, float z)
        {
            return Quaternion.AngleAxis(y * Mathf.Rad2Deg, Vector3.up) * Quaternion.AngleAxis(x * Mathf.Rad2Deg, Vector3.right) * Quaternion.AngleAxis(z * Mathf.Rad2Deg, Vector3.forward);
        }
        public static Quaternion Yaw(float y) => Quaternion.AngleAxis(y * Mathf.Rad2Deg, Vector3.up);

        // JS space <-> Unity world
        public static Vector3 ToWorld(Vector3 js) => new Vector3(-js.x, js.y, js.z);
        public static Vector3 ToWorld(float x, float y, float z) => new Vector3(-x, y, z);
        public static Vector3 ToJS(Vector3 w) => new Vector3(-w.x, w.y, w.z);
    }

    /// <summary>Tiny JSON reader/writer for the save file (Dictionary/List/string/double/bool/null).</summary>
    public static class Json
    {
        public static string Write(object o) { var sb = new System.Text.StringBuilder(); W(sb, o); return sb.ToString(); }
        static void W(System.Text.StringBuilder sb, object o)
        {
            switch (o)
            {
                case null: sb.Append("null"); break;
                case string s:
                    sb.Append('"');
                    foreach (char c in s)
                    {
                        if (c == '"') sb.Append("\\\""); else if (c == '\\') sb.Append("\\\\"); else if (c == '\n') sb.Append("\\n");
                        else if (c < 32) sb.Append("\\u").Append(((int)c).ToString("x4")); else sb.Append(c);
                    }
                    sb.Append('"'); break;
                case bool b: sb.Append(b ? "true" : "false"); break;
                case System.Collections.IDictionary d:
                    sb.Append('{'); bool first = true;
                    foreach (System.Collections.DictionaryEntry e in d) { if (!first) sb.Append(','); first = false; W(sb, e.Key.ToString()); sb.Append(':'); W(sb, e.Value); }
                    sb.Append('}'); break;
                case System.Collections.IEnumerable l:
                    sb.Append('['); bool f2 = true;
                    foreach (var x in l) { if (!f2) sb.Append(','); f2 = false; W(sb, x); }
                    sb.Append(']'); break;
                case float f: sb.Append(f.ToString("R", System.Globalization.CultureInfo.InvariantCulture)); break;
                case double db: sb.Append(db.ToString("R", System.Globalization.CultureInfo.InvariantCulture)); break;
                default: sb.Append(Convert.ToString(o, System.Globalization.CultureInfo.InvariantCulture)); break;
            }
        }
        public static object Read(string s) { int i = 0; try { return R(s, ref i); } catch { return null; } }
        static void Ws(string s, ref int i) { while (i < s.Length && char.IsWhiteSpace(s[i])) i++; }
        static object R(string s, ref int i)
        {
            Ws(s, ref i); char c = s[i];
            if (c == '{')
            {
                var d = new Dictionary<string, object>(); i++; Ws(s, ref i);
                if (s[i] == '}') { i++; return d; }
                while (true) { Ws(s, ref i); string k = (string)R(s, ref i); Ws(s, ref i); i++; d[k] = R(s, ref i); Ws(s, ref i); if (s[i] == ',') { i++; continue; } i++; return d; }
            }
            if (c == '[')
            {
                var l = new List<object>(); i++; Ws(s, ref i);
                if (s[i] == ']') { i++; return l; }
                while (true) { l.Add(R(s, ref i)); Ws(s, ref i); if (s[i] == ',') { i++; continue; } i++; return l; }
            }
            if (c == '"')
            {
                var sb = new System.Text.StringBuilder(); i++;
                while (s[i] != '"')
                {
                    if (s[i] == '\\')
                    {
                        i++; char e = s[i];
                        if (e == 'n') sb.Append('\n'); else if (e == 't') sb.Append('\t'); else if (e == 'u') { sb.Append((char)Convert.ToInt32(s.Substring(i + 1, 4), 16)); i += 4; } else sb.Append(e);
                    }
                    else sb.Append(s[i]);
                    i++;
                }
                i++; return sb.ToString();
            }
            if (s.Substring(i).StartsWith("true")) { i += 4; return true; }
            if (s.Substring(i).StartsWith("false")) { i += 5; return false; }
            if (s.Substring(i).StartsWith("null")) { i += 4; return null; }
            int j = i; while (j < s.Length && "+-0123456789.eE".IndexOf(s[j]) >= 0) j++;
            double v = double.Parse(s.Substring(i, j - i), System.Globalization.CultureInfo.InvariantCulture); i = j; return v;
        }
        // typed helpers
        public static float F(object o, float d = 0) => o == null ? d : Convert.ToSingle(o, System.Globalization.CultureInfo.InvariantCulture);
        public static int I(object o, int d = 0) => o == null ? d : Convert.ToInt32(o, System.Globalization.CultureInfo.InvariantCulture);
        public static bool B(object o) => o is bool b ? b : o != null && !(o is double dd && dd == 0);
        public static Dictionary<string, object> D(object o) => o as Dictionary<string, object> ?? new Dictionary<string, object>();
        public static object Get(Dictionary<string, object> d, string k) => d != null && d.TryGetValue(k, out var v) ? v : null;
    }
}
