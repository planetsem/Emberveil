// WORLD VIEW: Unity Terrain painted with the original ground colours, water, sky and lights,
// instanced low-poly trees, rocks and bushes, wind grass near the player, and the painted map texture.
using System.Collections.Generic;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.Rendering;

namespace Emberveil
{
    public static class WorldView
    {
        public static Transform JSRoot;      // mirror root: children use the original coordinates
        public static Terrain terrain;
        public static Light sun, fill;
        public static Material skyMat;
        public static Texture2D mapTex;
        public static float viewDist = 600;

        public static void Build(Transform jsRoot)
        {
            JSRoot = jsRoot;
            BuildTerrain();
            BuildWater();
            BuildLights();
            BuildTrees();
            World.SB.Build(jsRoot, "Static", true);
            BuildMap();
        }

        // ---------- terrain ----------
        static void BuildTerrain()
        {
            const int N = World.GN; float minH = -30, maxH = 160;
            var td = new TerrainData { heightmapResolution = N };
            td.size = new Vector3(World.WS, maxH - minH, World.WS);
            var h = new float[N, N];
            for (int iz = 0; iz < N; iz++) for (int ix = 0; ix < N; ix++)
                    h[iz, ix] = Mathf.Clamp01((World.HG[iz * N + (N - 1 - ix)] - minH) / (maxH - minH));
            td.SetHeights(0, 0, h);

            const int T = 1024; var cols = new Color32[T * T];
            Parallel.For(0, T, j =>
            {
                for (int i = 0; i < T; i++)
                {
                    float ux = -World.HALF + (i + .5f) / T * World.WS, z = -World.HALF + (j + .5f) / T * World.WS, x = -ux;
                    float gh = World.GroundH(x, z); var n = World.GroundN(x, z);
                    Color c = World.GroundColor(x, z, gh, n.y);
                    // the detail the browser build added in its terrain shader
                    float n1 = EV.Fbm(x * .09f, z * .09f, 4), n2 = EV.VNoise(x * .9f + n1 * 3, z * .9f + n1 * 3), n3 = EV.VNoise(x * .35f + n1, z * 1.6f + n1);
                    float slope = 1 - n.y;
                    c *= .86f + n1 * .2f + n2 * .08f;
                    c = Color.Lerp(c, new Color(c.r * 1.08f, c.g * 1.06f, c.b * .86f), EV.Smooth(.55f, .8f, n3) * .5f * (1 - slope));
                    c *= 1 - EV.Smooth(.25f, .6f, slope) * .2f;
                    c.a = 1; cols[j * T + i] = c;
                }
            });
            var tex = new Texture2D(T, T, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Clamp, name = "GroundColour", anisoLevel = 4 };
            tex.SetPixels32(cols); tex.Apply(true);
            var layer = new TerrainLayer { diffuseTexture = tex, tileSize = new Vector2(World.WS, World.WS), tileOffset = Vector2.zero, smoothness = 0, metallic = 0 };
            td.terrainLayers = new[] { layer };
            var go = Terrain.CreateTerrainGameObject(td); go.name = "Terrain";
            go.transform.position = new Vector3(-World.HALF, minH, -World.HALF);
            terrain = go.GetComponent<Terrain>();
            terrain.heightmapPixelError = 3; terrain.basemapDistance = 2000; terrain.drawInstanced = true;
            var tc = go.GetComponent<TerrainCollider>(); if (tc) Object.Destroy(tc);
        }

        // ---------- water ----------
        public static Material waterMat;
        static void BuildWater()
        {
            var g = new Geo(); var up = Vector3.up; float S = 2600;
            int a = g.Vert(new Vector3(-S, 0, -S), up), b = g.Vert(new Vector3(S, 0, -S), up), c = g.Vert(new Vector3(S, 0, S), up), d = g.Vert(new Vector3(-S, 0, S), up);
            g.Tri(a, b, c); g.Tri(a, c, d);
            var go = new GameObject("Water"); go.transform.position = new Vector3(0, World.SEA, 0);
            go.AddComponent<MeshFilter>().sharedMesh = g.ToMesh("water");
            var mr = go.AddComponent<MeshRenderer>(); waterMat = Mats.LitTransparent(new Color(.16f, .52f, .6f, .72f), .92f); mr.sharedMaterial = waterMat;
            mr.shadowCastingMode = ShadowCastingMode.Off;
        }

        // ---------- sky & light ----------
        static void BuildLights()
        {
            var sg = new GameObject("Sun"); sun = sg.AddComponent<Light>(); sun.type = LightType.Directional; sun.shadows = LightShadows.Soft; sun.shadowStrength = .8f; sun.shadowBias = .05f; sun.shadowNormalBias = .4f;
            RenderSettings.sun = sun;
            var tmpl = Resources.Load<Material>("EVMats/Sky");
            skyMat = tmpl != null ? new Material(tmpl) : (Shader.Find("Skybox/Procedural") != null ? new Material(Shader.Find("Skybox/Procedural")) : null);
            if (skyMat != null) { RenderSettings.skybox = skyMat; if (skyMat.HasProperty("_SunSize")) skyMat.SetFloat("_SunSize", .035f); }
            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.fog = true; RenderSettings.fogMode = FogMode.Linear;
            QualitySettings.shadowDistance = 90;
        }
        static readonly Color dayTop = EV.Hex(0x3f86d6), dayHor = EV.Hex(0xcfe3ee), setTop = EV.Hex(0x4b5fa8), setHor = EV.Hex(0xffa774), nTop = EV.Hex(0x060b22), nHor = EV.Hex(0x1b2846);
        public static Color horizon = dayHor;
        /// <summary>Day/night: returns dayK (0 night .. 1 day). clock in hours, rain 0..1.</summary>
        public static float UpdateSky(float clock, float rain, bool night, float warm, Camera cam)
        {
            float h = clock % 24, a = (h - 6) / 12 * Mathf.PI;
            Vector3 sd = new Vector3(Mathf.Cos(a) * .85f, Mathf.Sin(a), .35f).normalized; Vector3 md = -sd; md.y = Mathf.Abs(md.y) * .9f + .15f; md.Normalize();
            float el = sd.y, dayK = EV.Smooth(-.08f, .22f, el), dusk = EV.Clamp(1 - Mathf.Abs(el - .02f) / .22f, 0, 1);
            Color top = Color.Lerp(Color.Lerp(nTop, dayTop, dayK), setTop, dusk * .55f);
            Color hor = Color.Lerp(Color.Lerp(nHor, dayHor, dayK), setHor, dusk * .75f);
            if (warm > 0) hor = Color.Lerp(hor, EV.Hex(0xffe6c8), .12f * dayK);
            if (rain > .01f) { Color gr = EV.Hex(0x8d969e); top = Color.Lerp(top, gr * (dayK * .8f + .2f), rain * .7f); hor = Color.Lerp(hor, gr * (dayK * .9f + .15f), rain * .65f); }
            horizon = hor;
            Vector3 ld = dayK > .02f ? sd : md;
            Vector3 ldW = EV.ToWorld(ld);
            sun.transform.rotation = Quaternion.LookRotation(-ldW, Vector3.up);
            sun.intensity = (dayK * 1.15f + (1 - dayK) * .25f) * (1 - rain * .55f);
            sun.color = Color.Lerp(new Color(1, .8f + dayK * .15f - dusk * .1f, .65f + dayK * .3f - dusk * .2f), EV.Hex(0x9fb8ff), 1 - dayK);
            RenderSettings.ambientSkyColor = Color.Lerp(top, Color.white, .35f) * (.35f + dayK * .55f);
            RenderSettings.ambientEquatorColor = hor * (.3f + dayK * .45f);
            RenderSettings.ambientGroundColor = (dayK > .5f ? EV.Hex(0x6b7a4a) : EV.Hex(0x2a3040)) * (.3f + dayK * .3f);
            RenderSettings.fogColor = hor;
            RenderSettings.fogStartDistance = (night ? 30 : 60) * (1 - rain * .5f);
            RenderSettings.fogEndDistance = viewDist * (night ? .7f : 1) * (1 - rain * .45f);
            if (skyMat != null)
            {
                if (skyMat.HasProperty("_SkyTint")) skyMat.SetColor("_SkyTint", Color.Lerp(top, hor, .3f));
                if (skyMat.HasProperty("_GroundColor")) skyMat.SetColor("_GroundColor", hor * .8f);
                if (skyMat.HasProperty("_Exposure")) skyMat.SetFloat("_Exposure", .25f + dayK * 1.05f);
                if (skyMat.HasProperty("_AtmosphereThickness")) skyMat.SetFloat("_AtmosphereThickness", .8f + dusk * .6f + rain * .5f);
            }
            if (cam != null) cam.backgroundColor = hor;
            if (waterMat != null) Mats.SetColor(waterMat, Color.Lerp(new Color(.07f, .22f, .3f, .8f), new Color(.16f, .52f, .6f, .72f), dayK));
            return dayK;
        }

        // ---------- trees (instanced, per 200 m chunk) ----------
        class TreeKind { public Mesh mesh; public Material[] mats; public Dictionary<int, List<Matrix4x4>[]> chunks = new Dictionary<int, List<Matrix4x4>[]>(); public bool shadows = true; }
        static readonly Dictionary<string, TreeKind> kinds = new Dictionary<string, TreeKind>();
        const float TCH = 200; const int NCH = (int)(World.WS / TCH);
        static Material InstMat(Color c) { var m = new Material(Mats.Lit(c)); m.enableInstancing = true; return m; }
        static TreeKind Kind(string name, Geo g, Color[] cols, bool shadows = true)
        {
            var k = new TreeKind { mesh = g.ToMesh(name), shadows = shadows, mats = new Material[cols.Length] };
            for (int i = 0; i < cols.Length; i++) k.mats[i] = InstMat(cols[i]);
            kinds[name] = k; return k;
        }
        static void AddInst(TreeKind k, float x, float y, float z, float yaw, Vector3 s, int variant)
        {
            int cx = Mathf.Clamp(Mathf.FloorToInt((x + World.HALF) / TCH), 0, NCH - 1), cz = Mathf.Clamp(Mathf.FloorToInt((z + World.HALF) / TCH), 0, NCH - 1), key = cz * NCH + cx;
            if (!k.chunks.TryGetValue(key, out var arr)) { arr = new List<Matrix4x4>[k.mats.Length]; for (int i = 0; i < arr.Length; i++) arr[i] = new List<Matrix4x4>(); k.chunks[key] = arr; }
            arr[variant % arr.Length].Add(Matrix4x4.TRS(EV.ToWorld(x, y, z), EV.Yaw(-yaw), s));
        }
        static Color[] Vars(int hex, float dh, float dl, int n = 4)
        {
            var r = new Color[n]; Color b = EV.Hex(hex);
            for (int i = 0; i < n; i++) { float v = (i / (float)(n - 1)) - .5f; r[i] = EV.OffsetHSL(b, v * dh, 0, v * dl); }
            return r;
        }
        static void BuildTrees()
        {
            var trunk = MeshKit.Cyl(.28f, .42f, 3.2f, 7).Translated(0, 1.5f, 0);
            var oak = Geo.Merge(MeshKit.Sphere(2.1f, 9, 6).Translated(0, 4.4f, 0), MeshKit.Sphere(1.5f, 7, 5).Translated(1.3f, 3.8f, .5f), MeshKit.Sphere(1.4f, 7, 5).Translated(-1.2f, 4, -.6f), MeshKit.Sphere(1.3f, 7, 5).Translated(.2f, 5.4f, -.3f));
            var pine = Geo.Merge(MeshKit.Cone(2.3f, 3.2f, 8).Translated(0, 3, 0), MeshKit.Cone(1.8f, 2.8f, 8).Translated(0, 4.6f, 0), MeshKit.Cone(1.25f, 2.4f, 8).Translated(0, 6.1f, 0));
            var birch = Geo.Merge(MeshKit.Sphere(1.3f, 8, 6).Scaled(1, 1.5f, 1).Translated(0, 4.6f, 0), MeshKit.Sphere(1, 7, 5).Translated(.7f, 3.6f, .3f));
            var bush = Geo.Merge(MeshKit.Sphere(1, 7, 5).Translated(0, .5f, 0), MeshKit.Sphere(.8f, 6, 4).Translated(.8f, .35f, .2f), MeshKit.Sphere(.75f, 6, 4).Translated(-.7f, .3f, -.3f));
            var rock = MeshKit.Dodecahedron(1);
            for (int i = 0; i < rock.v.Count; i++) { var p = rock.v[i]; float f = 1 + (EV.Hash2(EV.Round(p.x * 50), EV.Round(p.z * 50 + p.y * 20)) - .5f) * .35f; rock.v[i] = new Vector3(p.x * f, p.y * f * .75f, p.z * f); }
            var kTrunk = Kind("trunk", trunk, new[] { EV.Hex(0x7a5235), EV.Hex(0x6b4a33), EV.Hex(0xe8e2d4) });
            var kOak = Kind("oak", oak, Vars(0x5f9a3c, .08f, .16f));
            var kAutumn = Kind("autumn", oak, new[] { EV.Hex(0xe0883a), EV.Hex(0xd0603a), EV.Hex(0xc8702e) });
            var kPine = Kind("pine", pine, Vars(0x3f7448, .06f, .12f));
            var kPineHigh = Kind("pineHigh", pine, Vars(0x4f7a6a, .06f, .12f, 2));
            var kBirch = Kind("birch", birch, Vars(0xa8c950, .1f, .12f));
            var kBush = Kind("bush", bush, Vars(0x5b8f3a, .1f, .16f), false);
            var kRock = Kind("rock", rock, Vars(0x8d857a, 0, .24f), false);
            var kRockHigh = Kind("rockHigh", rock, Vars(0x9a9aa0, 0, .2f, 2), false);
            foreach (var t in World.TREES)
            {
                float yaw = EV.Hash2(EV.Round(t.x * 10), EV.Round(t.z * 10)) * EV.TAU;
                int variant = (int)(EV.Hash2(EV.Round(t.x * 7), EV.Round(t.z * 3)) * 4);
                var s = new Vector3(t.s, t.s, t.s);
                if (t.k == "rock") { AddInst(t.h > 70 ? kRockHigh : kRock, t.x, t.h + t.s * .15f, t.z, yaw, s, variant); continue; }
                if (t.k == "bush") { AddInst(kBush, t.x, t.h - .15f, t.z, yaw, s, variant); continue; }
                AddInst(kTrunk, t.x, t.h - .15f, t.z, yaw, s, t.k == "birch" ? 2 : t.k == "pine" ? 1 : 0);
                var crown = t.k == "oak" ? kOak : t.k == "autumn" ? kAutumn : t.k == "birch" ? kBirch : (t.z < -250 && t.h > 60 ? kPineHigh : kPine);
                AddInst(crown, t.x, t.h - .15f, t.z, yaw, s, variant);
            }
        }
        static readonly Matrix4x4[] buf = new Matrix4x4[1023];
        /// <summary>Draws the instanced vegetation. camJS: camera position in game space.</summary>
        public static void DrawTrees(Vector3 camJS)
        {
            foreach (var k in kinds.Values)
                foreach (var kv in k.chunks)
                {
                    int cx = kv.Key % NCH, cz = kv.Key / NCH;
                    float mx = -World.HALF + (cx + .5f) * TCH, mz = -World.HALF + (cz + .5f) * TCH;
                    float d = EV.Hypot(mx - camJS.x, mz - camJS.z) - TCH * .72f;
                    if (d > viewDist + 60) continue;
                    var sh = k.shadows && d < 120 ? ShadowCastingMode.On : ShadowCastingMode.Off;
                    for (int v = 0; v < kv.Value.Length; v++)
                    {
                        var list = kv.Value[v]; int n = list.Count;
                        for (int o = 0; o < n; o += 1023)
                        {
                            int c = Mathf.Min(1023, n - o); list.CopyTo(o, buf, 0, c);
                            Graphics.DrawMeshInstanced(k.mesh, 0, k.mats[v], buf, c, null, sh, true);
                        }
                    }
                }
        }

        // ---------- grass near the player (instanced, cuttable) ----------
        static Mesh grassMesh, flowerMesh; static Material[] grassMats, flowerMats;
        static readonly List<Matrix4x4>[] grassLists = { new List<Matrix4x4>(), new List<Matrix4x4>(), new List<Matrix4x4>() };
        static readonly List<Matrix4x4>[] flowerLists = { new List<Matrix4x4>(), new List<Matrix4x4>(), new List<Matrix4x4>(), new List<Matrix4x4>(), new List<Matrix4x4>() };
        static Vector2 grassC = new Vector2(1e9f, 1e9f);
        public static int grassWant = 9000;
        public static readonly Dictionary<long, float> CUT = new Dictionary<long, float>();
        class Blade { public float x, z, y; public int list, idx; }
        static readonly Dictionary<long, Blade> grassIdx = new Dictionary<long, Blade>();
        static float grassSp;
        static void InitGrass()
        {
            var g = new Geo();
            void blade(float ox, float oz, float rot, float h)
            {
                float c = Mathf.Cos(rot), s = Mathf.Sin(rot), w = .085f;
                Vector3 P(float x, float y) => new Vector3(ox + x * c, y, oz + x * s);
                var nn = new Vector3(-s, .6f, c).normalized;
                int a = g.Vert(P(-w, 0), nn), b = g.Vert(P(w, 0), nn), cc = g.Vert(P(-w * .6f, h * .5f), nn), d = g.Vert(P(w * .6f, h * .5f), nn), e = g.Vert(P(0, h), nn);
                g.Tri(a, b, cc); g.Tri(b, d, cc); g.Tri(cc, d, e);
            }
            blade(0, 0, 0, .75f); blade(.12f, .08f, 1.1f, .6f); blade(-.1f, .1f, 2.2f, .68f);
            grassMesh = MeshKit.DoubleSided(g).ToMesh("grass");
            flowerMesh = Geo.Merge(MeshKit.Cyl(.02f, .02f, .5f, 3).Translated(0, .25f, 0), MeshKit.Sphere(.1f, 6, 4).Translated(0, .52f, 0)).ToMesh("flower");
            grassMats = new[] { InstMat(EV.Hex(0x6a9a3c)), InstMat(EV.Hex(0x7fa448)), InstMat(EV.Hex(0x4d7a30)) };
            int[] fc = { 0xfff4d6, 0xf3d34a, 0xb48be0, 0xe65a5a, 0x9fd0ff }; flowerMats = new Material[5]; for (int i = 0; i < 5; i++) flowerMats[i] = InstMat(EV.Hex(fc[i]));
        }
        static long GK(int a, int b) => ((long)a << 32) ^ (uint)b;
        public static void RebuildGrass(Vector3 p, float now, bool force)
        {
            if (grassMesh == null) InitGrass();
            if (!force && EV.Hypot(p.x - grassC.x, p.z - grassC.y) < 5) return;
            grassC = new Vector2(p.x, p.z);
            int want = grassWant; float R = want > 15000 ? 46 : want > 9000 ? 38 : want > 5000 ? 32 : 24, sp = Mathf.Sqrt(Mathf.PI * R * R / Mathf.Max(1, want)) * .98f; grassSp = sp;
            foreach (var l in grassLists) l.Clear(); foreach (var l in flowerLists) l.Clear(); grassIdx.Clear();
            int ix0 = Mathf.FloorToInt((p.x - R) / sp), ix1 = Mathf.CeilToInt((p.x + R) / sp), iz0 = Mathf.FloorToInt((p.z - R) / sp), iz1 = Mathf.CeilToInt((p.z + R) / sp);
            int n = 0;
            for (int iz = iz0; iz <= iz1 && n < want; iz++) for (int ix = ix0; ix <= ix1 && n < want; ix++)
                {
                    float hx = EV.Hash2(ix, iz), hz = EV.Hash2(iz + 999, ix - 77);
                    float x = (ix + hx) * sp, z = (iz + hz) * sp; if ((x - p.x) * (x - p.x) + (z - p.z) * (z - p.z) > R * R) continue;
                    int t = World.TypeAt(x, z); if (t != 0 && t != 6) continue;
                    long key = GK(ix, iz); bool cut = CUT.TryGetValue(key, out float ct) && now - ct < 90;
                    float y = World.GroundH(x, z), hv = EV.Hash2(ix * 3, iz * 7);
                    if (hv < .09f && !cut && t == 0) flowerLists[(int)(hv * 55) % 5].Add(Matrix4x4.TRS(EV.ToWorld(x + .3f, y, z + .2f), EV.Yaw(-hv * 60), new Vector3(1, .7f + hv * 4, 1)));
                    float s = cut ? .18f : (t == 6 ? .75f : 1) * (.75f + hv * .7f);
                    int li = t == 6 ? 2 : (hx < .5f ? 0 : 1);
                    var L = grassLists[li];
                    if (!cut) grassIdx[key] = new Blade { x = x, z = z, y = y, list = li, idx = L.Count };
                    L.Add(Matrix4x4.TRS(EV.ToWorld(x, y - .05f, z), EV.Yaw(-hz * EV.TAU), new Vector3(1, s, 1))); n++;
                }
        }
        /// <summary>Cuts grass in an arc; returns how many tufts were cut.</summary>
        public static int CutGrass(float x, float z, float r, float arcYaw, float arc, float now)
        {
            int cut = 0; var rm = new List<long>();
            foreach (var kv in grassIdx)
            {
                var g = kv.Value; float dx = g.x - x, dz = g.z - z; if (dx * dx + dz * dz > r * r) continue;
                if (arc < EV.TAU - .1f && Mathf.Abs(EV.AngDiff(arcYaw, Mathf.Atan2(dx, dz))) > arc / 2) continue;
                CUT[kv.Key] = now; var L = grassLists[g.list]; if (g.idx < L.Count) L[g.idx] = Matrix4x4.TRS(EV.ToWorld(g.x, g.y - .05f, g.z), Quaternion.identity, new Vector3(1, .18f, 1));
                rm.Add(kv.Key); cut++;
                if (cut % 3 == 0) Fx.Burst(g.x, g.y + .3f, g.z, EV.Hex(0x8fc95a), 2, 2.5f, .09f);
            }
            foreach (var k in rm) grassIdx.Remove(k);
            return cut;
        }
        public static void DrawGrass()
        {
            if (grassMesh == null) return;
            for (int i = 0; i < grassLists.Length; i++) DrawList(grassMesh, grassMats[i], grassLists[i], false);
            for (int i = 0; i < flowerLists.Length; i++) DrawList(flowerMesh, flowerMats[i], flowerLists[i], false);
        }
        static void DrawList(Mesh m, Material mat, List<Matrix4x4> list, bool shadow)
        {
            int n = list.Count;
            for (int o = 0; o < n; o += 1023) { int c = Mathf.Min(1023, n - o); list.CopyTo(o, buf, 0, c); Graphics.DrawMeshInstanced(m, 0, mat, buf, c, null, shadow ? ShadowCastingMode.On : ShadowCastingMode.Off, true); }
        }

        // ---------- painted map ----------
        public const int MAPN = 512;
        public static float[] MAPH;
        static void BuildMap()
        {
            int N = MAPN; float s = World.WS / N; MAPH = new float[N * N]; var col = new Color[N * N];
            Parallel.For(0, N, j =>
            {
                for (int i = 0; i < N; i++)
                {
                    float x = -World.HALF + (i + .5f) * s, z = -World.HALF + (j + .5f) * s, h = World.GroundH(x, z); int k = j * N + i; MAPH[k] = h;
                    if (h >= 0) { var c = World.GroundColor(x, z, h, World.GroundN(x, z).y); if (World.TypeAt(x, z) == 6) c = Color.Lerp(c, World.ForestCol, .35f); col[k] = c; }
                }
            });
            var px = new Color32[N * N]; Vector3 L = new Vector3(-1, 1.35f, -1).normalized;
            for (int j = 0; j < N; j++) for (int i = 0; i < N; i++)
                {
                    int k = j * N + i; float h = MAPH[k];
                    float hl = MAPH[j * N + Mathf.Max(0, i - 1)], hr = MAPH[j * N + Mathf.Min(N - 1, i + 1)], hu = MAPH[Mathf.Max(0, j - 1) * N + i], hd = MAPH[Mathf.Min(N - 1, j + 1) * N + i];
                    float r, g, b;
                    if (h < 0)
                    {
                        float dp = EV.Clamp(-h / 14, 0, 1); r = EV.Lerp(132, 52, dp); g = EV.Lerp(186, 104, dp); b = EV.Lerp(190, 138, dp);
                        bool shore = Mathf.Max(Mathf.Max(hl, hr), Mathf.Max(hu, hd)) >= 0; if (shore) { r = 232; g = 240; b = 232; }
                        else if (dp < .55f && ((i + j * .35f) % 7) < 1) { r += 10; g += 12; b += 12; }
                    }
                    else
                    {
                        var n = new Vector3((hl - hr) / (2 * s), 1, (hu - hd) / (2 * s)).normalized; float lam = EV.Clamp(Vector3.Dot(n, L), 0, 1), sh = .62f + .58f * lam;
                        r = col[k].r * 255; g = col[k].g * 255; b = col[k].b * 255;
                        float pr = (r + g + b) / 3; r = EV.Lerp(pr, r, .78f); g = EV.Lerp(pr, g, .78f); b = EV.Lerp(pr, b, .78f);
                        r = (r * .86f + 232 * .14f) * sh; g = (g * .86f + 222 * .14f) * sh; b = (b * .86f + 192 * .14f) * sh;
                        int c0 = Mathf.FloorToInt(h / 8);
                        if (h > 3 && (Mathf.FloorToInt(hr / 8) != c0 || Mathf.FloorToInt(hd / 8) != c0)) { bool major = Mathf.FloorToInt(Mathf.Max(h, Mathf.Max(hr, hd)) / 8) % 5 == 0; float f = major ? .74f : .87f; r *= f; g *= f * .98f; b *= f * .95f; }
                        if (h < 1.2f) { r = EV.Lerp(r, 226, .5f); g = EV.Lerp(g, 210, .5f); b = EV.Lerp(b, 160, .5f); }
                    }
                    float grain = (EV.Hash2(i, j) - .5f) * 10;
                    px[(N - 1 - j) * N + i] = new Color32((byte)EV.Clamp(r + grain, 0, 255), (byte)EV.Clamp(g + grain, 0, 255), (byte)EV.Clamp(b + grain * .8f, 0, 255), 255);
                }
            // roads: dark casing + light dashes
            foreach (var road in World.ROADS)
                for (int q = 0; q < road.Length - 1; q++)
                {
                    float ax = (road[q][0] + World.HALF) / s, ay = (road[q][1] + World.HALF) / s, bx = (road[q + 1][0] + World.HALF) / s, by = (road[q + 1][1] + World.HALF) / s;
                    float len = EV.Hypot(bx - ax, by - ay);
                    for (float t = 0; t <= len; t += .5f)
                    {
                        float x = EV.Lerp(ax, bx, t / len), y = EV.Lerp(ay, by, t / len);
                        for (int oy = -1; oy <= 1; oy++) for (int ox = -1; ox <= 1; ox++) Blend(px, N, (int)x + ox, (int)y + oy, new Color32(90, 60, 30, 255), .3f);
                        if ((t % 7) < 4) Blend(px, N, (int)x, (int)y, new Color32(236, 222, 186, 255), .95f);
                    }
                }
            mapTex = new Texture2D(N, N, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear, name = "Map" };
            mapTex.SetPixels32(px); mapTex.Apply();
        }
        static void Blend(Color32[] px, int N, int x, int y, Color32 c, float a)
        {
            if (x < 0 || y < 0 || x >= N || y >= N) return; int k = (N - 1 - y) * N + x; px[k] = Color32.Lerp(px[k], c, a);
        }
    }
}
