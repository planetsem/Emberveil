// FX: particles, hit sparks, motes, falling leaves, rain, spin ring, sword trail, warp beam, shock wave.
// Everything lives in JS space under WorldView.JSRoot. Particles and sparks are camera-facing quads
// rebuilt into one dynamic vertex-coloured mesh every frame (one draw call).
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Emberveil
{
    /// <summary>Helpers to build hierarchies of procedural parts in JS space, like the three.js groups.</summary>
    public static class Rig
    {
        public static Transform Group(Transform parent, float x = 0, float y = 0, float z = 0, string name = "g")
        {
            var t = new GameObject(name).transform; t.SetParent(parent, false); t.localPosition = new Vector3(x, y, z); return t;
        }
        public static Transform Part(Transform parent, Mesh mesh, Material mat, float x = 0, float y = 0, float z = 0, bool shadow = true)
        {
            var go = new GameObject(mesh.name); go.transform.SetParent(parent, false); go.transform.localPosition = new Vector3(x, y, z);
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            var r = go.AddComponent<MeshRenderer>(); r.sharedMaterial = mat; r.shadowCastingMode = shadow ? ShadowCastingMode.On : ShadowCastingMode.Off;
            return go.transform;
        }
        public static Transform Part(Transform parent, string key, System.Func<Geo> geo, Material mat, float x = 0, float y = 0, float z = 0, bool shadow = true)
            => Part(parent, MeshKit.Cached(key, geo), mat, x, y, z, shadow);
        public static void Rot(Transform t, float x, float y, float z) => t.localRotation = EV.EulerXYZ(x, y, z);
        public static void RotYXZ(Transform t, float x, float y, float z) => t.localRotation = EV.EulerYXZ(x, y, z);
        public static void Scale(Transform t, float s) => t.localScale = new Vector3(s, s, s);
        public static void Scale(Transform t, float x, float y, float z) => t.localScale = new Vector3(x, y, z);

        // cached primitive meshes with the same parameters three.js used
        public static Mesh Cyl(float rt, float rb, float h, int seg) => MeshKit.Cached($"cyl{rt}_{rb}_{h}_{seg}", () => MeshKit.Cyl(rt, rb, h, seg));
        public static Mesh Sph(float r, int ws = 12, int hs = 10) => MeshKit.Cached($"sph{r}_{ws}_{hs}", () => MeshKit.Sphere(r, ws, hs));
        public static Mesh Box(float w, float h, float d) => MeshKit.Cached($"box{w}_{h}_{d}", () => MeshKit.Box(w, h, d));
        public static Mesh Cone(float r, float h, int seg) => MeshKit.Cached($"cone{r}_{h}_{seg}", () => MeshKit.Cone(r, h, seg));
        public static Mesh Torus(float R, float tube, int rs, int ts) => MeshKit.Cached($"tor{R}_{tube}_{rs}_{ts}", () => MeshKit.Torus(R, tube, rs, ts));

        public static void SetLayerShadows(Transform root, bool cast)
        {
            foreach (var r in root.GetComponentsInChildren<Renderer>(true)) r.shadowCastingMode = cast ? ShadowCastingMode.On : ShadowCastingMode.Off;
        }
    }

    public static class Fx
    {
        class Part { public float x, y, z, vx, vy, vz, life, max, size, grav = 9, drag = 1.5f; public Color col; public bool shrink = true; }
        const int N = 700;
        static readonly Part[] parts = new Part[N]; static int next;
        class Spark { public Vector3 p; public Color c; public float t, size, rot; }
        static readonly Spark[] sparks = new Spark[12]; static int sparkI;

        static Mesh dyn; static readonly List<Vector3> V = new List<Vector3>(); static readonly List<Color> C = new List<Color>(); static readonly List<Vector2> UV = new List<Vector2>(); static readonly List<int> T = new List<int>();
        static Material dotMat, lineMat;
        static Transform root;
        static Mesh trailMesh; static readonly List<Vector3[]> trailPts = new List<Vector3[]>(); static readonly List<bool> trailOn = new List<bool>();
        static Transform spinRing, warpBeam, warpRing, waveRing; static Material spinMat, warpMat, warpRingMat, waveMat;
        static Mesh rainMesh; static Transform rainT; static Vector3[] rainV; static Material rainMat;

        public static Texture2D softTex;
        static Texture2D MakeSoft()
        {
            const int S = 64; var t = new Texture2D(S, S, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
            var px = new Color32[S * S];
            for (int y = 0; y < S; y++) for (int x = 0; x < S; x++)
                {
                    float d = EV.Hypot(x + .5f - S / 2f, y + .5f - S / 2f) / (S / 2f);
                    float a = d < .35f ? 1 : Mathf.Clamp01(1 - (d - .35f) / .65f); a *= a;
                    px[y * S + x] = new Color32(255, 255, 255, (byte)(a * 255));
                }
            t.SetPixels32(px); t.Apply(); return t;
        }

        public static void Init(Transform jsRoot)
        {
            root = jsRoot;
            for (int i = 0; i < N; i++) parts[i] = new Part();
            for (int i = 0; i < sparks.Length; i++) sparks[i] = new Spark();
            softTex = MakeSoft();
            dotMat = Mats.Transparent(Color.white); dotMat.mainTexture = softTex; if (dotMat.HasProperty("_BaseMap")) dotMat.SetTexture("_BaseMap", softTex);
            dyn = new Mesh { name = "fx" }; dyn.MarkDynamic(); dyn.bounds = new Bounds(Vector3.zero, Vector3.one * 5000);
            Rig.Part(jsRoot, dyn, dotMat, 0, 0, 0, false).name = "Particles";
            lineMat = Mats.Transparent(Color.white);
            trailMesh = new Mesh { name = "trail" }; trailMesh.MarkDynamic();
            Rig.Part(jsRoot, trailMesh, lineMat, 0, 0, 0, false).name = "SwordTrail";

            var ring = MeshKit.Cached("fxring", () => MeshKit.DoubleSided(MeshKit.Ring(.8f, 1, 48)));
            spinMat = Mats.Transparent(EV.Hex(0xbfe8ff)); spinRing = Rig.Part(jsRoot, ring, spinMat, 0, 0, 0, false); Rig.Rot(spinRing, -Mathf.PI / 2, 0, 0); spinRing.gameObject.SetActive(false);
            warpRingMat = Mats.Transparent(EV.Hex(0xbff2ff)); warpRing = Rig.Part(jsRoot, MeshKit.Cached("fxring2", () => MeshKit.DoubleSided(MeshKit.Ring(.6f, 1, 48))), warpRingMat, 0, 0, 0, false); Rig.Rot(warpRing, -Mathf.PI / 2, 0, 0); warpRing.gameObject.SetActive(false);
            warpMat = Mats.Transparent(EV.Hex(0x9fe8ff, .5f));
            warpBeam = Rig.Part(jsRoot, MeshKit.Cached("warpbeam", () => MeshKit.DoubleSided(MeshKit.Cyl(1.1f, 1.4f, 34, 32, true).Translated(0, 17, 0))), warpMat, 0, 0, 0, false); warpBeam.gameObject.SetActive(false);
            waveMat = Mats.Transparent(EV.Hex(0xff8a3a, .9f));
            waveRing = Rig.Part(jsRoot, MeshKit.Cached("wave", () => MeshKit.Torus(1, .25f, 6, 48)), waveMat, 0, 0, 0, false); Rig.Rot(waveRing, Mathf.PI / 2, 0, 0); waveRing.gameObject.SetActive(false);

            // rain: line segments around the camera
            const int RN = 2200; rainV = new Vector3[RN * 2]; var idx = new int[RN * 2];
            for (int i = 0; i < RN; i++) { float x = EV.Rand(-40, 40), y = EV.Rand(0, 30), z = EV.Rand(-40, 40); rainV[i * 2] = new Vector3(x, y, z); rainV[i * 2 + 1] = new Vector3(x + .05f, y - .9f, z + .05f); idx[i * 2] = i * 2; idx[i * 2 + 1] = i * 2 + 1; }
            rainMesh = new Mesh { name = "rain" }; rainMesh.MarkDynamic(); rainMesh.vertices = rainV; rainMesh.SetIndices(idx, MeshTopology.Lines, 0); rainMesh.bounds = new Bounds(new Vector3(0, 15, 0), new Vector3(90, 40, 90));
            rainMat = Mats.Transparent(EV.Hex(0xbfd6ea, 0)); rainT = Rig.Part(jsRoot, rainMesh, rainMat, 0, 0, 0, false); rainT.gameObject.SetActive(false);

            for (int i = 0; i < MOTE_N; i++) motes[i] = new Vector4(EV.Rand(-25, 25), EV.Rand(.5f, 4), EV.Rand(-25, 25), EV.Rnd() * 100);
            for (int i = 0; i < LEAF_N; i++) leaves[i] = new Leaf { x = EV.Rand(-20, 20), y = EV.Rand(0, 12), z = EV.Rand(-20, 20), s = EV.Rand(0, 9), sp = EV.Rand(.6f, 1.2f) };
        }

        public static void Spawn(float x, float y, float z, float vx, float vy, float vz, float life, float size, Color col, float grav = 9, float drag = 1.5f, bool shrink = true)
        {
            var p = parts[next]; next = (next + 1) % N;
            p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.max = life; p.size = size; p.col = col; p.grav = grav; p.drag = drag; p.shrink = shrink;
        }
        public static void Burst(float x, float y, float z, Color col, int n = 8, float sp = 4, float size = .1f, float grav = 9, float lifeK = 1, float up = 0)
        {
            for (int i = 0; i < n; i++)
            {
                float a = EV.Rnd() * EV.TAU, u = EV.Rnd() * 2 - 1, r = Mathf.Sqrt(1 - u * u), s = sp * (.4f + EV.Rnd() * .6f);
                Spawn(x, y, z, Mathf.Cos(a) * r * s, Mathf.Abs(u) * s + up, Mathf.Sin(a) * r * s, EV.Rand(.35f, .75f) * lifeK, size * EV.Rand(.7f, 1.3f), col, grav);
            }
        }
        public static void Burst(float x, float y, float z, int hex, int n = 8, float sp = 4, float size = .1f, float grav = 9, float lifeK = 1, float up = 0) => Burst(x, y, z, EV.Hex(hex), n, sp, size, grav, lifeK, up);
        public static void HitSpark(float x, float y, float z, int hex = 0xffffff, float size = 1.6f)
        {
            var k = sparks[sparkI++ % sparks.Length]; k.p = new Vector3(x, y, z); k.c = EV.Hex(hex); k.rot = EV.Rnd() * EV.TAU; k.size = size; k.t = .18f;
        }

        static float spinT;
        public static void SpinFx() { spinT = .35f; spinRing.gameObject.SetActive(true); }

        // ---------- warp ----------
        static float warpT, warpDur; static string warpMode = ""; static Vector3 warpP;
        public static void Warp(string mode, float x, float y, float z, int col = 0x9fe8ff)
        {
            warpT = 0; warpDur = mode == "out" ? 1.1f : 1.3f; warpMode = mode; warpP = new Vector3(x, y, z);
            Mats.SetColor(warpMat, EV.Hex(col, .5f)); Mats.SetColor(warpRingMat, EV.Hex(col));
            warpBeam.localPosition = warpP; warpRing.localPosition = warpP + Vector3.up * .08f;
            warpBeam.gameObject.SetActive(true); warpRing.gameObject.SetActive(true);
            Sfx.Play("open");
            for (int i = 0; i < 40; i++) { float a = EV.Rand(0, EV.TAU), r = EV.Rand(.2f, 1.6f); Spawn(x + Mathf.Cos(a) * r, y + EV.Rand(0, 2), z + Mathf.Sin(a) * r, -Mathf.Sin(a) * 1.5f, EV.Rand(4, 11), Mathf.Cos(a) * 1.5f, EV.Rand(.6f, 1.2f), EV.Rand(.05f, .11f), EV.Hex(col), 0); }
        }
        static void UpdateWarp(float dt)
        {
            if (!warpBeam.gameObject.activeSelf) return;
            warpT += dt; float k = warpT / warpDur;
            float a = Mathf.Max(0, Mathf.Sin(Mathf.Min(1, k) * Mathf.PI));
            var c = warpMat.HasProperty("_BaseColor") ? warpMat.GetColor("_BaseColor") : warpMat.color; c.a = a * .55f; Mats.SetColor(warpMat, c);
            float w = warpMode == "out" ? 1 + k * .2f - Mathf.Max(0, k - .6f) * 2 : 1.6f - k * .6f; warpBeam.localScale = new Vector3(Mathf.Max(.05f, w), 1, Mathf.Max(.05f, w));
            Rig.Scale(warpRing, .5f + k * 4); var rc = warpRingMat.color; rc.a = Mathf.Max(0, 1 - k); Mats.SetColor(warpRingMat, rc);
            if (EV.Rnd() < .6f) Spawn(warpP.x + EV.Rand(-.8f, .8f), warpP.y + EV.Rand(0, 3), warpP.z + EV.Rand(-.8f, .8f), 0, EV.Rand(3, 7), 0, .7f, .06f, Color.white, 0);
            if (k >= 1) { warpBeam.gameObject.SetActive(false); warpRing.gameObject.SetActive(false); }
        }

        // ---------- shock wave (boss slam) ----------
        public static void Wave(bool on, float x = 0, float y = 0, float z = 0, float r = 1)
        {
            waveRing.gameObject.SetActive(on); if (!on) return;
            waveRing.localPosition = new Vector3(x, y, z); waveRing.localScale = new Vector3(r, r, 1);
            var c = EV.Hex(0xff8a3a, Mathf.Max(0, 1 - r / 26)); Mats.SetColor(waveMat, c);
        }

        // ---------- sword trail ----------
        public static void TrailPush(Vector3 a, Vector3 b, bool on)
        {
            trailPts.Insert(0, new[] { a, b }); trailOn.Insert(0, on);
            if (trailPts.Count > 14) { trailPts.RemoveAt(14); trailOn.RemoveAt(14); }
        }
        static void BuildTrail()
        {
            const int TN = 14; var v = new List<Vector3>(); var c = new List<Color>(); var uv = new List<Vector2>(); var t = new List<int>();
            bool any = false; for (int i = 0; i < trailOn.Count; i++) any |= trailOn[i];
            if (any && trailPts.Count > 1)
            {
                var col = EV.Hex(0xfff2d0);
                for (int i = 0; i < trailPts.Count; i++)
                {
                    float a = trailOn[i] ? (1 - i / (float)TN) * .75f : 0;
                    v.Add(trailPts[i][0]); v.Add(trailPts[i][1]); c.Add(new Color(col.r, col.g, col.b, a * .2f)); c.Add(new Color(col.r, col.g, col.b, a)); uv.Add(new Vector2(.5f, .5f)); uv.Add(new Vector2(.5f, .5f));
                    if (i > 0) { int o = (i - 1) * 2; t.AddRange(new[] { o, o + 1, o + 2, o + 1, o + 3, o + 2, o, o + 2, o + 1, o + 1, o + 2, o + 3 }); }
                }
            }
            trailMesh.Clear(); trailMesh.SetVertices(v); trailMesh.SetColors(c); trailMesh.SetUVs(0, uv); trailMesh.SetTriangles(t, 0);
            trailMesh.bounds = new Bounds(v.Count > 0 ? v[0] : Vector3.zero, Vector3.one * 20);
        }

        // ---------- ambient motes and leaves ----------
        const int MOTE_N = 90, LEAF_N = 60;
        static readonly Vector4[] motes = new Vector4[MOTE_N];
        class Leaf { public float x, y, z, s, sp; }
        static readonly Leaf[] leaves = new Leaf[LEAF_N];
        static readonly Color[] leafCols = { EV.Hex(0x8ab34a), EV.Hex(0xc9a23a), EV.Hex(0xd0703a), EV.Hex(0x6f9a3c) };
        static float moteNight, leafK;

        // ---------- weather ----------
        public static float rain, rainTarget, rainNext = 300;
        public static float UpdateWeather(float dt, Vector3 camJS, Vector3 heroJS, bool rainAllowed = true)
        {
            rainNext -= dt; if (rainNext < 0) { rainTarget = EV.Rnd() < .3f ? 1 : 0; rainNext = rainTarget > 0 ? EV.Rand(120, 240) : EV.Rand(240, 520); }
            rain = EV.Lerp(rain, rainAllowed ? rainTarget : 0, EV.Damp(.15f, dt));
            bool vis = rain > .03f; rainT.gameObject.SetActive(vis);
            if (vis)
            {
                Mats.SetColor(rainMat, EV.Hex(0xbfd6ea, rain * .45f));
                rainT.localPosition = new Vector3(camJS.x, camJS.y - 12, camJS.z);
                float sp = 28 * dt;
                for (int i = 0; i < rainV.Length; i += 2) { float y = rainV[i].y - sp; if (y < 0) y += 30; rainV[i].y = y; rainV[i + 1].y = y - .9f; }
                rainMesh.vertices = rainV;
                if (EV.Rnd() < rain * dt * 30) { float x = heroJS.x + EV.Rand(-8, 8), z = heroJS.z + EV.Rand(-8, 8); Spawn(x, World.GroundH(x, z) + .05f, z, 0, 1.2f, 0, .2f, .05f, EV.Hex(0xdfefff), 9); }
            }
            return rain;
        }

        // ---------- per-frame build ----------
        public static void Update(float dt, float time, Camera cam, Vector3 heroJS, float dayK)
        {
            V.Clear(); C.Clear(); UV.Clear(); T.Clear();
            Vector3 right = EV.ToJS(cam.transform.right), up = EV.ToJS(cam.transform.up);
            // particles
            for (int i = 0; i < N; i++)
            {
                var p = parts[i]; if (p.life <= 0) continue;
                p.life -= dt; p.vy -= p.grav * dt; float d = Mathf.Exp(-p.drag * dt); p.vx *= d; p.vz *= d; if (p.grav == 0) p.vy *= d;
                p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
                float s = p.size * (p.shrink ? Mathf.Max(0, p.life / p.max) : 1) * 1.6f;
                Quad(new Vector3(p.x, p.y, p.z), right, up, s, p.col);
            }
            // sparks
            foreach (var k in sparks)
            {
                if (k.t <= 0) continue; k.t -= dt; float f = Mathf.Max(0, k.t / .18f);
                float s = k.size * (1.4f - f * .6f); var c = k.c; c.a = f;
                float cr = Mathf.Cos(k.rot), sr = Mathf.Sin(k.rot); Vector3 r2 = right * cr + up * sr, u2 = up * cr - right * sr;
                Quad(k.p, r2, u2, s, c);
                Quad(k.p, r2, u2, s * .45f, new Color(1, 1, 1, f));
            }
            // motes
            moteNight = EV.Lerp(moteNight, dayK < .4f ? 1 : 0, EV.Damp(1, dt));
            bool inVillage = EV.Hypot(heroJS.x - World.VILLAGE.x, heroJS.z - World.VILLAGE.y) < 60;
            if (!inVillage || moteNight > .5f)
            {
                Color mc = moteNight > .5f ? EV.Hex(0xd8ff7a) : EV.Hex(0xfff4d0); mc.a = moteNight * .95f + (1 - moteNight) * .35f; float ms = moteNight > .5f ? .32f : .12f;
                for (int i = 0; i < MOTE_N; i++)
                {
                    var m = motes[i]; float s = m.w;
                    m.x += Mathf.Sin(time * .7f + s) * dt * .6f; m.z += Mathf.Cos(time * .6f + s * 1.3f) * dt * .6f; m.y += Mathf.Sin(time * 1.3f + s * 2) * dt * .3f;
                    if (m.x - heroJS.x > 26) m.x -= 52; if (heroJS.x - m.x > 26) m.x += 52; if (m.z - heroJS.z > 26) m.z -= 52; if (heroJS.z - m.z > 26) m.z += 52;
                    float g = World.GroundH(m.x, m.z); m.y = EV.Clamp(m.y, g + .4f, g + 4.5f); motes[i] = m;
                    Quad(new Vector3(m.x, m.y, m.z), right, up, ms, mc);
                }
            }
            // leaves
            bool forest = World.TypeAt(heroJS.x, heroJS.z) == 6 || World.ForestD(heroJS.x, heroJS.z) > .5f || World.RegionAt(heroJS.x, heroJS.z).id == "hills";
            leafK = EV.Lerp(leafK, forest ? 1 : 0, EV.Damp(.7f, dt));
            if (leafK > .02f)
                for (int i = 0; i < LEAF_N * leafK; i++)
                {
                    var L = leaves[i]; L.s += dt * L.sp; L.y -= dt * .9f * L.sp; L.x += Mathf.Sin(L.s) * dt * 1.2f + dt * .5f; L.z += Mathf.Cos(L.s * .8f) * dt * .8f;
                    if (L.y < -1 || Mathf.Abs(L.x) > 22 || Mathf.Abs(L.z) > 22) { L.x = EV.Rand(-20, 20); L.z = EV.Rand(-20, 20); L.y = EV.Rand(6, 12); }
                    var q = EV.EulerXYZ(L.s * 2, L.s, L.s * 1.5f); float lx = heroJS.x + L.x, lz = heroJS.z + L.z;
                    Quad(new Vector3(lx, World.GroundH(lx, lz) + L.y, lz), q * Vector3.right * .7f, q * Vector3.forward * .45f, .22f, leafCols[i % 4], false);
                }
            dyn.Clear(); dyn.SetVertices(V); dyn.SetColors(C); dyn.SetUVs(0, UV); dyn.SetTriangles(T, 0); dyn.bounds = new Bounds(heroJS, Vector3.one * 4000);

            if (spinT > 0) { spinT -= dt; float k = 1 - spinT / .35f; spinRing.localPosition = heroJS + Vector3.up * .3f; Rig.Scale(spinRing, .5f + k * 3.6f); Mats.SetColor(spinMat, EV.Hex(0xbfe8ff, 1 - k)); if (spinT <= 0) spinRing.gameObject.SetActive(false); }
            UpdateWarp(dt);
            BuildTrail();
        }
        static void Quad(Vector3 c, Vector3 r, Vector3 u, float s, Color col, bool soft = true)
        {
            int o = V.Count; float h = s * .5f;
            V.Add(c - r * h - u * h); V.Add(c + r * h - u * h); V.Add(c + r * h + u * h); V.Add(c - r * h + u * h);
            C.Add(col); C.Add(col); C.Add(col); C.Add(col);
            if (soft) { UV.Add(new Vector2(0, 0)); UV.Add(new Vector2(1, 0)); UV.Add(new Vector2(1, 1)); UV.Add(new Vector2(0, 1)); }
            else { var m = new Vector2(.5f, .5f); UV.Add(m); UV.Add(m); UV.Add(m); UV.Add(m); }
            T.Add(o); T.Add(o + 1); T.Add(o + 2); T.Add(o); T.Add(o + 2); T.Add(o + 3);
        }
    }
}
