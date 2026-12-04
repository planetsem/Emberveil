// PROPS: procedural weapons, shields, bows and the glider, in the shapes and colours of the browser build's
// fallback models. Every model is built along +Y with the grip at the origin (like the hero's sword group).
using UnityEngine;

namespace Emberveil
{
    public static class Props
    {
        static Material L(int hex, float s = .14f) => Mats.Lit(hex, s);
        public static Transform Root(string name) => Rig.Group(WorldView.JSRoot, 0, 0, 0, name);

        public static Transform Weapon(string id, Material steelOverride = null)
        {
            var g = Root("weapon_" + id); var d = Items.ITEMS.TryGetValue(id, out var dd) ? dd : null;
            string m = d != null ? d.model : "sword";
            var steel = steelOverride ?? L(m == "rusty" ? 0xb58a6a : m == "royal" ? 0xe9d6a0 : 0xdfe6ee, .55f);
            var leather = L(0x7a4e2e); var gold = L(m == "royal" ? 0xc4361f : 0xd9a441, .5f);
            if (m == "axe" || m == "boneaxe" || m == "greataxe")
            {
                bool big = m == "greataxe"; float len = big ? 1.5f : 1.0f;
                Rig.Part(g, Rig.Cyl(.035f, .04f, len, 8), L(0x6b4329), 0, len / 2 - .15f, 0);
                var headMat = m == "boneaxe" ? L(0xe8dcc0) : steel;
                var h = Rig.Part(g, Rig.Box(big ? .55f : .36f, big ? .42f : .3f, .05f), headMat, big ? .22f : .15f, len - .3f, 0);
                if (big) Rig.Part(g, Rig.Box(.3f, .3f, .05f), headMat, -.18f, len - .3f, 0);
                return g;
            }
            float bl = m == "dagger" ? .45f : (m == "claymore" || m == "royal") ? 1.35f : .88f, bw = (m == "claymore" || m == "royal") ? .11f : m == "dagger" ? .06f : .075f;
            Rig.Part(g, Rig.Cyl(.03f, .03f, (m == "claymore" || m == "royal") ? .4f : .22f, 8), leather, 0, -.02f, 0);
            Rig.Part(g, Rig.Sph(.045f, 8, 6), gold, 0, -.14f, 0);
            Rig.Part(g, Rig.Box(m == "dagger" ? .16f : .3f, .05f, .07f), gold, 0, .1f, 0);
            var blade = Rig.Part(g, Rig.Box(bw, bl, .022f), steel, 0, .12f + bl / 2, 0); blade.name = "blade";
            var tip = Rig.Part(g, Rig.Cone(bw * .7f, .12f, 4), steel, 0, .12f + bl + .06f, 0); Rig.Rot(tip, 0, Mathf.PI / 4, 0);
            if (m == "royal") Rig.Part(g, Rig.Box(.02f, bl * .8f, .03f), Mats.Glow(0xff8a3d), 0, .12f + bl / 2, 0, false);
            return g;
        }
        public static float BladeLen(string id)
        {
            var d = id != null && Items.ITEMS.TryGetValue(id, out var dd) ? dd : null; string m = d != null ? d.model : "sword";
            return m == "dagger" ? .6f : (m == "claymore" || m == "royal") ? 1.5f : m == "greataxe" ? 1.3f : m == "axe" || m == "boneaxe" ? .9f : 1.05f;
        }

        public static Transform Shield(string id)
        {
            var g = Root("shield_" + id);
            int face, emb; float r = .36f; bool square = false, tall = false, spikes = false;
            switch (id)
            {
                case "shield_wood": face = 0x9a6a3e; emb = 0x6b4329; break;
                case "shield_bone": face = 0xe8dcc0; emb = 0x9a8a70; r = .3f; break;
                case "shield_soldier": face = 0x3f6aa0; emb = 0xe9c46a; square = true; break;
                case "shield_spiked": face = 0x7a4e2e; emb = 0xcfd6de; spikes = true; break;
                case "shield_barb": face = 0x6b4329; emb = 0xc8433a; r = .42f; break;
                case "shield_tower": face = 0xe8dcc0; emb = 0x5a4a3a; tall = true; break;
                default: face = 0xefe6cf; emb = 0xc8433a; break; // traveler
            }
            // the disc faces +X like the hero's original shield (rotation.z = PI/2 on a Y cylinder)
            if (square || tall)
            {
                Rig.Part(g, Rig.Box(.06f, tall ? 1.1f : .7f, tall ? .62f : .56f), L(face), 0, tall ? -.1f : 0, 0);
                Rig.Part(g, Rig.Box(.07f, tall ? 1.14f : .74f, .05f), L(0xb9c0c8, .5f), 0, tall ? -.1f : 0, 0);
            }
            else
            {
                var sd = Rig.Part(g, Rig.Cyl(r, r, .06f, 18), L(face), 0, 0, 0); Rig.Rot(sd, 0, 0, Mathf.PI / 2);
                var rim = Rig.Part(g, Rig.Torus(r, .03f, 6, 22), L(0xdfe6ee, .5f), 0, 0, 0); Rig.Rot(rim, 0, Mathf.PI / 2, 0);
            }
            var em = Rig.Part(g, "shemb", () => MeshKit.DoubleSided(MeshKit.Circle(.14f, 4)), L(emb), .036f, 0, 0); Rig.Rot(em, 0, Mathf.PI / 2, 0);
            if (spikes) for (int i = 0; i < 6; i++) { float a = i / 6f * EV.TAU; var c = Rig.Part(g, Rig.Cone(.04f, .14f, 5), L(0xcfd6de, .5f), .06f, Mathf.Cos(a) * .26f, Mathf.Sin(a) * .26f); Rig.Rot(c, 0, 0, -Mathf.PI / 2); }
            return g;
        }

        public static Transform Bow(string id)
        {
            var g = Root("bow_" + id); var d = Items.ITEMS.TryGetValue(id ?? "", out var dd) ? dd : null; int tint = d != null && d.tint != 0 ? d.tint : 0x8a5a35;
            if (d != null && d.xbow)
            {
                Rig.Part(g, Rig.Box(.08f, .7f, .08f), L(0x7a4e2e), 0, 0, 0);
                var prod = Rig.Part(g, "xprod", () => MeshKit.TubeBezier(new Vector3(-.4f, 0, 0), new Vector3(0, 0, .18f), new Vector3(.4f, 0, 0), 10, .025f, 5), L(tint, .4f), 0, .28f, 0);
                Rig.Part(g, Rig.Box(.8f, .006f, .006f), Mats.Glow(0xeeeeee), 0, .28f, 0, false);
                return g;
            }
            Rig.Part(g, "bowarc", () => MeshKit.TubeBezier(new Vector3(0, -.62f, 0), new Vector3(0, 0, .32f), new Vector3(0, .62f, 0), 12, .025f, 6), L(tint), 0, 0, 0);
            var s = Rig.Part(g, Rig.Cyl(.006f, .006f, 1.24f, 3), Mats.Glow(0xeeeeee), 0, 0, 0, false); s.name = "string";
            return g;
        }

        public static Transform Glider()
        {
            var g = Root("glider");
            var sail = MeshKit.Cached("sail", () =>
            {
                var geo = new Geo(); int nx = 12, ny = 2; float W = 2.8f, H = 1.3f;
                for (int j = 0; j <= ny; j++) for (int i = 0; i <= nx; i++)
                    {
                        float x = -W / 2 + W * i / nx, y = H / 2 - H * j / ny;
                        geo.Vert(new Vector3(x, y - Mathf.Abs(x) * .12f, -Mathf.Cos(x / 1.4f * 1.2f) * .35f), Vector3.forward);
                    }
                for (int j = 0; j < ny; j++) for (int i = 0; i < nx; i++) { int a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, dd = c + 1; geo.Tri(a, c, b); geo.Tri(b, c, dd); }
                return MeshKit.DoubleSided(geo);
            });
            var sm = Rig.Part(g, sail, Mats.Lit(0xf1e4c4), 0, 0, 0); Rig.Rot(sm, -Mathf.PI / 2 + .25f, 0, 0);
            var st = Rig.Part(g, "sailstripe", () => MeshKit.DoubleSided(MeshKit.Box(2.82f, .26f, .01f)), Mats.Lit(0xb9442f), 0, -.05f, -.22f); Rig.Rot(st, -Mathf.PI / 2 + .25f, 0, 0);
            foreach (int s in new[] { -1, 1 }) { var h = Rig.Part(g, Rig.Cyl(.018f, .018f, .95f, 4), L(0x8a5a35), s * .32f, -.48f, 0); Rig.Rot(h, 0, 0, s * .3f); }
            return g;
        }

        /// <summary>Small hand-held tools for villagers.</summary>
        public static Transform Tool(string kind)
        {
            var g = Root("tool_" + kind);
            switch (kind)
            {
                case "sickle": Rig.Part(g, Rig.Cyl(.02f, .02f, .35f, 6), L(0x6b4329), 0, .1f, 0); { var b = Rig.Part(g, Rig.Torus(.14f, .012f, 4, 12), L(0xcfd6de, .5f), .12f, .3f, 0); } break;
                case "can": Rig.Part(g, Rig.Cyl(.1f, .12f, .22f, 10), L(0x6f8a5a, .4f), 0, -.15f, 0); break;
                case "basket": Rig.Part(g, Rig.Cyl(.16f, .12f, .18f, 10), L(0xb08a4a), 0, -.18f, 0); break;
                case "axe": Rig.Part(g, Rig.Cyl(.025f, .025f, .8f, 6), L(0x6b4329), 0, .3f, 0); Rig.Part(g, Rig.Box(.22f, .16f, .03f), L(0xcfd6de, .5f), .1f, .62f, 0); break;
                case "book": Rig.Part(g, Rig.Box(.18f, .04f, .24f), L(0x6a2f2a), 0, 0, 0); break;
                case "torch": Rig.Part(g, Rig.Cyl(.03f, .025f, .6f, 6), L(0x6b4329), 0, .25f, 0); { var f = Rig.Part(g, Rig.Cone(.07f, .2f, 6), Mats.Glow(0xffa030), 0, .62f, 0, false); f.name = "flame"; } break;
                case "crate": Rig.Part(g, Rig.Box(.5f, .4f, .4f), L(0x9a6a3e), 0, 0, 0); break;
                case "hammer": Rig.Part(g, Rig.Cyl(.02f, .02f, .4f, 6), L(0x6b4329), 0, .15f, 0); Rig.Part(g, Rig.Box(.16f, .07f, .07f), L(0x5a5f66, .5f), 0, .36f, 0); break;
                case "mug": Rig.Part(g, Rig.Cyl(.06f, .055f, .14f, 10), L(0x8a5a35), 0, 0, 0); break;
                case "lantern": Rig.Part(g, Rig.Cyl(.08f, .1f, .18f, 6), Mats.Glow(0xffc86a), 0, -.15f, 0, false); break;
                case "hoe": Rig.Part(g, Rig.Cyl(.025f, .025f, 1.6f, 6), L(0x6b4329), 0, .3f, 0); break;
            }
            return g;
        }
    }
}
