// NPCS: dialogue (typewriter box with options), item-get panel, Maren, Pip, Captain Orrin, the ten villagers,
// their side activities (race, archery range, training mannequin) and the hearthstone. Port of src/50_game.js.
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Emberveil
{
    /// <summary>Dialogue box. Coroutines: yield return Dialog.Say(...) / Dialog.Ask(...) then read Dialog.result.</summary>
    public static class Dialog
    {
        public static string who, text; public static string[] lines, opts; public static int i, shown, result; public static bool typing, open, showOpts;
        public static string getIcon, getTitle, getDesc; static float getT0; static bool getDone;
        public static string Rich(string s) => s.Replace("<em>", "<color=#ffcf7a>").Replace("</em>", "</color>");
        static string Plain(string s) => System.Text.RegularExpressions.Regex.Replace(s, "<[^>]+>", "");
        public static IEnumerator Say(string w, params string[] l) => Run(w, l, null);
        public static IEnumerator Ask(string w, string[] l, string[] o) => Run(w, l, o);
        static IEnumerator Run(string w, string[] l, string[] o)
        {
            G.dialog = true; if (P.aim) Hero.AimEnd(false); Inp.atk = Inp.shield = false;
            who = w; lines = l; opts = o; i = -1; result = -1; open = true; Next();
            while (open) yield return null;
            yield return new WaitForSecondsRealtime(.06f); if (!open && !G.getOpen) G.dialog = false;
        }
        static float typeT;
        static void Next()
        {
            if (typing) { typing = false; shown = int.MaxValue; ShowOpts(); return; }
            if (opts != null && i == lines.Length - 1) return;
            i++; if (i >= lines.Length) { Close(-1); return; }
            showOpts = false; typing = true; shown = 0; typeT = 0;
        }
        static void ShowOpts() { showOpts = opts != null && i == lines.Length - 1; if (showOpts) GameInput.Lock(false); }
        static void Close(int k) { result = k; open = false; }
        public static string Current => i >= 0 && i < lines.Length ? (typing ? Plain(lines[i]).Substring(0, Mathf.Min(shown, Plain(lines[i]).Length)) : Rich(lines[i])) : "";
        public static void Tick(float dt)
        {
            if (!open || !typing) return; typeT += dt;
            while (typeT > .022f && typing) { typeT -= .022f; shown += 2; if (shown % 6 == 0) Sfx.Talk(); if (shown >= Plain(lines[i]).Length) { typing = false; ShowOpts(); } }
        }
        public static void Choose(int k) { if (open && showOpts && k >= 0 && k < opts.Length) Close(k); }
        public static void Click() { if (G.getOpen) { CloseGet(); return; } if (open && !(showOpts && !typing)) Next(); }
        public static void HandleInput()
        {
            if (GameInput.Down(KeyCode.E) || GameInput.Down(KeyCode.Space) || GameInput.Down(KeyCode.Return) || GameInput.Down(KeyCode.KeypadEnter)) Click();
            if (open && showOpts) for (int k = 0; k < opts.Length && k < 9; k++) if (GameInput.Down(KeyCode.Alpha1 + k) || GameInput.Down(KeyCode.Keypad1 + k)) Choose(k);
        }
        public static IEnumerator ShowGet(string icon, string title, string desc)
        {
            G.getOpen = true; G.dialog = true; Inp.atk = Inp.shield = false; Sfx.Get();
            getIcon = icon; getTitle = title; getDesc = desc; getT0 = Time.unscaledTime; getDone = false;
            while (!getDone) yield return null;
            yield return new WaitForSecondsRealtime(.06f); if (!open && !G.getOpen) G.dialog = false;
        }
        public static void CloseGet() { if (Time.unscaledTime - getT0 < .7f) return; getDone = true; G.getOpen = false; }
    }

    /// <summary>A simple procedural person: robe body, head, arms on pivots (so we can animate chores).</summary>
    public class Person
    {
        public Transform g, body, head, armL, armR, handL, handR, tool; public string clip; public float yaw0, ph = EV.Rand(0, 10);
        public static Person Make(Transform parent, int robe, int skin = 0xe9bf98, int hair = 0, bool bun = false, int cap = -1, bool stache = false, bool staff = false, float wide = 1, int belt = 0x5a3a22)
        {
            var p = new Person(); p.g = Rig.Group(parent, 0, 0, 0, "person"); p.body = Rig.Group(p.g, 0, 0, 0, "body");
            Rig.Part(p.body, Rig.Cyl(.28f * wide, .5f * wide, 1.25f, 14), Mats.Lit(robe), 0, .62f, 0);
            Rig.Part(p.body, Rig.Cyl(.3f * wide, .3f * wide, .1f, 14), Mats.Lit(belt), 0, .95f, 0);
            p.head = Rig.Group(p.body, 0, 1.5f, 0, "head");
            Rig.Part(p.head, Rig.Sph(.25f, 16, 12), Mats.Lit(skin), 0, 0, 0);
            foreach (int s in new[] { -1, 1 }) Rig.Part(p.head, Rig.Sph(.03f, 6, 5), Mats.Lit(0x1b1512), s * .085f, .02f, .23f, false);
            if (hair != 0) Rig.Rot(Rig.Part(p.head, "hair", () => MeshKit.Sphere(.27f, 14, 10, 0, EV.TAU, 0, Mathf.PI * .5f), Mats.Lit(hair), 0, .03f, -.03f), -.3f, 0, 0);
            if (bun) Rig.Part(p.head, Rig.Sph(.13f, 10, 8), Mats.Lit(hair), 0, .2f, -.2f);
            if (cap >= 0) { Rig.Part(p.head, Rig.Cyl(.27f, .27f, .12f, 14), Mats.Lit(cap), 0, .17f, 0); Rig.Part(p.head, Rig.Box(.3f, .03f, .18f), Mats.Lit(cap), 0, .13f, .25f); }
            if (stache) Rig.Part(p.head, Rig.Box(.2f, .05f, .05f), Mats.Lit(hair != 0 ? hair : 0x5a3a22), 0, -.08f, .24f);
            for (int k = 0; k < 2; k++)
            {
                int s = k == 0 ? -1 : 1; var sh = Rig.Group(p.body, s * .3f * wide, 1.28f, .02f, s < 0 ? "armL" : "armR");
                Rig.Part(sh, Rig.Cyl(.07f, .06f, .6f, 8), Mats.Lit(robe), 0, -.3f, 0);
                var hand = Rig.Group(sh, 0, -.62f, 0, "hand"); Rig.Part(hand, Rig.Sph(.06f, 8, 6), Mats.Lit(skin), 0, 0, 0);
                if (s < 0) { p.armL = sh; p.handL = hand; } else { p.armR = sh; p.handR = hand; }
            }
            if (staff) { Rig.Part(p.g, Rig.Cyl(.03f, .035f, 1.8f, 6), Mats.Lit(0x6b4329), .5f, .9f, .2f); Rig.Part(p.g, Rig.Sph(.09f, 8, 6), Mats.Glow(0xffb060), .5f, 1.82f, .2f, false); }
            return p;
        }
        public Transform Hold(string kind, bool left = false)
        {
            var t = Props.Tool(kind); var h = left ? handL : handR;
            if (kind == "crate") { t.SetParent(body, false); t.localPosition = new Vector3(0, 1.05f, .42f); }
            else { t.SetParent(h, false); t.localPosition = Vector3.zero; if (kind == "book" || kind == "mug") t.localPosition = new Vector3(0, 0, .06f); else if (kind != "lantern" && kind != "can" && kind != "basket") Rig.Rot(t, Mathf.PI / 2, 0, 0); }
            tool = t; return t;
        }
        // procedural chores: arm and body motion per clip name
        public void Animate(float t, string c)
        {
            float s = Mathf.Sin(t * 2 + ph), f = Mathf.Sin(t * 5 + ph), aL = 0, aR = 0, zL = .2f, zR = -.2f, lean = 0, bob = 0, turn = 0;
            switch (c)
            {
                case "Harvest": lean = .35f + s * .08f; aR = -1.1f + f * .4f; aL = -.6f; break;
                case "Water": lean = .15f; aR = -.9f + s * .15f; break;
                case "Plant": lean = .55f + s * .1f; aR = -1.3f + f * .3f; aL = -1.0f + f * .2f; break;
                case "Chop": { float k = Mathf.Repeat(t * .9f + ph, 1); float sw = k < .7f ? -2.6f * (k / .7f) : -2.6f + 3.4f * ((k - .7f) / .3f); aR = aL = Mathf.Max(-2.6f, Mathf.Min(.8f, sw)); lean = k > .7f ? .3f : 0; zL = .05f; zR = -.05f; } break;
                case "SitTalk": bob = -.42f; aR = -.6f + s * .25f; aL = -.5f; break;
                case "Dance": bob = Mathf.Abs(Mathf.Sin(t * 4 + ph)) * .12f; turn = t * 1.6f; aR = -2.4f + f * .4f; aL = -2.4f - f * .4f; zL = .6f; zR = -.6f; break;
                case "Torch": aR = -1.6f; break;
                case "Carry": aR = aL = -1.2f; zL = .05f; zR = -.05f; bob = Mathf.Abs(Mathf.Sin(t * 6)) * .04f; break;
                case "Fix": { float k = Mathf.Abs(Mathf.Sin(t * 3.4f + ph)); aR = -1.8f + k * 1.2f; lean = .3f; aL = -.8f; } break;
                case "Lean": lean = -.08f; aR = -1.4f + s * .1f; aL = .1f; break;
                case "Talk": aR = -.5f + s * .35f; aL = -.25f - f * .1f; break;
                case "FoldArms": aR = aL = -1.2f; zL = -.9f; zR = .9f; break;
                case "Block": aR = -1.3f; aL = -1.5f; zL = .4f; break;
                case "Hit": lean = -.35f; aR = .2f; aL = .2f; break;
                default: aR = s * .05f; aL = -s * .05f; break; // Idle
            }
            body.localPosition = new Vector3(0, bob + Mathf.Sin(t * 1.7f + ph) * .01f, 0);
            Rig.Rot(body, lean, turn, 0); head.localRotation = EV.EulerXYZ(-lean * .5f, Mathf.Sin(t * .6f + ph) * .25f, 0);
            Rig.Rot(armL, aL, 0, zL); Rig.Rot(armR, aR, 0, zR);
            if (tool != null && tool.parent != body && (tool.name == "tool_lantern" || tool.name == "tool_can" || tool.name == "tool_basket")) tool.rotation = JSRot();
            if (tool != null) { var fl = tool.Find("flame"); if (fl) fl.localScale = new Vector3(1 + Mathf.Sin(t * 13) * .12f, 1 + Mathf.Sin(t * 17) * .2f, 1); }
        }
        Quaternion JSRot() => WorldView.JSRoot.rotation;
    }

    public class VDef { public string id, name, title, clip, tool; public float ax, az, yaw; public float[] to; public bool left; public System.Func<Villager, IEnumerator> talk; public int robe, hair, cap = -1; public bool stache; }
    public class Villager { public VDef d; public Person p; public string clip; public Vector2 from; public Vector2? to; public float k, dir = 1, yaw0; public bool talking, dummy; public Inter inter; public int hitN; public float lastHit, backT; }

    public static class Npcs
    {
        public static readonly Dictionary<string, Person> NPCS = new Dictionary<string, Person>();
        public static readonly List<Villager> VILLAGERS = new List<Villager>();
        static Transform root;
        static float VX => World.VILLAGE.x; static float VZ => World.VILLAGE.y;

        public static void Build(Transform jsRoot)
        {
            root = jsRoot;
            Place("maren", Person.Make(root, 0x6d5a7a, 0xe0b48c, 0xe8e4dc, bun: true, staff: true), World.NPCSPOTS["maren"], "Idle");
            Place("pip", Person.Make(root, 0xd9893a, hair: 0x6b4329, cap: 0x6b4329, stache: true, wide: 1.25f, belt: 0x3a2a20), World.NPCSPOTS["pip"], "Talk");
            Place("guard", Person.Make(root, 0x8a8f98, cap: 0x6a6f78), World.NPCSPOTS["guard"], "FoldArms");
            NPCS["pip"].Hold("lantern", true);
            var sp = World.NPCSPOTS;
            Game.AddInter(new Inter { x = sp["maren"].x, z = sp["maren"].z, y = World.VY + 1, r = 3, label = () => "Talk to Elder Maren", co = () => TalkNPC("maren", TalkMaren()) });
            Game.AddInter(new Inter { x = sp["pip"].x, z = sp["pip"].z, y = World.VY + 1, r = 3, label = () => "Talk to Pip", co = () => TalkNPC("pip", TalkPip()) });
            Game.AddInter(new Inter { x = VX + 7, z = VZ - 48, y = World.GroundH(VX + 7, VZ - 48) + 1, r = 3, label = () => "Talk to Captain Orrin", co = () => TalkNPC("guard", TalkGuard()) });
            Game.AddInter(new Inter { x = VX - 4, z = VZ + 12, y = World.VY + 1, r = 2.6f, label = () => "Rest at the hearthstone", act = () => { P.hp = P.maxHp; P.sta = P.maxSta; G.checkpoint = "village"; Sfx.Heart(); Hud.Toast("Health restored · checkpoint set"); Game.SaveGame(); } });
            AddVillagers();
        }
        static void Place(string id, Person p, World.Spot s, string clip)
        {
            p.g.localPosition = new Vector3(s.x, World.GroundH(s.x, s.z), s.z); p.g.localRotation = EV.Yaw(s.yaw); p.yaw0 = s.yaw; p.clip = clip; World.AddCol(s.x, s.z, .5f); NPCS[id] = p;
        }
        static IEnumerator TalkNPC(string id, IEnumerator body)
        {
            var n = NPCS[id]; var pos = n.g.localPosition; string c = n.clip;
            n.g.localRotation = EV.Yaw(Mathf.Atan2(P.pos.x - pos.x, P.pos.z - pos.z)); P.yaw = Mathf.Atan2(pos.x - P.pos.x, pos.z - P.pos.z); n.clip = "Talk";
            try { yield return body; } finally { n.clip = c; n.g.localRotation = EV.Yaw(n.yaw0); }
        }

        static readonly VDef[] VDEF = {
            new VDef { id = "hollis", name = "Hollis", title = "farmer", ax = 41, az = -37, clip = "Harvest", yaw = 0, tool = "sickle", talk = v => TalkHollis(), robe = 0x7a8a4a, hair = 0x6b4329, cap = 0xc8a860 },
            new VDef { id = "wren", name = "Wren", title = "gardener", ax = 47, az = -33, clip = "Water", yaw = 1.2f, tool = "can", talk = v => TalkWren(), robe = 0x5f8a6a, hair = 0xb0603a },
            new VDef { id = "tobin", name = "Tobin", title = "runner", ax = 44, az = -28, clip = "Plant", yaw = 2.4f, tool = "basket", left = true, talk = v => TalkTobin(), robe = 0x8aa0c0, hair = 0x3a2a20 },
            new VDef { id = "bram", name = "Bram", title = "woodcutter", ax = -18, az = 4, clip = "Chop", yaw = -1.6f, tool = "axe", talk = v => TalkBram(), robe = 0x8a3a2a, hair = 0x4a2a1a, stache = true },
            new VDef { id = "ysolde", name = "Old Ysolde", title = "storyteller", ax = -6, az = 13, clip = "SitTalk", yaw = 2.8f, tool = "book", left = true, talk = v => TalkYsolde(), robe = 0x4a4a6a, hair = 0xdedad0 },
            new VDef { id = "lira", name = "Lira", title = "dancer", ax = -2.5f, az = 14, clip = "Dance", yaw = 3.6f, talk = v => TalkLira(), robe = 0xc04a6a, hair = 0x2a1a14 },
            new VDef { id = "vela", name = "Sentry Vela", title = "night watch", ax = 4, az = -20, clip = "Torch", yaw = 3.1f, tool = "torch", talk = v => TalkVela(), robe = 0x5a6070, hair = 0x8a5a35, cap = 0x6a6f78 },
            new VDef { id = "dov", name = "Dov", title = "porter", ax = 8, az = 6, to = new float[] { -8, 6 }, clip = "Carry", yaw = 0, tool = "crate", talk = v => TalkDov(), robe = 0x9a7a5a, hair = 0x3a2a20 },
            new VDef { id = "garrick", name = "Garrick", title = "smith", ax = 10, az = 16, clip = "Fix", yaw = -.6f, tool = "hammer", talk = v => TalkGarrick(), robe = 0x4a3a30, hair = 0x2a1a14, stache = true },
            new VDef { id = "mira", name = "Mira", title = "innkeeper", ax = 20, az = 2, clip = "Lean", yaw = 1.4f, tool = "mug", talk = v => TalkMira(), robe = 0xa0603a, hair = 0xc08a3a },
        };
        static Vector2 VillagerSpot(float x, float z)
        {
            for (float r = 0; r < 12; r += .8f) for (float a = 0; a < EV.TAU; a += .7f)
                {
                    float px = x + Mathf.Cos(a) * r, pz = z + Mathf.Sin(a) * r;
                    if (Mathf.Abs(World.GetFloor(px, pz, World.GroundH(px, pz) + 3) - World.GroundH(px, pz)) < .15f && !World.BOXES.Exists(b => px > b.x0 - .8f && px < b.x1 + .8f && pz > b.z0 - .8f && pz < b.z1 + .8f)) return new Vector2(px, pz);
                }
            return new Vector2(x, z);
        }
        static void AddVillagers()
        {
            foreach (var d in VDEF)
            {
                var sp = VillagerSpot(VX + d.ax, VZ + d.az);
                var p = Person.Make(root, d.robe, hair: d.hair, cap: d.cap, stache: d.stache); Rig.Scale(p.g, .95f);
                p.g.localPosition = new Vector3(sp.x, World.GroundH(sp.x, sp.y), sp.y); p.g.localRotation = EV.Yaw(d.yaw); Game.PROPS.Add(p.g);
                var v = new Villager { d = d, p = p, clip = d.clip, from = sp, yaw0 = d.yaw };
                if (d.to != null) v.to = VillagerSpot(VX + d.to[0], VZ + d.to[1]); else World.AddCol(sp.x, sp.y, .45f, p.g.localPosition.y + 1.8f);
                if (d.tool != null) p.Hold(d.tool, d.left);
                if (d.clip == "SitTalk") Rig.Part(p.g, Rig.Cyl(.24f, .27f, .42f, 12), Mats.Lit(0x8a6a44), 0, .21f, -.12f);
                v.inter = Game.AddInter(new Inter { x = sp.x, z = sp.y, y = p.g.localPosition.y + 1, r = 2.6f, label = () => $"Talk to {d.name}", co = () => TalkVillager(v) });
                VILLAGERS.Add(v);
            }
            // Maren holds a hoe (handle only), like the browser build
            NPCS["maren"].Hold("hoe");
            // training mannequin
            {
                var sp = VillagerSpot(VX + 9, VZ - 15);
                var p = Person.Make(root, 0xb89468, 0xb89468); p.g.localPosition = new Vector3(sp.x, World.GroundH(sp.x, sp.y), sp.y); p.g.localRotation = EV.Yaw(Mathf.PI); p.yaw0 = Mathf.PI;
                var sh = Props.Shield("shield_traveler"); sh.SetParent(p.handL, false); sh.localPosition = new Vector3(-.05f, 0, .1f);
                Game.PROPS.Add(p.g); World.AddCol(sp.x, sp.y, .45f, p.g.localPosition.y + 1.8f);
                var v = new Villager { p = p, clip = "Block", dummy = true, from = sp, yaw0 = Mathf.PI }; VILLAGERS.Add(v);
                v.inter = Game.AddInter(new Inter { x = sp.x, z = sp.y, y = p.g.localPosition.y + 1, r = 2.4f, label = () => G.challenge != null ? "Training…" : "Training: 10 hits in 8 s", act = () => StartDummyTrial(v) });
            }
        }
        static IEnumerator TalkVillager(Villager v)
        {
            var p = v.p.g.localPosition; v.talking = true; v.p.g.localRotation = EV.Yaw(Mathf.Atan2(P.pos.x - p.x, P.pos.z - p.z)); P.yaw = Mathf.Atan2(p.x - P.pos.x, p.z - P.pos.z);
            v.clip = v.d.clip == "SitTalk" ? "SitTalk" : "Talk";
            try { yield return v.d.talk(v); } finally { v.talking = false; v.p.g.localRotation = EV.Yaw(v.yaw0); v.clip = v.d.clip; Game.SaveGame(); }
        }

        // ---------- helpers ----------
        static void Pay(int n) { G.gems += n; Hud.BumpGems(); Sfx.Chest(); Hud.Toast($"+{n} gems"); }
        static bool Spend(int n) { if (G.gems < n) { Hud.Toast("Not enough gems"); return false; } G.gems -= n; Hud.BumpGems(); Sfx.Gem(); return true; }
        static bool Has(string id, int n) => Items.Mat(id) >= n;
        static float Q(string k) => G.V(k);
        static void SetQ(string k, float v) => G.qv[k] = v;
        public static string Bearing(float x, float z)
        {
            float a = Mathf.Atan2(x - P.pos.x, -(z - P.pos.z)); string[] n = { "north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west" };
            return n[((EV.Round(a / (Mathf.PI / 4)) % 8) + 8) % 8];
        }

        // ---------- Maren, Pip, guard ----------
        static IEnumerator TalkGuard()
        {
            if (G.bossDone) yield return Dialog.Say("Captain Orrin", "The skeletons have gone quiet since the Spire lit up again. Whatever you did, thank you.");
            else if (G.IsNight) yield return Dialog.Say("Captain Orrin", "Stay close to the lanterns after dark. The wisps don't like the light.", "Out in the wilds they come for anyone alone.");
            else yield return Dialog.Say("Captain Orrin", "Halt! ...Oh, it's you. Good to see you on your feet.", "Skeleton warbands roam closer every week. If you head out, keep your shield up and <em>block just as they swing</em>. It throws them off balance.");
        }
        static IEnumerator TalkMaren()
        {
            float main = G.Q("main");
            if (main == 0)
            {
                yield return Dialog.Say("Elder Maren", "Ah, you're awake. The fever finally broke.",
                    "Look around you, child. The grass greys at the edges and the nights grow longer. <em>The Ember is fading.</em>",
                    "For a thousand years it burned atop the Spire and kept these wilds alive. Now something hollow sits there, drinking its light.",
                    "Four shrines still hold <em>shards of the Ember</em>. Gather all four, and the barrier around the Spire will let you pass.",
                    "You'll need a way to cross this land. Here, take my old sailcloth.");
                Hero.HasGlider = true; yield return Dialog.ShowGet("glider", "Windsail", "Jump, then press Jump again in the air to glide. Gliding uses stamina.");
                yield return Dialog.Say("Elder Maren", "Climb the <em>watchtowers</em> to see the land from above. The nearest shrine lies west, in <em>Thornwood</em>.",
                    "And if you happen upon any old <em>festival lanterns</em> out there, take them. I'd love to see them lit again.",
                    "Go carefully. The hollow creatures are bolder at night.");
                G.quest["main"] = 1; G.quest["lant"] = 1; G.known.Add("blade"); Game.SaveGame(); yield break;
            }
            if (main == 3)
            {
                yield return Dialog.Say("Elder Maren", "You did it... I can feel warmth in these old bones again.", "Listen. Birdsong. I had forgotten what it sounded like.", "Take this. It's not much, but you earned every gem of it.");
                G.gems += 500; Hud.BumpGems(); Hud.Toast("+500 gems"); G.quest["main"] = 4; Game.SaveGame(); yield break;
            }
            int n = G.lanterns.Count; var lines = new List<string>();
            if (n >= 5 && !G.rewards.Contains("l5")) { G.rewards.Add("l5"); lines.Add("Five lanterns already! Here, for your trouble."); G.gems += 100; Hud.Toast("+100 gems"); }
            if (n >= 10 && !G.rewards.Contains("l10"))
            {
                G.rewards.Add("l10"); lines.Add("Ten! My late husband made quivers. Take his best one."); yield return Dialog.Say("Elder Maren", lines.ToArray()); lines.Clear();
                G.maxArrows = 50; G.arrows = 50; yield return Dialog.ShowGet("quiver", "Great Quiver", "You can now carry 50 arrows.");
            }
            if (n >= 15 && !G.rewards.Contains("l15"))
            {
                G.rewards.Add("l15"); yield return Dialog.Say("Elder Maren", "Every last lantern... the festival square will glow again. Hold still, child.");
                P.maxHp += 4; P.hp = P.maxHp; yield return Dialog.ShowGet("heart", "Heart Container", "Maren's blessing. You gain one more heart.");
            }
            if (lines.Count > 0) yield return Dialog.Say("Elder Maren", lines.ToArray());
            if (G.Q("main") == 2) yield return Dialog.Say("Elder Maren", "The barrier answers to the shards now. Go to the <em>Ember Spire</em>, north of here. Be ready.");
            else yield return Dialog.Say("Elder Maren", $"You carry <em>{G.shards} of 4</em> shards. {(G.shards == 0 ? "Thornwood lies to the west." : "The watchtowers will show you where the others rest.")}",
                n < 15 ? $"Lanterns found: <em>{n}/15</em>. I have something for you at five, ten and fifteen." : "Thank you for the lanterns, truly.");
            Game.SaveGame();
        }
        static readonly string[] JUNK = { "jelly", "bone", "essence" };
        static IEnumerator TalkPip()
        {
            if (Q("dov") == 1) { yield return Dialog.Say("Pip", "A parcel from Dov? Eggs! Not one cracked. Here, courier's fee."); SetQ("dov", 2); Pay(40); Game.SaveGame(); }
            if (G.Q("pipMet") == 0) { G.quest["pipMet"] = 1; yield return Dialog.Say("Pip", "Welcome to <em>Pip's Provisions</em>! Arrows, tonics, the finest goods in Meadowrest.", "...Also the only goods in Meadowrest. Times are hard."); }
            if (G.Q("pip") == 0)
            {
                yield return Dialog.Ask("Pip", new[] { "Say, you look handy with a blade. A band of rattling skeletons raided my cart and ran off with my <em>satchel</em>.", "They camp in Thornwood, just north of the old watchtower. Get it back and I'll pay you well." }, new[] { "I'll get it back", "Maybe later" });
                if (Dialog.result == 0) { G.quest["pip"] = G.satchel ? 2 : 1; Hud.Toast("New quest: Pip's Satchel"); Game.SaveGame(); }
            }
            if (G.Q("pip") == 2 && G.satchel)
            {
                yield return Dialog.Say("Pip", "My satchel! And my lucky spoon is still in it! Here, take this, friend.");
                G.satchel = false; G.quest["pip"] = 3; G.gems += 150; G.arrows = Mathf.Min(G.maxArrows, G.arrows + 10); Hud.BumpGems(); Hud.Toast("+150 gems · +10 arrows"); Sfx.Chest(); Game.SaveGame();
            }
            for (; ; )
            {
                int junk = 0; foreach (var id in JUNK) junk += Items.Mat(id) * (int)Items.ITEMS[id].sell;
                yield return Dialog.Ask("Pip", new[] { $"What'll it be? You have <em>{G.gems} gems</em>." }, new[] { "10 arrows · 20 gems", "Red Tonic · 40 gems", junk > 0 ? $"Sell monster parts · {junk} gems" : "Nothing to sell", "Nothing, thanks" });
                int k = Dialog.result;
                if (k == 2) { if (junk > 0) { foreach (var id in JUNK) G.inv.mats.Remove(id); G.gems += junk; Hud.BumpGems(); Sfx.Chest(); Hud.Toast($"Sold for {junk} gems"); } continue; }
                if (k == 0) { if (G.arrows >= G.maxArrows) Hud.Toast("Your quiver is full"); else if (G.gems < 20) Hud.Toast("Not enough gems"); else { G.gems -= 20; G.arrows = Mathf.Min(G.maxArrows, G.arrows + 10); Sfx.Gem(); Hud.Toast("+10 arrows"); } }
                else if (k == 1) { if (G.potions >= 5) Hud.Toast("You can carry 5 tonics"); else if (G.gems < 40) Hud.Toast("Not enough gems"); else { G.gems -= 40; G.potions++; Sfx.Gem(); Hud.Toast("+1 Red Tonic"); } }
                else break;
            }
            Game.SaveGame();
        }

        // ---------- villagers ----------
        static IEnumerator TalkHollis()
        {
            float h = Q("hollis");
            if (h == 0)
            {
                yield return Dialog.Ask("Hollis", new[] { "Crows, traveler. Crows and Hollows. Between them they've stripped my orchard bare.", "Bring me <em>5 apples</em> from the wild trees and I'll trade you something from my cellar." }, new[] { "I'll find some", "Not now" });
                if (Dialog.result == 0) { SetQ("hollis", 1); Hud.Toast("New task: Apples for Hollis"); }
                yield break;
            }
            if (h == 1)
            {
                if (!Has("apple", 5)) { yield return Dialog.Say("Hollis", $"Five apples, friend. You have <em>{Items.Mat("apple")}</em>. They grow under the oaks east of the river."); yield break; }
                Items.Take("apple", 5); SetQ("hollis", 2); yield return Dialog.Say("Hollis", "Ha! Fine, round ones. Take these: hearty mushrooms from the cellar, good for a long road.");
                Items.AddItem("mushroom", 3); Items.AddItem("pepper", 2); Pay(40); yield break;
            }
            yield return Dialog.Ask("Hollis", new[] { "The soil's good this year. Want to swap? <em>3 herbs</em> for a <em>hearty mushroom</em>." }, new[] { "Swap 3 herbs", "Goodbye" });
            if (Dialog.result == 0) { if (!Has("herb", 3)) Hud.Toast("You need 3 herbs"); else { Items.Take("herb", 3); Items.AddItem("mushroom", 1); Sfx.Gem(); } }
        }
        static IEnumerator TalkWren()
        {
            yield return Dialog.Ask("Wren", new[] { "Everything here grows better with a song and a watering can.", "I sell seeds of flavour. And I know a recipe or two." }, new[] { "Buy Swift Herb · 12 gems", "Buy Mighty Pepper · 18 gems", "Recipes?", "Goodbye" });
            int k = Dialog.result;
            if (k == 0) { if (Spend(12)) Items.AddItem("herb", 1); }
            else if (k == 1) { if (Spend(18)) Items.AddItem("pepper", 1); }
            else if (k == 2) yield return Dialog.Say("Wren", "Cook at a fire or the village pot: walk up to it and press <em>E</em>.", "Same ingredients make a stronger meal: <em>peppers</em> for might, <em>herbs</em> for speed, <em>ironcaps</em> for toughness, <em>hearty mushrooms</em> for extra hearts.", "Mix two kinds and you get Dubious Food. Trust me, I've tried.");
        }
        static IEnumerator TalkTobin()
        {
            float best = Q("raceBest");
            yield return Dialog.Ask("Tobin", new[] { "You look quick. I run to the <em>marker stone by the river bridge</em> and back every morning.", best > 0 ? $"Your best time is <em>{best:0.0} s</em>. Beat 40 seconds for a prize." : "Beat me there and back in under <em>40 seconds</em> and I'll pay you." }, new[] { "Race!", "Maybe later" });
            if (Dialog.result == 0) StartRace();
        }
        static void StartRace()
        {
            if (G.challenge != null) return;
            var s = new Vector2(P.pos.x, P.pos.z); var far = new Vector2(VX + 62, VZ + 8);
            var bm = Mats.Transparent(EV.Hex(0xffd27a, .35f));
            var beacon = Rig.Part(root, MeshKit.Cached("beacon", () => MeshKit.DoubleSided(MeshKit.Cyl(.6f, .6f, 30, 12, true))), bm, far.x, World.GroundH(far.x, far.y) + 15, far.y, false);
            var C = new Challenge { kind = "race", from = s, far = far, beacon = beacon, title = "Tobin's Race", x = far.x, z = far.y };
            C.text = () => $"{(C.leg == 1 ? "Back to Tobin" : "Touch the light")} · {C.t:0.0} s";
            G.challenge = C; Sfx.Reveal(); Hud.Toast("Go!");
        }
        static IEnumerator TalkBram()
        {
            yield return Dialog.Ask("Bram", new[] { "Oak, ash, pine. Each one sings different when the axe bites.", Q("bram") > 0 ? "Need another axe? Same deal." : "Bring me <em>3 monster bones</em> and I'll fit them to an axe head for you. Or buy a plain one." }, new[] { "Trade 3 bones for a Bone Axe", "Buy Woodcutter's Axe · 60 gems", "Goodbye" });
            int k = Dialog.result;
            if (k == 0) { if (!Has("bone", 3)) Hud.Toast("You need 3 monster bones"); else { Items.Take("bone", 3); SetQ("bram", 1); Items.AddItem("bone_axe"); Sfx.Chest(); } }
            else if (k == 1 && Spend(60)) Items.AddItem("axe_wood");
        }
        static IEnumerator TalkYsolde()
        {
            var lines = new List<string> { "Sit, child. Before the Veil, the Ember burned on the Spire and every hearth in the valley was lit from it.", "Then the Warden came, and the light went into the four shrines to hide." };
            float bd = 1e9f; float hx = 0, hz = 0; string hn = null;
            foreach (var s in World.SHRINES) { if (G.shrines.Contains(s.id)) continue; float d = EV.Hypot(s.x - P.pos.x, s.z - P.pos.z); if (d < bd) { bd = d; hx = s.x; hz = s.z; hn = s.name; } }
            if (hn == null) foreach (var L in Game.LANTERNS) { if (G.lanterns.Contains(L.id)) continue; float d = EV.Hypot(L.x - P.pos.x, L.z - P.pos.z); if (d < bd) { bd = d; hx = L.x; hz = L.z; hn = "a lost lantern"; } }
            if (hn != null) { lines.Add($"The old songs speak of <em>{hn}</em>, {Bearing(hx, hz)} of here. I've marked it for you."); G.hint = Game.Obj("Ysolde's tale", $"Seek {hn}", hx, hz); }
            else lines.Add("You have found every light there is to find. The valley owes you a song.");
            yield return Dialog.Say("Old Ysolde", lines.ToArray());
        }
        static IEnumerator TalkLira()
        {
            yield return Dialog.Ask("Lira", new[] { "The hearth keeps the music going. Dance with me? It puts wind in your heels." }, new[] { "Dance!", "Not today" });
            if (Dialog.result != 0) yield break;
            if (Q("liraDay") == G.day) { yield return Dialog.Say("Lira", "Again? Your feet need a rest. Come back tomorrow."); yield break; }
            SetQ("liraDay", G.day); Hero.OneShot("Dance", 3.5f); Sfx.Reveal(); G.buff = new Buff { type = "swift", t = 240 }; Hud.Toast($"{Items.BUFFS["swift"].name} for 240s");
        }
        static IEnumerator TalkVela()
        {
            yield return Dialog.Ask("Sentry Vela", new[] { "I keep the watch fire. And my aim sharp.", Q("velaBest") > 0 ? $"Your record: <em>{Q("velaBest")}/5</em> targets." : "Hit all <em>5 targets</em> on the range within 30 seconds and the guard will reward you." }, new[] { "Try the range", "Goodbye" });
            if (Dialog.result != 0) yield break;
            if (Items.Equipped("bows") == null) { Hud.Toast("Equip a bow first"); yield break; }
            if (G.arrows < 5) { G.arrows = Mathf.Max(G.arrows, 5); Hud.Toast("Vela lends you arrows"); }
            StartArchery();
        }
        static void StartArchery()
        {
            if (G.challenge != null) return;
            float bx = P.pos.x, bz = P.pos.z, yaw = P.yaw; var tg = new List<Hittable>();
            var C = new Challenge { kind = "archery", t = 30, title = "Vela's Range", tg = tg };
            for (int i = 0; i < 5; i++)
            {
                float a = yaw + (i - 2) * .32f, d = 14 + (i % 3) * 5, x = bx + Mathf.Sin(a) * d, z = bz + Mathf.Cos(a) * d, gy = World.GroundH(x, z), y = gy + 1.4f + (i % 2) * .8f;
                var g = Rig.Group(root, x, y, z, "target"); g.localRotation = EV.Yaw(Mathf.Atan2(bx - x, bz - z));
                float[] rs = { .55f, .4f, .25f, .11f }; int[] cs = { 0xefe6cf, 0xb8432f, 0xefe6cf, 0xb8432f };
                for (int j = 0; j < 4; j++) { float r = rs[j]; Rig.Part(g, MeshKit.Cached("disc" + r, () => MeshKit.DoubleSided(MeshKit.Circle(r, 24))), Mats.Lit(cs[j]), 0, 0, j * .01f); }
                Rig.Part(g, Rig.Cyl(.05f, .05f, y - gy, 6), Mats.Lit(0x6b4329), 0, -(y - gy) / 2, -.03f);
                var h = new Hittable { x = x, y = y, z = z, r = .6f, g = g };
                h.onHit = (dmg, kind) => { if (h.dead) return; h.dead = true; Sfx.Gem(); Fx.Burst(h.x, h.y, h.z, 0xffd27a, 16, 5, .14f); Object.Destroy(h.g.gameObject); C.n++; };
                Enemies.HITTABLES.Add(h); tg.Add(h);
            }
            C.text = () => $"Targets {C.n}/5 · {Mathf.Max(0, C.t):0.0} s";
            G.challenge = C; Hud.Toast("Draw your bow! (R)");
        }
        static IEnumerator TalkDov()
        {
            float q = Q("dov");
            if (q == 0)
            {
                yield return Dialog.Ask("Dov", new[] { "Crates, crates, crates. My back is a crate.", "Could you carry this <em>parcel to Pip</em> at the market? He pays the courier." }, new[] { "Deliver it", "No time" });
                if (Dialog.result == 0) { SetQ("dov", 1); Hud.Toast("New task: Dov's Parcel"); }
                yield break;
            }
            if (q == 1) { yield return Dialog.Say("Dov", "Pip's stall is by the well. Don't shake it, it's eggs."); yield break; }
            yield return Dialog.Say("Dov", "Pip says you didn't crack a single egg. You're hired, any time.");
        }
        static IEnumerator TalkGarrick()
        {
            var w = Items.Equipped("weapons"); var s = Items.Equipped("shields");
            int Cost(Gear it) => it != null ? Mathf.CeilToInt((Items.ITEMS[it.id].dur - it.dur) * 2.5f) : 0; int cw = Cost(w), cs = Cost(s);
            yield return Dialog.Ask("Garrick", new[] { "Bring me your battered steel. Hammer, heat, a little swearing, good as new." }, new[] {
                w != null ? (cw > 0 ? $"Repair {Items.ITEMS[w.id].name} · {cw} gems" : $"{Items.ITEMS[w.id].name} is in good shape") : "No weapon equipped",
                s != null ? (cs > 0 ? $"Repair {Items.ITEMS[s.id].name} · {cs} gems" : $"{Items.ITEMS[s.id].name} is in good shape") : "No shield equipped", "Goodbye" });
            int k = Dialog.result;
            if (k == 0 && w != null && cw > 0 && Spend(cw)) { w.dur = Items.ITEMS[w.id].dur; Sfx.Parry(); Hud.Toast("Weapon repaired"); }
            if (k == 1 && s != null && cs > 0 && Spend(cs)) { s.dur = Items.ITEMS[s.id].dur; Sfx.Parry(); Hud.Toast("Shield repaired"); }
        }
        static IEnumerator TalkMira()
        {
            Chest best = null; float bd = 1e9f; foreach (var c in Game.CHESTS) { if (c.opened || G.chests.Contains(c.id)) continue; float d = EV.Hypot(c.x - P.pos.x, c.z - P.pos.z); if (d < bd) { bd = d; best = c; } }
            yield return Dialog.Ask("Mira", new[] { "Ale's warm, gossip's warmer. For <em>15 gems</em> I'll tell you where a treasure chest is hiding." }, new[] { best != null ? "Pay for a rumour · 15 gems" : "No rumours left", "A glass of milk · 10 gems", "Goodbye" });
            int k = Dialog.result;
            if (k == 0 && best != null && Spend(15)) { G.hint = Game.Obj("Mira's rumour", "A chest is hidden here", best.x, best.z); yield return Dialog.Say("Mira", $"A traveller swore there's a chest {Bearing(best.x, best.z)} of here, about {Mathf.RoundToInt(bd)} paces. It's on your compass now."); }
            if (k == 1 && Spend(10)) { P.hp = Mathf.Min(P.maxHp, P.hp + 8); Sfx.Heart(); Hero.OneShot("Eat", 1.6f); Hud.Toast("Refreshing!"); }
        }

        // ---------- challenges ----------
        static void StartDummyTrial(Villager v)
        {
            if (G.challenge != null) return; var C = new Challenge { kind = "dummy", t = 8, v = v, title = "Training" };
            C.text = () => $"Hits {C.n}/10 · {Mathf.Max(0, C.t):0.0} s"; G.challenge = C; Hud.Toast("Strike!");
        }
        static void EndChallenge(bool win, string msg)
        {
            var C = G.challenge; if (C == null) return; G.challenge = null;
            if (C.beacon) Object.Destroy(C.beacon.gameObject);
            if (C.tg != null) foreach (var h in C.tg) if (!h.dead) { h.dead = true; if (h.g) Object.Destroy(h.g.gameObject); }
            if (C.tg != null) Enemies.HITTABLES.RemoveAll(h => C.tg.Contains(h));
            Hud.Toast(msg);
            if (C.kind == "race" && win) { bool first = Q("raceWon") == 0; SetQ("raceWon", 1); SetQ("raceBest", Mathf.Min(Q("raceBest") > 0 ? Q("raceBest") : 999, C.t)); Pay(first ? 100 : 20); if (first) { P.maxSta = Mathf.Min(400, P.maxSta + 20); Hud.Toast("Max stamina up!"); } }
            if (C.kind == "archery") { SetQ("velaBest", Mathf.Max(Q("velaBest"), C.n)); if (win) { bool first = Q("velaWon") == 0; SetQ("velaWon", 1); Pay(first ? 80 : 15); if (first) { G.maxArrows += 10; G.arrows = G.maxArrows; Hud.Toast("Quiver holds 10 more arrows!"); } } }
            if (C.kind == "dummy" && win) { bool first = Q("dummyWon") == 0; SetQ("dummyWon", 1); Pay(first ? 50 : 5); }
            Game.SaveGame();
        }
        static void UpdateChallenge(float dt)
        {
            var C = G.challenge; if (C == null) return;
            if (C.kind == "race")
            {
                C.t += dt; var bm = C.beacon.GetComponent<Renderer>().sharedMaterial; Mats.SetColor(bm, EV.Hex(0xffd27a, .25f + Mathf.Sin(G.time0 * 6) * .1f));
                if (C.leg == 0 && EV.Hypot(P.pos.x - C.far.x, P.pos.z - C.far.y) < 3) { C.leg = 1; Sfx.Gem(); C.beacon.localPosition = new Vector3(C.from.x, World.GroundH(C.from.x, C.from.y) + 15, C.from.y); C.x = C.from.x; C.z = C.from.y; Hud.Toast("Now back!"); }
                else if (C.leg == 1 && EV.Hypot(P.pos.x - C.from.x, P.pos.z - C.from.y) < 3.5f) EndChallenge(C.t < 40, $"Finished in {C.t:0.0} s{(C.t < 40 ? "!" : " · too slow")}");
                else if (C.t > 120) EndChallenge(false, "Race abandoned");
            }
            else if (C.kind == "archery") { C.t -= dt; if (C.n >= 5) EndChallenge(true, "All targets hit!"); else if (C.t <= 0) EndChallenge(false, $"Time! {C.n}/5 targets"); }
            else if (C.kind == "dummy") { C.t -= dt; if (C.n >= 10) EndChallenge(true, "10 hits! Well struck"); else if (C.t <= 0) EndChallenge(false, $"Time! {C.n}/10 hits"); }
        }
        public static void Update(float dt)
        {
            if (!G.dialog && !G.paused) UpdateChallenge(dt);
            float t = G.time0;
            foreach (var kv in NPCS) { var n = kv.Value; if (EV.Hypot(P.pos.x - n.g.localPosition.x, P.pos.z - n.g.localPosition.z) < 110) n.Animate(t, n.clip); }
            foreach (var v in VILLAGERS)
            {
                var gp = v.p.g.localPosition; float d = EV.Hypot(P.pos.x - gp.x, P.pos.z - gp.z); if (d > 110) continue;
                if (v.to.HasValue && !v.talking)
                {
                    var to = v.to.Value; float L = Vector2.Distance(to, v.from); if (L < .01f) L = 1;
                    v.k += v.dir * dt * 1.2f / L; if (v.k > 1 || v.k < 0) { v.k = Mathf.Clamp01(v.k); v.dir *= -1; }
                    float x = EV.Lerp(v.from.x, to.x, v.k), z = EV.Lerp(v.from.y, to.y, v.k); v.p.g.localPosition = new Vector3(x, World.GroundH(x, z), z);
                    v.yaw0 = Mathf.Atan2((to.x - v.from.x) * v.dir, (to.y - v.from.y) * v.dir); v.p.g.localRotation = EV.Yaw(v.yaw0); v.inter.x = x; v.inter.z = z;
                }
                if (v.dummy)
                {
                    if (P.atk > 0 && d < 2.6f && t - v.lastHit > .35f && Mathf.Abs(EV.AngDiff(P.yaw, Mathf.Atan2(gp.x - P.pos.x, gp.z - P.pos.z))) < 1.1f)
                    { v.lastHit = t; v.hitN++; v.clip = "Hit"; Sfx.Hit(); Fx.HitSpark(gp.x, gp.y + 1.3f, gp.z, 0xffe0b0, 1.4f); v.backT = t + .7f; if (G.challenge != null && G.challenge.kind == "dummy") G.challenge.n++; }
                    else if (v.backT > 0 && t > v.backT) { v.backT = 0; v.clip = "Block"; }
                }
                v.p.Animate(t, v.clip);
            }
        }
    }
}
