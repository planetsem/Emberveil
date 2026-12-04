// Procedural mesh primitives (same shapes and parameters as the three.js generators the browser build used)
// and a static batcher that merges many coloured primitives into one mesh with one submesh per colour.
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Emberveil
{
    public class Geo
    {
        public readonly List<Vector3> v = new List<Vector3>();
        public readonly List<Vector3> n = new List<Vector3>();
        public readonly List<int> t = new List<int>();

        public int Vert(Vector3 p, Vector3 nn) { v.Add(p); n.Add(nn); return v.Count - 1; }
        /// <summary>Adds a triangle and orients it so its face normal agrees with the vertex normals.</summary>
        public void Tri(int a, int b, int c)
        {
            Vector3 f = Vector3.Cross(v[b] - v[a], v[c] - v[a]);
            Vector3 nn = n[a] + n[b] + n[c];
            if (Vector3.Dot(f, nn) < 0) { t.Add(a); t.Add(c); t.Add(b); } else { t.Add(a); t.Add(b); t.Add(c); }
        }
        public void FlatTri(Vector3 a, Vector3 b, Vector3 c, Vector3 outward)
        {
            Vector3 f = Vector3.Cross(b - a, c - a).normalized;
            if (Vector3.Dot(f, outward) < 0) { var tmp = b; b = c; c = tmp; f = -f; }
            int i = v.Count; v.Add(a); v.Add(b); v.Add(c); n.Add(f); n.Add(f); n.Add(f); t.Add(i); t.Add(i + 1); t.Add(i + 2);
        }
        public void Append(Geo g, Matrix4x4 m)
        {
            int o = v.Count;
            bool flip = m.determinant < 0;
            for (int i = 0; i < g.v.Count; i++) { v.Add(m.MultiplyPoint3x4(g.v[i])); n.Add(m.MultiplyVector(g.n[i]).normalized); }
            for (int i = 0; i < g.t.Count; i += 3)
            {
                if (flip) { t.Add(o + g.t[i]); t.Add(o + g.t[i + 2]); t.Add(o + g.t[i + 1]); }
                else { t.Add(o + g.t[i]); t.Add(o + g.t[i + 1]); t.Add(o + g.t[i + 2]); }
            }
        }
        public Geo Transformed(Matrix4x4 m) { var g = new Geo(); g.Append(this, m); return g; }
        public Geo Translated(float x, float y, float z) => Transformed(Matrix4x4.Translate(new Vector3(x, y, z)));
        public Geo Scaled(float x, float y, float z) => Transformed(Matrix4x4.Scale(new Vector3(x, y, z)));
        public Mesh ToMesh(string name = "geo")
        {
            var m = new Mesh { name = name };
            if (v.Count > 65000) m.indexFormat = IndexFormat.UInt32;
            m.SetVertices(v); m.SetNormals(n); m.SetTriangles(t, 0); m.RecalculateBounds();
            return m;
        }
        public static Geo Merge(params Geo[] gs) { var r = new Geo(); foreach (var g in gs) r.Append(g, Matrix4x4.identity); return r; }
    }

    public static class MeshKit
    {
        public static Geo Box(float w = 1, float h = 1, float d = 1)
        {
            var g = new Geo(); float x = w / 2, y = h / 2, z = d / 2;
            Vector3[] dirs = { Vector3.right, Vector3.left, Vector3.up, Vector3.down, Vector3.forward, Vector3.back };
            foreach (var nn in dirs)
            {
                Vector3 u = Mathf.Abs(nn.y) > .5f ? Vector3.right : Vector3.up;
                Vector3 r = Vector3.Cross(nn, u);
                Vector3 c = new Vector3(nn.x * x, nn.y * y, nn.z * z);
                Vector3 hu = new Vector3(u.x * x, u.y * y, u.z * z), hr = new Vector3(r.x * x, r.y * y, r.z * z);
                int a = g.Vert(c - hu - hr, nn), b = g.Vert(c - hu + hr, nn), cc = g.Vert(c + hu + hr, nn), dd = g.Vert(c + hu - hr, nn);
                g.Tri(a, b, cc); g.Tri(a, cc, dd);
            }
            return g;
        }

        /// <summary>three.js CylinderGeometry(radiusTop, radiusBottom, height, radialSegments, 1, openEnded, thetaStart, thetaLength)</summary>
        public static Geo Cyl(float rt, float rb, float h, int seg = 10, bool open = false, float th0 = 0, float thLen = EV.TAU)
        {
            var g = new Geo(); float hh = h / 2, slope = (rb - rt) / h;
            var top = new int[seg + 1]; var bot = new int[seg + 1];
            for (int i = 0; i <= seg; i++)
            {
                float th = th0 + i / (float)seg * thLen, s = Mathf.Sin(th), c = Mathf.Cos(th);
                Vector3 nn = new Vector3(s, slope, c).normalized;
                top[i] = g.Vert(new Vector3(rt * s, hh, rt * c), nn);
                bot[i] = g.Vert(new Vector3(rb * s, -hh, rb * c), nn);
            }
            for (int i = 0; i < seg; i++) { g.Tri(top[i], bot[i], top[i + 1]); g.Tri(bot[i], bot[i + 1], top[i + 1]); }
            if (!open)
            {
                if (rt > 0) Cap(g, rt, hh, Vector3.up, seg, th0, thLen);
                if (rb > 0) Cap(g, rb, -hh, Vector3.down, seg, th0, thLen);
            }
            return g;
        }
        static void Cap(Geo g, float r, float y, Vector3 nn, int seg, float th0, float thLen)
        {
            int c = g.Vert(new Vector3(0, y, 0), nn); int first = g.v.Count;
            for (int i = 0; i <= seg; i++) { float th = th0 + i / (float)seg * thLen; g.Vert(new Vector3(r * Mathf.Sin(th), y, r * Mathf.Cos(th)), nn); }
            for (int i = 0; i < seg; i++) g.Tri(c, first + i, first + i + 1);
        }
        public static Geo Cone(float r = 1, float h = 1, int seg = 10) => Cyl(0, r, h, seg);

        /// <summary>three.js SphereGeometry(radius, widthSegments, heightSegments, phiStart, phiLength, thetaStart, thetaLength)</summary>
        public static Geo Sphere(float r = 1, int ws = 10, int hs = 8, float ph0 = 0, float phLen = EV.TAU, float th0 = 0, float thLen = EV.PI)
        {
            var g = new Geo(); var grid = new int[hs + 1, ws + 1];
            for (int iy = 0; iy <= hs; iy++)
            {
                float vv = iy / (float)hs;
                for (int ix = 0; ix <= ws; ix++)
                {
                    float u = ix / (float)ws;
                    var p = new Vector3(-r * Mathf.Cos(ph0 + u * phLen) * Mathf.Sin(th0 + vv * thLen), r * Mathf.Cos(th0 + vv * thLen), r * Mathf.Sin(ph0 + u * phLen) * Mathf.Sin(th0 + vv * thLen));
                    grid[iy, ix] = g.Vert(p, p.sqrMagnitude > 0 ? p.normalized : Vector3.up);
                }
            }
            for (int iy = 0; iy < hs; iy++)
                for (int ix = 0; ix < ws; ix++)
                {
                    int a = grid[iy, ix + 1], b = grid[iy, ix], c = grid[iy + 1, ix], d = grid[iy + 1, ix + 1];
                    if (iy != 0 || th0 > 0) g.Tri(a, b, d);
                    if (iy != hs - 1 || th0 + thLen < EV.PI) g.Tri(b, c, d);
                }
            return g;
        }

        /// <summary>three.js TorusGeometry(radius, tube, radialSegments, tubularSegments, arc) - ring lies in the XY plane.</summary>
        public static Geo Torus(float R = 1, float tube = .25f, int rs = 8, int ts = 24, float arc = EV.TAU)
        {
            var g = new Geo(); var grid = new int[rs + 1, ts + 1];
            for (int j = 0; j <= rs; j++)
                for (int i = 0; i <= ts; i++)
                {
                    float u = i / (float)ts * arc, vv = j / (float)rs * EV.TAU;
                    var p = new Vector3((R + tube * Mathf.Cos(vv)) * Mathf.Cos(u), (R + tube * Mathf.Cos(vv)) * Mathf.Sin(u), tube * Mathf.Sin(vv));
                    var c = new Vector3(R * Mathf.Cos(u), R * Mathf.Sin(u), 0);
                    grid[j, i] = g.Vert(p, (p - c).normalized);
                }
            for (int j = 1; j <= rs; j++)
                for (int i = 1; i <= ts; i++) { int a = grid[j, i - 1], b = grid[j - 1, i - 1], c = grid[j - 1, i], d = grid[j, i]; g.Tri(a, b, d); g.Tri(b, c, d); }
            return g;
        }

        public static Geo Plane(float w = 1, float h = 1)
        {
            var g = new Geo(); var nn = Vector3.forward;
            int a = g.Vert(new Vector3(-w / 2, -h / 2, 0), nn), b = g.Vert(new Vector3(w / 2, -h / 2, 0), nn), c = g.Vert(new Vector3(w / 2, h / 2, 0), nn), d = g.Vert(new Vector3(-w / 2, h / 2, 0), nn);
            g.Tri(a, b, c); g.Tri(a, c, d); return g;
        }
        public static Geo DoubleSided(Geo src)
        {
            var g = new Geo(); g.Append(src, Matrix4x4.identity); int o = g.v.Count;
            for (int i = 0; i < src.v.Count; i++) g.Vert(src.v[i], -src.n[i]);
            for (int i = 0; i < src.t.Count; i += 3) { g.t.Add(o + src.t[i]); g.t.Add(o + src.t[i + 2]); g.t.Add(o + src.t[i + 1]); }
            return g;
        }
        public static Geo Circle(float r = 1, int seg = 24)
        {
            var g = new Geo(); int c = g.Vert(Vector3.zero, Vector3.forward); int f = g.v.Count;
            for (int i = 0; i <= seg; i++) { float a = i / (float)seg * EV.TAU; g.Vert(new Vector3(Mathf.Cos(a) * r, Mathf.Sin(a) * r, 0), Vector3.forward); }
            for (int i = 0; i < seg; i++) g.Tri(c, f + i, f + i + 1);
            return g;
        }
        public static Geo Ring(float r0, float r1, int seg = 32)
        {
            var g = new Geo();
            for (int i = 0; i <= seg; i++) { float a = i / (float)seg * EV.TAU; g.Vert(new Vector3(Mathf.Cos(a) * r0, Mathf.Sin(a) * r0, 0), Vector3.forward); g.Vert(new Vector3(Mathf.Cos(a) * r1, Mathf.Sin(a) * r1, 0), Vector3.forward); }
            for (int i = 0; i < seg; i++) { int a = i * 2; g.Tri(a, a + 1, a + 3); g.Tri(a, a + 3, a + 2); }
            return g;
        }

        // flat-shaded regular polyhedra
        static Geo Poly(Vector3[] pts, int[] faces, float r)
        {
            var g = new Geo();
            for (int i = 0; i < faces.Length; i += 3)
            {
                Vector3 a = pts[faces[i]].normalized * r, b = pts[faces[i + 1]].normalized * r, c = pts[faces[i + 2]].normalized * r;
                g.FlatTri(a, b, c, (a + b + c));
            }
            return g;
        }
        public static Geo Octahedron(float r = 1)
        {
            var p = new[] { new Vector3(1, 0, 0), new Vector3(-1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, -1, 0), new Vector3(0, 0, 1), new Vector3(0, 0, -1) };
            var f = new[] { 0, 2, 4, 0, 4, 3, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 3, 1, 3, 4, 1, 4, 2 };
            return Poly(p, f, r);
        }
        public static Geo Icosahedron(float r = 1)
        {
            float t = (1 + Mathf.Sqrt(5)) / 2;
            var p = new[] { new Vector3(-1, t, 0), new Vector3(1, t, 0), new Vector3(-1, -t, 0), new Vector3(1, -t, 0), new Vector3(0, -1, t), new Vector3(0, 1, t), new Vector3(0, -1, -t), new Vector3(0, 1, -t), new Vector3(t, 0, -1), new Vector3(t, 0, 1), new Vector3(-t, 0, -1), new Vector3(-t, 0, 1) };
            var f = new[] { 0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1 };
            return Poly(p, f, r);
        }
        public static Geo Dodecahedron(float r = 1)
        {
            float t = (1 + Mathf.Sqrt(5)) / 2, q = 1 / t;
            var p = new[] { new Vector3(-1, -1, -1), new Vector3(-1, -1, 1), new Vector3(-1, 1, -1), new Vector3(-1, 1, 1), new Vector3(1, -1, -1), new Vector3(1, -1, 1), new Vector3(1, 1, -1), new Vector3(1, 1, 1),
                new Vector3(0, -q, -t), new Vector3(0, -q, t), new Vector3(0, q, -t), new Vector3(0, q, t), new Vector3(-q, -t, 0), new Vector3(-q, t, 0), new Vector3(q, -t, 0), new Vector3(q, t, 0),
                new Vector3(-t, 0, -q), new Vector3(t, 0, -q), new Vector3(-t, 0, q), new Vector3(t, 0, q) };
            var f = new[] { 3, 11, 7, 3, 7, 15, 3, 15, 13, 7, 19, 17, 7, 17, 6, 7, 6, 15, 17, 4, 8, 17, 8, 10, 17, 10, 6, 8, 0, 16, 8, 16, 2, 8, 2, 10, 0, 12, 1, 0, 1, 18, 0, 18, 16,
                6, 10, 2, 6, 2, 13, 6, 13, 15, 2, 16, 18, 2, 18, 3, 2, 3, 13, 18, 1, 9, 18, 9, 11, 18, 11, 3, 4, 14, 12, 4, 12, 0, 4, 0, 8, 11, 9, 5, 11, 5, 19, 11, 19, 7,
                19, 5, 14, 19, 14, 4, 19, 4, 17, 1, 12, 14, 1, 14, 5, 1, 5, 9 };
            return Poly(p, f, r);
        }

        /// <summary>Tube along a quadratic bezier (used for bows).</summary>
        public static Geo TubeBezier(Vector3 p0, Vector3 p1, Vector3 p2, int segs, float r, int rad)
        {
            var g = new Geo(); var grid = new int[segs + 1, rad + 1];
            for (int i = 0; i <= segs; i++)
            {
                float u = i / (float)segs;
                Vector3 p = (1 - u) * (1 - u) * p0 + 2 * (1 - u) * u * p1 + u * u * p2;
                Vector3 tg = (2 * (1 - u) * (p1 - p0) + 2 * u * (p2 - p1)).normalized;
                Vector3 nn = Vector3.Cross(tg, Vector3.right); if (nn.sqrMagnitude < 1e-4f) nn = Vector3.Cross(tg, Vector3.up); nn.Normalize();
                Vector3 bn = Vector3.Cross(tg, nn);
                for (int j = 0; j <= rad; j++) { float a = j / (float)rad * EV.TAU; Vector3 d = Mathf.Cos(a) * nn + Mathf.Sin(a) * bn; grid[i, j] = g.Vert(p + d * r, d); }
            }
            for (int i = 0; i < segs; i++) for (int j = 0; j < rad; j++) { g.Tri(grid[i, j], grid[i + 1, j], grid[i + 1, j + 1]); g.Tri(grid[i, j], grid[i + 1, j + 1], grid[i, j + 1]); }
            return g;
        }

        public static Matrix4x4 TRS(float x, float y, float z, float rx = 0, float ry = 0, float rz = 0, float sx = 1, float sy = 1, float sz = 1)
            => Matrix4x4.TRS(new Vector3(x, y, z), EV.EulerXYZ(rx, ry, rz), new Vector3(sx, sy, sz));

        static readonly Dictionary<string, Mesh> meshCache = new Dictionary<string, Mesh>();
        public static Mesh Cached(string key, System.Func<Geo> make)
        {
            if (!meshCache.TryGetValue(key, out var m) || m == null) { m = make().ToMesh(key); meshCache[key] = m; }
            return m;
        }
    }

    /// <summary>Merges coloured primitives into meshes, one submesh per colour, chunked spatially so they cull.</summary>
    public class StaticBatch
    {
        readonly Dictionary<long, Dictionary<Color32, Geo>> chunks = new Dictionary<long, Dictionary<Color32, Geo>>();
        readonly float chunk;
        public StaticBatch(float chunkSize = 200) { chunk = chunkSize; }
        public void Add(Geo g, Color col, Matrix4x4 m, float shadeJitter = .06f)
        {
            Vector3 p = m.MultiplyPoint3x4(Vector3.zero);
            long key = ((long)Mathf.FloorToInt(p.x / chunk) << 20) ^ (long)(Mathf.FloorToInt(p.z / chunk) & 0xFFFFF);
            if (!chunks.TryGetValue(key, out var byCol)) chunks[key] = byCol = new Dictionary<Color32, Geo>();
            float s = 1 + (EV.Rnd() - .5f) * shadeJitter;
            Color32 c = new Color(Mathf.Clamp01(col.r * s), Mathf.Clamp01(col.g * s), Mathf.Clamp01(col.b * s), 1);
            // quantise a little so near-identical shades share a submesh
            c.r = (byte)(c.r & 0xFC); c.g = (byte)(c.g & 0xFC); c.b = (byte)(c.b & 0xFC);
            if (!byCol.TryGetValue(c, out var acc)) byCol[c] = acc = new Geo();
            acc.Append(g, m);
        }
        public void Build(Transform parent, string name, bool shadows = true)
        {
            foreach (var kv in chunks)
            {
                var go = new GameObject(name); go.transform.SetParent(parent, false);
                var mesh = new Mesh { name = name, indexFormat = IndexFormat.UInt32 };
                var verts = new List<Vector3>(); var norms = new List<Vector3>(); var mats = new List<Material>(); var subs = new List<List<int>>();
                foreach (var cg in kv.Value)
                {
                    int o = verts.Count; verts.AddRange(cg.Value.v); norms.AddRange(cg.Value.n);
                    var tris = new List<int>(cg.Value.t.Count); foreach (var i in cg.Value.t) tris.Add(i + o);
                    subs.Add(tris); mats.Add(Mats.Lit(cg.Key));
                }
                mesh.SetVertices(verts); mesh.SetNormals(norms); mesh.subMeshCount = subs.Count;
                for (int i = 0; i < subs.Count; i++) mesh.SetTriangles(subs[i], i);
                mesh.RecalculateBounds();
                go.AddComponent<MeshFilter>().sharedMesh = mesh;
                var mr = go.AddComponent<MeshRenderer>(); mr.sharedMaterials = mats.ToArray();
                mr.shadowCastingMode = shadows ? ShadowCastingMode.On : ShadowCastingMode.Off;
            }
            chunks.Clear();
        }
    }
}
