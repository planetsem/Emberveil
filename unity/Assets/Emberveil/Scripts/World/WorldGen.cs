// WORLD: terrain heights, ground types, key locations, collision, and the static buildings.
// Straight port of src/20_world.js. All coordinates are in the original game's space (see EV.cs).
using System.Collections.Generic;
using UnityEngine;

namespace Emberveil
{
    public class Region { public string id, name, sub; public float x, z, w; }
    public class Shrine
    {
        public string id, name, desc; public float x, z, y; public bool solved, cageOpen, plateHint; public float cageK;
        public List<Crystal> crystals; public PushBlock block; public Vector2 plate;
        public GameObject rune, gem, orb, plateMesh, cage; public List<Col> cageCols = new List<Col>();
    }
    public class Crystal { public float x, z, y; public bool lit; public GameObject mesh; }
    public class PushBlock { public float x, z, y, s; public GameObject mesh; public Box box; public Plat plat; }
    public class Tower { public string id, name; public float x, z, y0, top; public GameObject crystal; public System.Action onTop; }
    public class Camp { public float x, z, y; public bool brute, satchel, cleared; public List<Enemy> enemies = new List<Enemy>(); public Chest chest; public GameObject fire; }
    public class Col { public float x, z, r, top; public bool off, bridge; }
    public class Box { public float x0, x1, z0, z1, top; public bool off; }
    public class Plat { public char type; public float x, z, r, y, x0, x1, z0, z1, dx, dz, len, w, y0, y1, arch; public bool off; }
    public class TreeSpot { public float x, z, h, s; public string k; }
    public class Flat { public float x, z, r0, r1, t; public bool hasT; }

    public static class World
    {
        public const float WS = 1400, HALF = WS / 2, SEA = 0; public const int SEG = 256; public const float CELL = WS / SEG;
        public static readonly Region[] REGIONS = {
            new Region{ id="meadow", name="Meadowrest", sub="Last village of the warm valley", x=0, z=250, w=1.3f },
            new Region{ id="thorn", name="Thornwood", sub="Old trees with long memories", x=-340, z=80, w=1 },
            new Region{ id="lake", name="Glimmer Lake", sub="Where the sky comes to drink", x=360, z=70, w=1 },
            new Region{ id="peaks", name="Ashen Peaks", sub="Cold stone, colder wind", x=0, z=-420, w=1 },
            new Region{ id="ruins", name="Sunken Ruins", sub="A kingdom swallowed by the marsh", x=290, z=330, w=1 },
            new Region{ id="spire", name="Ember Spire", sub="Heart of the fading light", x=0, z=-80, w=1.9f },
            new Region{ id="vale", name="Greenvale", sub="Gentle hills between village and Spire", x=-40, z=90, w=1 },
            new Region{ id="hills", name="Windward Hills", sub="The wind never quite stops here", x=-260, z=-210, w=1 },
            new Region{ id="coast", name="Saltmarsh", sub="Reeds, gulls and grey water", x=-250, z=380, w=1 },
            new Region{ id="fields", name="Amber Fields", sub="Wide, golden and quiet", x=170, z=120, w=1 },
        };
        public static Region RegionAt(float x, float z)
        {
            Region best = REGIONS[0]; float bd = 1e9f;
            foreach (var r in REGIONS) { float d = EV.Hypot(x - r.x, z - r.z) * r.w; if (d < bd) { bd = d; best = r; } }
            return best;
        }

        public static readonly Vector2 VILLAGE = new Vector2(0, 250);
        public static float ARENA_X = 0, ARENA_Z = -72, ARENA_R = 26, ARENA_Y;
        public static readonly Shrine[] SHRINES = {
            new Shrine{ id="blade", name="Trial of the Blade", x=-380, z=40, desc="Defeat every challenger." },
            new Shrine{ id="sight", name="Trial of Sight", x=470, z=60, desc="Strike the three crystals before time runs out." },
            new Shrine{ id="weight", name="Trial of Weight", x=290, z=330, desc="Open the cage around the pedestal." },
            new Shrine{ id="wind", name="Trial of the Wind", x=-250, z=-190, desc="Glide through every ring." },
        };
        public static Shrine SH(string id) { foreach (var s in SHRINES) if (s.id == id) return s; return null; }
        public static readonly Tower[] TOWERS = {
            new Tower{ id="t1", name="Thornwood Watch", x=-290, z=170 },
            new Tower{ id="t2", name="Glimmer Watch", x=300, z=-60 },
            new Tower{ id="t3", name="Ashen Watch", x=40, z=-360 },
            new Tower{ id="t4", name="Saltmarsh Watch", x=-230, z=400 },
        };
        public static readonly Camp[] CAMPS = {
            new Camp{x=-140,z=120}, new Camp{x=-430,z=-40,brute=true}, new Camp{x=-340,z=150,satchel=true}, new Camp{x=110,z=150},
            new Camp{x=390,z=-130,brute=true}, new Camp{x=120,z=-260}, new Camp{x=-70,z=-300}, new Camp{x=250,z=230},
            new Camp{x=-390,z=300}, new Camp{x=360,z=410}, new Camp{x=-170,z=-360,brute=true},
        };
        public static Tower WIND_PILLAR = new Tower { id = "wp", name = "Wind Pillar", x = -250, z = -250 };
        public const float WIND_H = 40;
        public static readonly float[][][] ROADS = {
            new[]{ new float[]{0,250}, new float[]{0,150}, new float[]{0,-40} },
            new[]{ new float[]{0,250}, new float[]{-150,205}, new float[]{-290,172}, new float[]{-380,45} },
            new[]{ new float[]{0,250}, new float[]{130,300}, new float[]{285,330} },
            new[]{ new float[]{0,250}, new float[]{-120,330}, new float[]{-228,398} },
            new[]{ new float[]{30,10}, new float[]{190,20}, new float[]{300,-40}, new float[]{420,-30}, new float[]{466,58} },
            new[]{ new float[]{-35,-110}, new float[]{20,-220}, new float[]{40,-357} },
            new[]{ new float[]{-40,-80}, new float[]{-150,-150}, new float[]{-247,-188} },
        };
        public static float RiverX(float z) => 150 + 70 * Mathf.Sin(z / 190) + 25 * Mathf.Sin(z / 71 + 1.3f);

        static readonly List<Flat> FLATS = new List<Flat>();
        static float BaseH(float x, float z)
        {
            float r = EV.Hypot(x, z);
            float h = 7 + (EV.Fbm(x / 250, z / 250, 5) - .5f) * 52 + (EV.Fbm(x / 60, z / 60, 3) - .5f) * 7;
            float m = EV.Smooth(-140, -430, z) * (1 - EV.Smooth(540, 650, Mathf.Abs(x)));
            h += m * (EV.Ridge(x / 140, z / 140, 5) * 125 + 18);
            float hw = Mathf.Exp(-((x + 260) * (x + 260) + (z + 210) * (z + 210)) / (2 * 140 * 140)); h += hw * (EV.Ridge(x / 80, z / 80, 4) * 40 + 6);
            float dl = EV.Hypot(x - 340, z - 80); h = EV.Lerp(h, -9, EV.Smooth(140, 70, dl));
            if (z > -230) { float d = Mathf.Abs(x - RiverX(z)); float k = EV.Smooth(26, 9, d) * EV.Smooth(-230, -150, z); h = EV.Lerp(h, Mathf.Min(h, -3.5f), k); }
            float marsh = Mathf.Exp(-((x + 260) * (x + 260) + (z - 390) * (z - 390)) / (2 * 90 * 90)); h = EV.Lerp(h, 1.2f + EV.Fbm(x / 20, z / 20, 2) * 2.2f - 1, marsh * .8f);
            h = EV.Lerp(h, -26, EV.Smooth(520, 690, r));
            return h;
        }
        static float RawH(float x, float z)
        {
            float h = BaseH(x, z);
            foreach (var f in FLATS)
            {
                float dx = x - f.x, dz = z - f.z; if (Mathf.Abs(dx) > f.r1 || Mathf.Abs(dz) > f.r1) continue;
                float d = EV.Hypot(dx, dz); if (d < f.r1) h = EV.Lerp(h, f.t, EV.Smooth(f.r1, f.r0, d));
            }
            return h;
        }

        public const int GN = SEG + 1;
        public static float[] HG;
        public static float GroundH(float x, float z)
        {
            float fx = (x + HALF) / CELL, fz = (z + HALF) / CELL;
            if (fx < 0 || fz < 0 || fx >= SEG || fz >= SEG) return -26;
            int ix = (int)fx, iz = (int)fz; fx -= ix; fz -= iz;
            int i = iz * GN + ix; float ha = HG[i], hd = HG[i + 1], hb = HG[i + GN], hc = HG[i + GN + 1];
            return fx + fz <= 1 ? ha + (hd - ha) * fx + (hb - ha) * fz : hc + (hb - hc) * (1 - fx) + (hd - hc) * (1 - fz);
        }
        public static Vector3 GroundN(float x, float z)
        {
            const float e = 1.2f;
            return new Vector3(GroundH(x - e, z) - GroundH(x + e, z), 2 * e, GroundH(x, z - e) - GroundH(x, z + e)).normalized;
        }

        // ground type raster (2 m): 0 grass 1 road 2 sand 3 rock 4 snow 5 water 6 forest 7 built
        public const int TR = 2, TN = (int)(WS / TR);
        public static byte[] TYPE;
        public static float SegDist(float px, float pz, float ax, float az, float bx, float bz)
        {
            float vx = bx - ax, vz = bz - az, l = vx * vx + vz * vz; float t = l > 0 ? ((px - ax) * vx + (pz - az) * vz) / l : 0; t = EV.Clamp(t, 0, 1);
            return EV.Hypot(px - ax - vx * t, pz - az - vz * t);
        }
        public static readonly List<float[]> ROADSEGS = new List<float[]>();
        public static float RoadDist(float x, float z)
        {
            float d = 1e9f;
            foreach (var s in ROADSEGS)
            {
                if (x < Mathf.Min(s[0], s[2]) - 8 || x > Mathf.Max(s[0], s[2]) + 8 || z < Mathf.Min(s[1], s[3]) - 8 || z > Mathf.Max(s[1], s[3]) + 8) continue;
                d = Mathf.Min(d, SegDist(x, z, s[0], s[1], s[2], s[3]));
            }
            return d;
        }
        public static float ForestD(float x, float z)
        {
            float d = EV.Smooth(.48f, .66f, EV.Fbm(x / 110 + 40, z / 110 - 20, 3));
            d += Mathf.Exp(-((x + 340) * (x + 340) + (z - 80) * (z - 80)) / (2 * 120 * 120)) * .8f;
            d *= 1 - Mathf.Exp(-((x - 170) * (x - 170) + (z - 120) * (z - 120)) / (2 * 90 * 90)) * .9f;
            return EV.Clamp(d, 0, 1);
        }
        public struct Built { public float x, z, r; }
        public static readonly List<Built> BUILT = new List<Built>();
        public static void MarkBuilt(float x, float z, float r) => BUILT.Add(new Built { x = x, z = z, r = r });
        public static int TypeAt(float x, float z)
        {
            int ix = Mathf.FloorToInt((x + HALF) / TR), iz = Mathf.FloorToInt((z + HALF) / TR);
            if (ix < 0 || iz < 0 || ix >= TN || iz >= TN) return 5; return TYPE[iz * TN + ix];
        }

        // ---------- terrain colours ----------
        static readonly Color g1 = EV.Hex(0x6a9a3c), g2 = EV.Hex(0x86a84c), g3 = EV.Hex(0x4e7f34), gold = EV.Hex(0xb4a256), forest = EV.Hex(0x41662c), road = EV.Hex(0xc7a674),
            sand = EV.Hex(0xe2d09a), rock = EV.Hex(0x8b8378), rock2 = EV.Hex(0x6f6a66), snow = EV.Hex(0xf2f5f7), marshC = EV.Hex(0x7c8f4e), under = EV.Hex(0x5a7d78);
        public static Color ForestCol => forest;
        public static Color GroundColor(float x, float z, float h, float ny)
        {
            float n = EV.Fbm(x / 35, z / 35, 2), n2 = EV.VNoise(x / 7, z / 7);
            Color o = Color.Lerp(g1, g2, EV.Smooth(.35f, .7f, n));
            float fields = Mathf.Exp(-((x - 170) * (x - 170) + (z - 120) * (z - 120)) / (2 * 110 * 110)); o = Color.Lerp(o, gold, fields * .75f * EV.Smooth(.3f, .6f, n2 * .5f + n * .5f));
            o = Color.Lerp(o, forest, ForestD(x, z) * .75f);
            float marsh = Mathf.Exp(-((x + 260) * (x + 260) + (z - 390) * (z - 390)) / (2 * 90 * 90)); o = Color.Lerp(o, marshC, marsh * .8f);
            o = Color.LerpUnclamped(o, g3, (n2 - .5f) * .5f + .1f);
            if (h < 2.2f) o = Color.Lerp(o, sand, EV.Smooth(2.2f, .9f, h));
            if (h < -.3f) o = Color.Lerp(o, under, EV.Smooth(-.3f, -3, h));
            float rd = RoadDist(x, z); if (rd < 3.2f && h > .5f) o = Color.Lerp(o, road, EV.Smooth(3.2f, 1.8f, rd) * (.75f + n2 * .25f));
            float rk = EV.Smooth(.82f, .66f, ny); if (rk > 0) o = Color.Lerp(o, n2 > .5f ? rock : rock2, rk);
            float sn = EV.Smooth(68, 92, h + n2 * 12) * EV.Smooth(.6f, .78f, ny); if (sn > 0) o = Color.Lerp(o, snow, sn);
            o.a = 1; return o;
        }

        // ---------- collision ----------
        const float CG = 12;
        static readonly Dictionary<long, List<Col>> COLS = new Dictionary<long, List<Col>>();
        public static readonly List<Box> BOXES = new List<Box>();
        public static readonly List<Plat> PLATS = new List<Plat>();
        static long CK(int a, int b) => ((long)a << 32) ^ (uint)b;
        public static Col AddCol(float x, float z, float r, float top = 1e9f)
        {
            long k = CK(Mathf.FloorToInt(x / CG), Mathf.FloorToInt(z / CG));
            if (!COLS.TryGetValue(k, out var a)) COLS[k] = a = new List<Col>();
            var c = new Col { x = x, z = z, r = r, top = top }; a.Add(c); return c;
        }
        public static Box AddBox(float x0, float x1, float z0, float z1, float top = 1e9f)
        {
            var b = new Box { x0 = Mathf.Min(x0, x1), x1 = Mathf.Max(x0, x1), z0 = Mathf.Min(z0, z1), z1 = Mathf.Max(z0, z1), top = top }; BOXES.Add(b); return b;
        }
        public static bool Collide(ref float px, ref float pz, float r, float y = -1e9f)
        {
            int ix = Mathf.FloorToInt(px / CG), iz = Mathf.FloorToInt(pz / CG); bool hit = false;
            for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++)
                {
                    if (!COLS.TryGetValue(CK(ix + a, iz + b), out var arr)) continue;
                    foreach (var c in arr)
                    {
                        if (c.off || y > c.top - .2f) continue;
                        float dx = px - c.x, dz = pz - c.z, d = EV.Hypot(dx, dz), m = c.r + r;
                        if (d < m && d > 1e-4f) { px = c.x + dx / d * m; pz = c.z + dz / d * m; hit = true; }
                    }
                }
            foreach (var bx in BOXES)
            {
                if (bx.off || y > bx.top - .2f) continue;
                if (px > bx.x0 - r && px < bx.x1 + r && pz > bx.z0 - r && pz < bx.z1 + r)
                {
                    float l = px - (bx.x0 - r), rr = bx.x1 + r - px, t = pz - (bx.z0 - r), bt = bx.z1 + r - pz, mn = Mathf.Min(Mathf.Min(l, rr), Mathf.Min(t, bt));
                    if (mn == l) px = bx.x0 - r; else if (mn == rr) px = bx.x1 + r; else if (mn == t) pz = bx.z0 - r; else pz = bx.z1 + r; hit = true;
                }
            }
            return hit;
        }
        public static bool Collide(ref Vector3 p, float r, float y = -1e9f) { float x = p.x, z = p.z; bool h = Collide(ref x, ref z, r, y); p.x = x; p.z = z; return h; }
        static float? PlatY(Plat pl, float x, float z)
        {
            if (pl.off) return null;
            if (pl.type == 'c') return EV.Hypot(x - pl.x, z - pl.z) < pl.r ? pl.y : (float?)null;
            if (pl.type == 'b') return x > pl.x0 && x < pl.x1 && z > pl.z0 && z < pl.z1 ? pl.y : (float?)null;
            float rx = x - pl.x, rz = z - pl.z, along = rx * pl.dx + rz * pl.dz, side = -rx * pl.dz + rz * pl.dx;
            if (Mathf.Abs(side) > pl.w / 2 || along < 0 || along > pl.len) return null;
            return EV.Lerp(pl.y0, pl.y1, along / pl.len) + Mathf.Sin(Mathf.PI * along / pl.len) * pl.arch;
        }
        public static float GetFloor(float x, float z, float y = 1e9f)
        {
            float f = GroundH(x, z);
            foreach (var pl in PLATS) { var py = PlatY(pl, x, z); if (py.HasValue && py.Value > f && py.Value <= y + .65f) f = py.Value; }
            return f;
        }
        public static bool BoxNear(float px, float pz, float m)
        {
            foreach (var b in BOXES) if (px > b.x0 - m && px < b.x1 + m && pz > b.z0 - m && pz < b.z1 + m) return true;
            return false;
        }

        // ---------- static geometry ----------
        public static StaticBatch SB;
        public static Geo G_BOX, G_CYL, G_CYL6, G_CONE4, G_CONE, G_SPH, G_DOD;
        public const int STONE = 0xb8b0a0, STONE2 = 0x9d9586, DARK = 0x4c4652, WOOD = 0x8a5a3b, WOOD2 = 0x6b4329, ROOF = 0xb5503f, ROOF2 = 0x4f6f94, PLASTER = 0xf0e3c6, MOSS = 0x6d8f45;
        public static void Sg(Geo geo, int color, float x, float y, float z, float rx = 0, float ry = 0, float rz = 0, float sx = 1, float sy = 1, float sz = 1)
            => SB.Add(geo, EV.Hex(color), MeshKit.TRS(x, y, z, rx, ry, rz, sx, sy, sz));

        static void House(float x, float z, float rot, float w = 7, float d = 6, int roof = ROOF)
        {
            float y = GroundH(x, z) - .4f, cs = Mathf.Cos(rot), sn = Mathf.Sin(rot);
            System.Func<float, float, Vector2> L = (lx, lz) => new Vector2(x + lx * cs + lz * sn, z - lx * sn + lz * cs);
            Sg(G_BOX, STONE2, x, y + .6f, z, 0, rot, 0, w + .3f, 1.2f, d + .3f);
            Sg(G_BOX, PLASTER, x, y + 2.6f, z, 0, rot, 0, w, 3, d);
            foreach (int sx in new[] { -1, 1 }) foreach (int sz in new[] { -1, 1 }) { var p = L(sx * w / 2, sz * d / 2); Sg(G_BOX, WOOD2, p.x, y + 2.6f, p.y, 0, rot, 0, .4f, 3.2f, .4f); }
            var r0 = L(0, 0); Sg(G_CONE4, roof, r0.x, y + 5.6f, r0.y, 0, rot + Mathf.PI / 4, 0, w * .82f, 3.2f, d * .82f);
            var dp = L(0, d / 2 + .01f); Sg(G_BOX, WOOD2, dp.x, y + 2.1f, dp.y, 0, rot, 0, 1.3f, 2.2f, .2f);
            foreach (int sx in new[] { -1, 1 }) { var wp = L(sx * w * .3f, d / 2 + .02f); Sg(G_BOX, 0x3a5a7a, wp.x, y + 3, wp.y, 0, rot, 0, .9f, .8f, .1f); Sg(G_BOX, WOOD, wp.x, y + 2.55f, wp.y, 0, rot, 0, 1.1f, .15f, .25f); }
            var cp = L(w * .25f, -d * .2f); Sg(G_BOX, STONE2, cp.x, y + 6.4f, cp.y, 0, rot, 0, .8f, 2.4f, .8f);
            float hw = Mathf.Abs(w / 2 * cs) + Mathf.Abs(d / 2 * sn), hd = Mathf.Abs(w / 2 * sn) + Mathf.Abs(d / 2 * cs);
            AddBox(x - hw, x + hw, z - hd, z + hd); MarkBuilt(x, z, Mathf.Max(w, d) * .8f);
        }
        static void Fence(float x1, float z1, float x2, float z2)
        {
            float len = EV.Hypot(x2 - x1, z2 - z1); int n = Mathf.Max(1, Mathf.RoundToInt(len / 2.5f)); float rot = Mathf.Atan2(x2 - x1, z2 - z1);
            for (int i = 0; i <= n; i++) { float t = i / (float)n, x = EV.Lerp(x1, x2, t), z = EV.Lerp(z1, z2, t), y = GroundH(x, z); Sg(G_BOX, WOOD, x, y + .6f, z, 0, rot, 0, .22f, 1.3f, .22f); AddCol(x, z, .25f); }
            for (int i = 0; i < n; i++) { float t = (i + .5f) / n, x = EV.Lerp(x1, x2, t), z = EV.Lerp(z1, z2, t), y = GroundH(x, z); foreach (float hh in new[] { .5f, 1f }) Sg(G_BOX, WOOD2, x, y + hh, z, 0, rot, 0, .12f, .14f, len / n + .1f); }
        }
        public static float Pillar(float x, float z, float h, float r = .8f, bool broken = false, int col = STONE)
        {
            float y = GroundH(x, z) - .3f;
            Sg(G_CYL6, STONE2, x, y + .4f, z, 0, 0, 0, r * 1.35f, .8f, r * 1.35f);
            Sg(G_CYL6, col, x, y + h / 2, z, 0, EV.Rnd(), 0, r, h, r);
            if (!broken) Sg(G_BOX, STONE2, x, y + h + .3f, z, 0, EV.Rnd(), 0, r * 2.4f, .6f, r * 2.4f);
            else Sg(G_DOD, col, x + EV.Rand(-2, 2), GroundH(x + 1.5f, z + 1) + .3f, z + EV.Rand(-2, 2), EV.Rand(0, 3), EV.Rand(0, 3), 0, r * 1.2f, r * .8f, r);
            AddCol(x, z, r + .1f, y + h);
            return y + h;
        }
        static void RockAt(float x, float z, float s, int col = 0x8f877c)
        {
            float y = GroundH(x, z); Sg(G_DOD, col, x, y + s * .25f, z, EV.Rand(0, 3), EV.Rand(0, 3), EV.Rand(0, 3), s * EV.Rand(.9f, 1.3f), s * EV.Rand(.6f, .9f), s * EV.Rand(.9f, 1.2f)); AddCol(x, z, s * .9f, y + s * .7f);
        }

        public static float VY;
        public struct Spot { public float x, z, yaw; }
        public static readonly Dictionary<string, Spot> NPCSPOTS = new Dictionary<string, Spot>();
        public static readonly List<Vector2> RUINS = new List<Vector2>();
        public static readonly List<TreeSpot> TREES = new List<TreeSpot>();
        public static Vector3 SpireTop;

        public static bool Ready;
        public static void Init()
        {
            if (Ready) return;
            G_BOX = MeshKit.Box(); G_CYL = MeshKit.Cyl(1, 1, 1, 10); G_CYL6 = MeshKit.Cyl(1, 1, 1, 6); G_CONE4 = MeshKit.Cone(1, 1, 4); G_CONE = MeshKit.Cone(1, 1, 10); G_SPH = MeshKit.Sphere(1, 10, 8); G_DOD = MeshKit.Dodecahedron(1);
            SB = new StaticBatch(200);
            foreach (var r in ROADS) for (int i = 0; i < r.Length - 1; i++) ROADSEGS.Add(new[] { r[i][0], r[i][1], r[i + 1][0], r[i + 1][1] });

            FLATS.Add(new Flat { x = VILLAGE.x, z = VILLAGE.y, r0 = 58, r1 = 95, t = 13, hasT = true });
            FLATS.Add(new Flat { x = 0, z = -80, r0 = 42, r1 = 100, t = 40, hasT = true });
            foreach (var s in SHRINES) FLATS.Add(new Flat { x = s.x, z = s.z, r0 = s.id == "blade" ? 24 : 16, r1 = s.id == "blade" ? 38 : 30 });
            foreach (var t in TOWERS) FLATS.Add(new Flat { x = t.x, z = t.z, r0 = 8, r1 = 18 });
            foreach (var c in CAMPS) FLATS.Add(new Flat { x = c.x, z = c.z, r0 = 10, r1 = 22 });
            FLATS.Add(new Flat { x = WIND_PILLAR.x, z = WIND_PILLAR.z, r0 = 7, r1 = 16 });
            foreach (var f in FLATS) if (!f.hasT) f.t = Mathf.Max(3, BaseH(f.x, f.z));

            HG = new float[GN * GN];
            for (int iz = 0; iz < GN; iz++) for (int ix = 0; ix < GN; ix++) HG[iz * GN + ix] = RawH(-HALF + ix * CELL, -HALF + iz * CELL);
            TYPE = new byte[TN * TN];

            BuildVillage(); foreach (var t in TOWERS) BuildTower(t, 30);
            foreach (var s in SHRINES) BuildShrinePlatform(s);
            BuildShrineExtras();
            BuildTower(WIND_PILLAR, WIND_H);
            BuildSpire(); BuildCamps(); BuildRuins(); BuildBridges();
            FillTypes(); PlaceTrees();
            Ready = true;
        }

        static void BuildVillage()
        {
            float vx = VILLAGE.x, vz = VILLAGE.y;
            VY = GroundH(vx, vz);
            House(vx - 22, vz - 14, .3f); House(vx + 20, vz - 18, -.25f, 8, 6, ROOF2); House(vx - 26, vz + 16, 2.6f, 6, 6);
            House(vx + 24, vz + 14, -2.4f, 7, 7, ROOF2); House(vx + 2, vz - 32, 0, 9, 7); House(vx - 40, vz - 2, 1.4f, 6, 5);
            float wy = GroundH(vx, vz + 2); Sg(G_CYL, STONE, vx, wy + .5f, vz + 2, 0, 0, 0, 1.5f, 1.1f, 1.5f); Sg(G_CYL, 0x2a3a48, vx, wy + 1.06f, vz + 2, 0, 0, 0, 1.15f, .05f, 1.15f);
            foreach (int s in new[] { -1, 1 }) Sg(G_BOX, WOOD2, vx + s * 1.2f, wy + 2, vz + 2, 0, 0, 0, .2f, 2.4f, .2f);
            Sg(G_CONE4, ROOF, vx, wy + 3.6f, vz + 2, 0, Mathf.PI / 4, 0, 2.2f, 1.2f, 2.2f); AddCol(vx, vz + 2, 1.6f);
            float sx = vx + 12, sz = vz + 8, sy = GroundH(sx, sz);
            Sg(G_BOX, WOOD, sx, sy + .5f, sz, 0, -.5f, 0, 4, 1, 1.6f);
            foreach (float a in new[] { -1.8f, 1.8f }) foreach (float b in new[] { -.7f, .7f }) { float c = Mathf.Cos(-.5f), s = Mathf.Sin(-.5f); Sg(G_BOX, WOOD2, sx + a * c + b * s, sy + 1.4f, sz - a * s + b * c, 0, -.5f, 0, .15f, 2.8f, .15f); }
            Sg(G_BOX, 0xd9a441, sx, sy + 2.9f, sz, -.15f, -.5f, 0, 4.6f, .12f, 2.4f); Sg(G_BOX, 0xc4472f, sx + .02f, sy + 2.95f, sz, -.15f, -.5f, 0, 4.62f, .13f, .8f);
            int[] fc = { 0xd94f3a, 0xe3b33c, 0x7cb342 };
            for (int i = 0; i < 5; i++) Sg(G_SPH, fc[i % 3], sx - 1.4f + i * .7f * Mathf.Cos(-.5f), sy + 1.15f, sz + i * .7f * -Mathf.Sin(-.5f), 0, 0, 0, .25f, .25f, .25f);
            AddCol(sx, sz, 1.8f); NPCSPOTS["pip"] = new Spot { x = sx - 1.2f, z = sz + 1.4f, yaw = 2.6f };
            NPCSPOTS["maren"] = new Spot { x = vx - 6, z = vz - 6, yaw = .7f };
            NPCSPOTS["guard"] = new Spot { x = vx + 7, z = vz - 48, yaw = Mathf.PI };
            float hy = GroundH(vx - 4, vz + 12); Sg(G_CYL6, STONE2, vx - 4, hy + .3f, vz + 12, 0, 0, 0, 1.6f, .6f, 1.6f); AddCol(vx - 4, vz + 12, 1.2f, hy + 3);
            Fence(vx - 50, vz + 30, vx - 34, vz + 42); Fence(vx + 34, vz + 40, vx + 52, vz + 26); Fence(vx - 54, vz - 24, vx - 48, vz - 40);
            foreach (var lp in new[] { new Vector2(8, 20), new Vector2(-14, -2), new Vector2(14, -6), new Vector2(-6, 26), new Vector2(30, -2), new Vector2(-30, 4) })
            {
                float x = vx + lp.x, z = vz + lp.y, y = GroundH(x, z); Sg(G_BOX, WOOD2, x, y + 1.6f, z, 0, 0, 0, .18f, 3.2f, .18f); Sg(G_BOX, WOOD2, x + .4f, y + 3.1f, z, 0, 0, 0, .9f, .12f, .12f); AddCol(x, z, .25f);
                VillageLamps.Add(new Vector3(x + .8f, y + 2.8f, z));
            }
            for (int i = 0; i < 6; i++) for (int j = 0; j < 4; j++) { float x = vx + 38 + i * 2.2f, z = vz - 40 + j * 3; Sg(G_BOX, 0x6f5a3c, x, GroundH(x, z) + .05f, z, 0, 0, 0, 1.6f, .3f, 2.6f); }
            MarkBuilt(vx, vz, 46);
        }
        public static readonly List<Vector3> VillageLamps = new List<Vector3>();

        static void BuildTower(Tower t, float h)
        {
            float y = GroundH(t.x, t.z) - .5f; t.y0 = y; t.top = y + h + .6f;
            Sg(G_CYL, STONE2, t.x, y + 1, t.z, 0, 0, 0, 4.4f, 2, 4.4f);
            SB.Add(MeshKit.Cyl(2.6f, 3.5f, 1, 10), EV.Hex(STONE), MeshKit.TRS(t.x, y + h / 2, t.z, 0, 0, 0, 1, h, 1));
            for (int k = 1; k < 4; k++) Sg(G_CYL, STONE2, t.x, y + k * h / 4, t.z, 0, 0, 0, 3.5f - k * .22f, .5f, 3.5f - k * .22f);
            Sg(G_CYL, STONE2, t.x, y + h, t.z, 0, 0, 0, 4.6f, 1.2f, 4.6f);
            for (int i = 0; i < 10; i++) { float a = i / 10f * EV.TAU; Sg(G_BOX, STONE, t.x + Mathf.Cos(a) * 4.2f, y + h + 1.1f, t.z + Mathf.Sin(a) * 4.2f, 0, -a, 0, .8f, 1, 1.4f); }
            for (int i = 0; i < Mathf.FloorToInt(h / .8f); i++) Sg(G_BOX, WOOD, t.x, y + .6f + i * .8f, t.z + 3.25f - i * .8f / h * .9f, 0, 0, 0, 1.4f, .1f, .14f);
            foreach (float s in new[] { -.7f, .7f }) Sg(G_BOX, WOOD2, t.x + s, y + h / 2, t.z + 2.8f, -.03f, 0, 0, .12f, h, .12f);
            foreach (int s in new[] { -1, 1 }) Sg(G_BOX, 0xa8453a, t.x + s * 2.4f, y + h - 3, t.z + 2.5f, 0, 0, 0, .08f, 4, 1.4f);
            AddCol(t.x, t.z, 3.5f, t.top - .3f);
            PLATS.Add(new Plat { type = 'c', x = t.x, z = t.z, r = 4.4f, y = t.top });
            for (int i = 0; i < 10; i++) { float a = (i + .5f) / 10 * EV.TAU; AddCol(t.x + Mathf.Cos(a) * 4.6f, t.z + Mathf.Sin(a) * 4.6f, .7f); }
            MarkBuilt(t.x, t.z, 9);
        }
        static void BuildShrinePlatform(Shrine s)
        {
            float y = GroundH(s.x, s.z) - .2f; s.y = y + .8f;
            Sg(G_CYL, STONE2, s.x, y + .2f, s.z, 0, 0, 0, 7.2f, .8f, 7.2f); Sg(G_CYL, STONE, s.x, y + .55f, s.z, 0, 0, 0, 6.2f, .5f, 6.2f);
            for (int i = 0; i < 6; i++) { float a = i / 6f * EV.TAU + .3f; float px = s.x + Mathf.Cos(a) * 6.6f, pz = s.z + Mathf.Sin(a) * 6.6f; Sg(G_BOX, DARK, px, y + 1.8f, pz, 0, -a, 0, .7f, 3.4f, .7f); Sg(G_BOX, STONE2, px, y + 3.6f, pz, 0, -a, 0, 1, .3f, 1); AddCol(px, pz, .55f); }
            Sg(G_CYL6, DARK, s.x, y + 1.3f, s.z, 0, 0, 0, 1, 1.6f, 1); Sg(G_CYL6, STONE2, s.x, y + 2.15f, s.z, 0, 0, 0, 1.3f, .25f, 1.3f);
            PLATS.Add(new Plat { type = 'c', x = s.x, z = s.z, r = 7.1f, y = s.y });
            AddCol(s.x, s.z, 1.1f, s.y + 1.5f);
            MarkBuilt(s.x, s.z, 12);
        }
        static void BuildShrineExtras()
        {
            var blade = SH("blade");
            for (int i = 0; i < 14; i++) { float a = i / 14f * EV.TAU; Pillar(blade.x + Mathf.Cos(a) * 22, blade.z + Mathf.Sin(a) * 22, EV.Rand(2.5f, 6), .8f, i % 3 == 0); }
            MarkBuilt(blade.x, blade.z, 24);
            var sight = SH("sight"); sight.crystals = new List<Crystal>();
            foreach (var c in new[] { new Vector3(-18, -10, 7), new Vector3(14, -20, 9), new Vector3(6, 22, 11) })
            {
                float x = sight.x + c.x, z = sight.z + c.y; float top = Pillar(x, z, c.z, 1); MarkBuilt(x, z, 3);
                sight.crystals.Add(new Crystal { x = x, z = z, y = top + 1.6f });
            }
            var w = SH("weight");
            for (int i = 0; i < 9; i++)
            {
                float a = i / 9f * EV.TAU + .2f, r = 15; float x = w.x + Mathf.Cos(a) * r, z = w.z + Mathf.Sin(a) * r; if (i == 3 || i == 7) continue;
                float h = EV.Rand(2, 5); Sg(G_BOX, STONE2, x, GroundH(x, z) + h / 2 - .3f, z, 0, -a + Mathf.PI / 2, EV.Rand(-.05f, .05f), 7, h, 1.2f);
            }
            w.block = new PushBlock { x = w.x - 9, z = w.z + 4, s = 2.4f }; w.plate = new Vector2(w.x + 1, w.z + 11);
            MarkBuilt(w.x, w.z, 18);
        }
        static void BuildSpire()
        {
            float cy = GroundH(ARENA_X, ARENA_Z); ARENA_Y = cy;
            for (int i = 0; i < 12; i++) { float a = i / 12f * EV.TAU; if (i == 3) continue; Pillar(ARENA_X + Mathf.Cos(a) * 29, ARENA_Z + Mathf.Sin(a) * 29, i % 2 == 1 ? EV.Rand(3, 5) : EV.Rand(7, 10), 1.1f, i % 2 == 1, DARK); }
            for (int r = 6; r < 27; r += 6)
            {
                int n = Mathf.FloorToInt(r * .9f);
                for (int i = 0; i < n; i++) { float a = i / (float)n * EV.TAU + r; float x = ARENA_X + Mathf.Cos(a) * r, z = ARENA_Z + Mathf.Sin(a) * r; Sg(G_BOX, 0x8a8290, x, GroundH(x, z) + .02f, z, 0, -a, 0, 3.6f, .2f, 3.4f); }
            }
            float sx = 0, sz = -112, sy = GroundH(sx, sz) - .5f;
            for (int i = 0; i < 9; i++) { float s = 7 - i * .6f; Sg(G_BOX, DARK, sx, sy + 3 + i * 6, sz, 0, i * .35f, 0, s, 6.2f, s); }
            Sg(G_CONE4, DARK, sx, sy + 60, sz, 0, 3.15f, 0, 2.6f, 8, 2.6f);
            AddCol(sx, sz, 5.5f); SpireTop = new Vector3(0, GroundH(0, -112) + 64, -112);
            MarkBuilt(ARENA_X, ARENA_Z, 34); MarkBuilt(sx, sz, 8);
        }
        static void BuildCamps()
        {
            for (int i = 0; i < CAMPS.Length; i++)
            {
                var c = CAMPS[i]; float y = GroundH(c.x, c.z); c.y = y;
                for (int k = 0; k < 2; k++)
                {
                    float a = k * 2.4f + i, tx = c.x + Mathf.Cos(a) * 6.5f, tz = c.z + Mathf.Sin(a) * 6.5f, ty = GroundH(tx, tz);
                    Sg(G_CONE, k == 1 ? 0x8f6b4a : 0x7a5d84, tx, ty + 1.6f, tz, 0, a, 0, 2.6f, 3.4f, 2.6f);
                    Sg(G_BOX, 0x2a1d16, tx + Mathf.Cos(a) * -2.2f, ty + .7f, tz + Mathf.Sin(a) * -2.2f, 0, -a, 0, .2f, 1.4f, 1); AddCol(tx, tz, 2.4f);
                }
                for (int k = 0; k < 4; k++) { float a = k * .8f; Sg(G_CYL6, WOOD2, c.x, y + .15f, c.z, Mathf.PI / 2, a, 0, .15f, 1.6f, .15f); }
                for (int k = 0; k < 7; k++) { float a = k / 7f * EV.TAU; Sg(G_DOD, 0x6f6a66, c.x + Mathf.Cos(a), y + .1f, c.z + Mathf.Sin(a), k, k, 0, .3f, .25f, .3f); }
                for (int k = 0; k < 5; k++)
                {
                    float a = i + k * 1.25f; float px = c.x + Mathf.Cos(a) * 11, pz = c.z + Mathf.Sin(a) * 11, py = GroundH(px, pz);
                    Sg(G_CYL6, WOOD2, px, py + 1.3f, pz, 0, 0, 0, .16f, 2.6f, .16f); Sg(G_SPH, 0xe8dcc4, px, py + 2.8f, pz, 0, 0, 0, .32f, .36f, .32f); AddCol(px, pz, .25f);
                }
                MarkBuilt(c.x, c.z, 13);
            }
        }
        static void BuildRuins()
        {
            EV.seedN = 777;
            for (int i = 0; i < 260 && RUINS.Count < 16; i++)
            {
                float a = EV.SR(0, EV.TAU), r = EV.SR(80, 500), x = Mathf.Cos(a) * r, z = Mathf.Sin(a) * r, h = GroundH(x, z);
                if (h < 2 || h > 70 || GroundN(x, z).y < .9f) continue;
                bool bad = false; foreach (var b in BUILT) if (EV.Hypot(b.x - x, b.z - z) < b.r + 30) { bad = true; break; }
                if (!bad) foreach (var q in RUINS) if (EV.Hypot(q.x - x, q.y - z) < 70) { bad = true; break; }
                if (bad || RoadDist(x, z) < 10) continue;
                RUINS.Add(new Vector2(x, z));
                float rot = EV.SR(0, EV.TAU); int kind = i % 3;
                if (kind == 0) { foreach (int s in new[] { -1, 1 }) Pillar(x + Mathf.Cos(rot) * s * 3, z + Mathf.Sin(rot) * s * 3, 6); Sg(G_BOX, STONE, x, h + 6.4f, z, 0, -rot, 0, 8, 1, 1.6f); }
                else if (kind == 1) { for (int k = 0; k < 5; k++) { float aa = rot + k / 5f * EV.TAU; Pillar(x + Mathf.Cos(aa) * 6, z + Mathf.Sin(aa) * 6, EV.SR(1.5f, 5), .7f, k % 2 == 0); } }
                else { Sg(G_BOX, STONE2, x, h + 1.2f, z, 0, rot, .05f, 9, 3, 1.2f); Sg(G_BOX, STONE2, x + Mathf.Cos(rot) * 4, h + .8f, z - Mathf.Sin(rot) * 4, 0, rot + Mathf.PI / 2, 0, 6, 2, 1.2f); AddBox(x - 3, x + 3, z - 3, z + 3, h + 3); }
                for (int k = 0; k < 3; k++) RockAt(x + EV.SR(-9, 9), z + EV.SR(-9, 9), EV.SR(.6f, 1.4f), 0xa39b8c);
                MarkBuilt(x, z, 10);
            }
        }
        static void BuildBridges()
        {
            foreach (var s in ROADSEGS)
            {
                float len = EV.Hypot(s[2] - s[0], s[3] - s[1]), dx = (s[2] - s[0]) / len, dz = (s[3] - s[1]) / len; float runA = -1;
                for (float t = 0; t <= len; t += 1)
                {
                    float x = s[0] + dx * t, z = s[1] + dz * t; bool wet = GroundH(x, z) < .8f;
                    if (wet && runA < 0) runA = t;
                    if (!wet && runA >= 0) { Bridge(s, dx, dz, Mathf.Max(0, runA - 5), Mathf.Min(len, t + 5)); runA = -1; }
                }
            }
        }
        static void Bridge(float[] s, float bdx, float bdz, float ba, float bb)
        {
            float x0 = s[0] + bdx * ba, z0 = s[1] + bdz * ba, x1 = s[0] + bdx * bb, z1 = s[1] + bdz * bb;
            float y0 = Mathf.Max(GroundH(x0, z0), 1) + .25f, y1 = Mathf.Max(GroundH(x1, z1), 1) + .25f, len = bb - ba, rot = Mathf.Atan2(bdx, bdz), arch = 1.6f;
            int n = Mathf.CeilToInt(len / .7f);
            for (int i = 0; i < n; i++) { float t = (i + .5f) / n, x = EV.Lerp(x0, x1, t), z = EV.Lerp(z0, z1, t), y = EV.Lerp(y0, y1, t) + Mathf.Sin(Mathf.PI * t) * arch; Sg(G_BOX, i % 2 == 1 ? WOOD : 0x9a6b47, x, y - .12f, z, 0, rot, 0, 3.6f, .24f, .62f); }
            foreach (int sd in new[] { -1, 1 })
                for (int i = 0; i <= n; i += 3)
                {
                    float t = i / (float)n, x = EV.Lerp(x0, x1, t) + Mathf.Cos(rot) * sd * 1.8f, z = EV.Lerp(z0, z1, t) - Mathf.Sin(rot) * sd * 1.8f, y = EV.Lerp(y0, y1, t) + Mathf.Sin(Mathf.PI * t) * arch;
                    Sg(G_BOX, WOOD2, x, y + .5f, z, 0, rot, 0, .16f, 1.2f, .16f); if (i % 6 == 0) Sg(G_BOX, WOOD2, x, y - 2, z, 0, rot, 0, .3f, 4, .3f);
                }
            foreach (int sd in new[] { -1, 1 })
                for (int i = 0; i < n; i++)
                {
                    float t = (i + .5f) / n, x = EV.Lerp(x0, x1, t) + Mathf.Cos(rot) * sd * 1.8f, z = EV.Lerp(z0, z1, t) - Mathf.Sin(rot) * sd * 1.8f, y = EV.Lerp(y0, y1, t) + Mathf.Sin(Mathf.PI * t) * arch;
                    Sg(G_BOX, WOOD2, x, y + 1.05f, z, 0, rot, 0, .12f, .12f, len / n + .05f);
                }
            PLATS.Add(new Plat { type = 'o', x = x0, z = z0, dx = bdx, dz = bdz, len = len, w = 3.6f, y0 = y0, y1 = y1, arch = arch });
            foreach (int sd in new[] { -1, 1 })
                for (float t = 0; t <= len; t += 1.5f)
                    AddCol(x0 + bdx * t + Mathf.Cos(rot) * sd * 2.05f, z0 + bdz * t - Mathf.Sin(rot) * sd * 2.05f, .3f, EV.Lerp(y0, y1, t / len) + Mathf.Sin(Mathf.PI * t / len) * arch + 1.3f).bridge = true;
        }
        static void FillTypes()
        {
            for (int iz = 0; iz < TN; iz++) for (int ix = 0; ix < TN; ix++)
                {
                    float x = -HALF + (ix + .5f) * TR, z = -HALF + (iz + .5f) * TR, h = GroundH(x, z);
                    byte t = 0;
                    if (h < .2f) t = 5; else if (h < 1.6f) t = 2;
                    else
                    {
                        float fx = (x + HALF) / CELL, fz = (z + HALF) / CELL; int i = Mathf.FloorToInt(fz) * GN + Mathf.FloorToInt(fx);
                        float ny = 2 * CELL / EV.Hypot(HG[i] - HG[i + 1], 2 * CELL, HG[i] - HG[i + GN]);
                        if (ny < .8f) t = 3; else if (h > 76) t = 4; else if (RoadDist(x, z) < 2.6f) t = 1; else if (ForestD(x, z) > .55f) t = 6;
                    }
                    TYPE[iz * TN + ix] = t;
                }
            foreach (var b in BUILT)
                for (float z = b.z - b.r; z <= b.z + b.r; z += TR) for (float x = b.x - b.r; x <= b.x + b.r; x += TR)
                    {
                        if (EV.Hypot(x - b.x, z - b.z) > b.r) continue;
                        int ix = Mathf.FloorToInt((x + HALF) / TR), iz = Mathf.FloorToInt((z + HALF) / TR);
                        if (ix >= 0 && iz >= 0 && ix < TN && iz < TN && TYPE[iz * TN + ix] != 5) TYPE[iz * TN + ix] = 7;
                    }
        }
        static void PlaceTrees()
        {
            EV.seedN = 4242;
            for (float gz = -HALF + 4; gz < HALF - 4; gz += 6.5f) for (float gx = -HALF + 4; gx < HALF - 4; gx += 6.5f)
                {
                    float x = gx + EV.SR(-2.8f, 2.8f), z = gz + EV.SR(-2.8f, 2.8f); int t = TypeAt(x, z);
                    if (t == 5 || t == 2 || t == 1 || t == 7) continue;
                    float h = GroundH(x, z); if (h < 1.8f) continue;
                    if (RoadDist(x, z) < 4.5f) continue;
                    float fd = ForestD(x, z), r = EV.SRand();
                    float dens = t == 6 ? .55f : t == 3 ? .02f : t == 4 ? .04f : .03f + fd * .25f;
                    if (r > dens)
                    {
                        if (r < dens + (t == 3 ? .1f : .012f)) TREES.Add(new TreeSpot { x = x, z = z, h = h, k = "rock", s = EV.SR(.8f, 2.4f) });
                        else if (r < dens + .03f && t != 3 && t != 4) TREES.Add(new TreeSpot { x = x, z = z, h = h, k = "bush", s = EV.SR(.7f, 1.3f) });
                        continue;
                    }
                    string k = "oak";
                    if (h > 45 || z < -200) k = "pine"; else if (fd > .6f) k = EV.SRand() < .55f ? "pine" : "oak"; else if (EV.Hypot(x + 260, z + 210) < 170 && EV.SRand() < .5f) k = "autumn"; else if (EV.SRand() < .18f) k = "birch";
                    if (t == 4) k = "pine";
                    TREES.Add(new TreeSpot { x = x, z = z, h = h, k = k, s = EV.SR(.8f, 1.35f) });
                }
            foreach (var t in TREES)
            {
                if (t.k == "rock") AddCol(t.x, t.z, t.s * .95f, t.h + t.s * .85f);
                else if (t.k == "bush") AddCol(t.x, t.z, t.s * .5f, t.h + 1);
                else AddCol(t.x, t.z, .45f * t.s, t.h + 8);
            }
        }
    }
}
