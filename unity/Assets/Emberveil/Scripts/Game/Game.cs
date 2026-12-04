// GAME: state, world objects (shrines, trials, towers, chests, lanterns, camps, barrier), quests, save/load,
// fog of war and the main loop. Port of src/50_game.js. Dialogue and villagers live in Npcs.cs, UI in Hud.cs.
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace Emberveil
{
    /// <summary>Game state (the original "G" object).</summary>
    public static class G
    {
        public static bool started, paused, dialog, cine, getOpen, satchel, arenaLock, bossDone, barrierUp = true, script;
        public static float time0, clock = 8.5f, hitstop, slow, warm, extraHp, flurry;
        public static int day = 1, gems, arrows = 10, maxArrows = 30, potions = 1, shards;
        public static Dictionary<string, float> stats = new Dictionary<string, float> { { "kills", 0 }, { "deaths", 0 }, { "play", 0 }, { "chests", 0 } };
        public static Dictionary<string, float> quest = new Dictionary<string, float> { { "main", 0 }, { "pip", 0 }, { "lant", 0 } };
        public static Dictionary<string, float> qv = new Dictionary<string, float>(); // villager side quests (G.quest.v)
        public static HashSet<string> shrines = new HashSet<string>(), towers = new HashSet<string>(), chests = new HashSet<string>(), lanterns = new HashSet<string>(), rewards = new HashSet<string>(), known = new HashSet<string> { };
        public static string checkpoint = "village";
        public static Trial trial; public static Challenge challenge; public static Objective hint; public static Buff buff; public static Enemy flurryTarget;
        public static Inventory inv; public static Region region;
        public static bool IsNight => clock % 24 < 5.5f || clock % 24 > 19.6f;
        public static float Q(string k) => quest.TryGetValue(k, out var v) ? v : 0;
        public static float V(string k) => qv.TryGetValue(k, out var v) ? v : 0;
    }
    public class Inter { public float x, z, y, r; public System.Func<string> label; public System.Action act; public System.Func<IEnumerator> co; }
    public class Objective { public string title, text; public float x = float.NaN, z = float.NaN; public bool HasPos => !float.IsNaN(x); }
    public class Trial { public Shrine s; public float t, left; public int wave; public List<Enemy> list = new List<Enemy>(); }
    public class Challenge { public string kind, title; public float t; public int n, leg; public Vector2 from, far; public Transform beacon; public List<Hittable> tg; public Villager v; public float x = float.NaN, z = float.NaN; public System.Func<string> text; }
    public class Chest { public string id; public float x, z, y; public Transform g, lid; public Dictionary<string, object> content; public bool opened, locked; public Camp camp; }
    public class Lantern { public string id; public float x, z, y; public Transform g, lan; public bool got; }
    public class Ring { public float x, y, z; public Transform m; public Material mat; public bool got; }

    public class Game : MonoBehaviour
    {
        public static Game I; public static Camera cam; public static Transform JS;
        public const string SAVE = "emberveil_save_v1";
        public static readonly List<Inter> INTER = new List<Inter>();
        public static Inter AddInter(Inter i) { INTER.Add(i); return i; }
        public static readonly List<Chest> CHESTS = new List<Chest>();
        public static readonly List<Lantern> LANTERNS = new List<Lantern>();
        public static readonly List<Ring> RINGS = new List<Ring>();
        public static readonly List<Transform> PROPS = new List<Transform>();

        // timers (setTimeout)
        class Timer { public float t; public System.Action a; }
        static readonly List<Timer> timers = new List<Timer>();
        public static void After(float s, System.Action a) => timers.Add(new Timer { t = s, a = a });
        public static void Run(IEnumerator co) { if (I != null) I.StartCoroutine(co); }

        public static readonly (string v, string d, string[] n)[] PATCH_NOTES = {
            ("Unity 1.0", "2026-12-04", new[]{ "Emberveil now also runs as a Unity project: the same world, quests, combat, villagers and music, rebuilt in C#", "Characters are built from simple shapes for now; the detailed models of the browser version follow later" }),
            ("0.9", "2026-12-04", new[]{ "Every villager can be talked to: trades, repairs, tales, a dance buff and Dov's parcel", "New challenges: Tobin's foot race, Vela's archery range and the training mannequin" }),
            ("0.7", "2026-12-03", new[]{ "Equipped gear shows bottom-right with durability; switch weapon, shield and bow with Z, X and C" }),
            ("0.4", "2026-12-03", new[]{ "Inventory, gear that wears out, gathering and cooking, flurry rush and shield surfing" }),
            ("0.1", "2026-12-03", new[]{ "First release: open world, sword, shield and bow combat, four shrine trials, watchtowers, the Hollow Warden" }),
        };

        void Awake() { I = this; }

        // ---------- boot ----------
        public void Boot()
        {
            cam = Camera.main; if (cam == null) { var go = new GameObject("Main Camera"); go.tag = "MainCamera"; cam = go.AddComponent<Camera>(); go.AddComponent<AudioListener>(); }
            cam.nearClipPlane = .1f; cam.farClipPlane = 2500; cam.fieldOfView = 60;
            var root = new GameObject("World (JS space)").transform; root.localScale = new Vector3(-1, 1, 1); JS = root;
            World.Init();
            WorldView.Build(root);
            Fx.Init(root);
            Sfx.Init(gameObject);
            Hero.Build(root);
            BuildShrines(); BuildTrialObjects(); BuildTowers(); BuildCamps(); BuildRuinChests(); PlaceLanterns(); SpawnBlobs(); BuildBarrier();
            Npcs.Build(root);
            Items.SpawnGatherables();
            AddInter(new Inter { x = World.VILLAGE.x - 4, z = World.VILLAGE.y + 9.5f, y = World.VY + 1, r = 1.8f, label = () => "Cook", act = () => Hud.OpenCooking() });
            foreach (var c in World.CAMPS) { var cc = c; AddInter(new Inter { x = c.x, z = c.z, y = c.y + 1, r = 2.6f, label = () => cc.cleared || cc.enemies.TrueForAll(e => !e.alive) ? "Cook" : null, act = () => Hud.OpenCooking() }); }
            G.clock = PlayerPrefs.HasKey(SAVE) ? Json.F(Json.Get(Json.D(Json.Read(PlayerPrefs.GetString(SAVE))), "clock"), 17) : 17.2f;
            ResetFog();
            Settings.Load();
            Hud.Init();
        }

        // ---------- shrines ----------
        static readonly Dictionary<Shrine, (Material rune, Material gem, Material orb)> shrineMats = new Dictionary<Shrine, (Material, Material, Material)>();
        void BuildShrines()
        {
            foreach (var s in World.SHRINES)
            {
                var rm = Mats.Glow(EV.Hex(0xff8a3d), true); var gm = Mats.Glow(EV.Hex(0xff8a3d), true); var om = Mats.Glow(EV.Hex(0xffb060), true);
                s.rune = Rig.Part(JS, MeshKit.Cached("rune", () => MeshKit.Torus(5.2f, .08f, 6, 64)), rm, s.x, s.y + .03f, s.z, false).gameObject; Rig.Rot(s.rune.transform, Mathf.PI / 2, 0, 0);
                s.gem = Rig.Part(JS, MeshKit.Cached("oct.4", () => MeshKit.Octahedron(.4f)), gm, s.x, s.y + 2.1f, s.z, false).gameObject;
                s.orb = Rig.Part(JS, Rig.Sph(.55f, 18, 14), om, s.x, s.y + 2.4f, s.z, false).gameObject; s.orb.SetActive(false);
                shrineMats[s] = (rm, gm, om);
                var ss = s; AddInter(new Inter { x = s.x, z = s.z, y = s.y + 1, r = 2.8f, label = () => ShrineLabel(ss), co = () => ShrineAct(ss) });
            }
        }
        static void ShrineColors(Shrine s, bool done) { var m = shrineMats[s]; Mats.SetColor(m.rune, EV.Hex(done ? 0x6fd0ff : 0xff8a3d)); Mats.SetColor(m.gem, EV.Hex(done ? 0x6fd0ff : 0xff8a3d)); }
        static string ShrineLabel(Shrine s)
        {
            if (G.shrines.Contains(s.id)) return "Rest at the shrine";
            if (s.solved) return "Take the Ember Shard";
            if (G.trial != null && G.trial.s == s) return null;
            if (s.id == "weight") return s.cageOpen ? "Touch the pedestal" : "Read the inscription";
            return "Begin: " + s.name;
        }
        static IEnumerator ShrineAct(Shrine s)
        {
            if (G.shrines.Contains(s.id)) { P.hp = P.maxHp; P.sta = P.maxSta; G.checkpoint = s.id; Sfx.Heart(); Hud.Toast("Health restored · checkpoint set"); SaveGame(); yield break; }
            if (s.solved) { yield return ClaimShard(s); yield break; }
            if (s.id == "weight")
            {
                if (s.cageOpen) { SolveShrine(s); yield break; }
                yield return Dialog.Say("Inscription", "\"The light rests behind iron. Only true weight may lift the bars.\"", "A worn stone plate sits nearby. Something heavy must press it down.");
                G.known.Add("weight"); yield break;
            }
            G.known.Add(s.id); StartTrial(s);
        }
        public static void SolveShrine(Shrine s)
        {
            if (s.solved) return; s.solved = true; if (G.trial != null && G.trial.s == s) EndTrial(false);
            s.orb.SetActive(true); Sfx.ShrineS(); Hud.Banner("Trial complete", s.name, 3); Fx.Burst(s.x, s.y + 2.4f, s.z, 0xffc070, 40, 7, .12f, -1);
        }
        public static IEnumerator ClaimShard(Shrine s)
        {
            s.solved = false; s.orb.SetActive(false); G.shrines.Add(s.id); G.shards++; P.maxHp += 4; P.hp = P.maxHp; G.checkpoint = s.id;
            ShrineColors(s, true);
            yield return Dialog.ShowGet("shard", $"Ember Shard {G.shards}/4", G.shards < 4 ? "A piece of the old light. Your heart grows stronger: +1 heart container." : "All four shards burn together. The barrier around the Ember Spire is weakening.");
            if (G.shards >= 4 && G.Q("main") < 2) { G.quest["main"] = 2; Hud.Banner("The Spire awaits", "Enter the Ember Spire", 3.5f); }
            SaveGame();
        }

        // ---------- trial objects ----------
        static readonly Dictionary<Crystal, Material> crystalMats = new Dictionary<Crystal, Material>();
        static void CrystalColor(Crystal c, int col, int em) { var m = crystalMats[c]; Mats.SetColor(m, EV.Hex(col)); Mats.SetEmission(m, EV.Hex(em), 1); }
        void BuildTrialObjects()
        {
            var sight = World.SH("sight");
            foreach (var c in sight.crystals)
            {
                var cm = Mats.LitEmissive(EV.Hex(0x7a8aa8), EV.Hex(0x223344), 1); Mats.SetSmooth(cm, .6f); crystalMats[c] = cm;
                c.mesh = Rig.Part(JS, MeshKit.Cached("oct.8", () => MeshKit.Octahedron(.8f)), cm, c.x, c.y, c.z).gameObject; c.lit = false;
                var cc = c;
                Enemies.HITTABLES.Add(new Hittable
                {
                    x = c.x, y = c.y, z = c.z, r = 1,
                    onHit = (dmg, kind) =>
                    {
                        var T = G.trial;
                        if (T == null || T.s.id != "sight") { if (!G.shrines.Contains("sight") && !sight.solved) Hud.Toast("The crystal hums... begin the trial at the shrine"); return; }
                        if (cc.lit) return; cc.lit = true; Sfx.CrystalS(); CrystalColor(cc, 0xffa040, 0xff6a10); Fx.Burst(cc.x, cc.y, cc.z, 0xffc070, 20, 6, .1f);
                        if (sight.crystals.TrueForAll(q => q.lit)) SolveShrine(sight);
                    }
                });
            }
            // weight: block, plate, cage
            var s = World.SH("weight"); var b = s.block;
            b.mesh = Rig.Part(JS, Rig.Box(b.s, b.s, b.s), Mats.Lit(0x9a92a2), 0, 0, 0).gameObject;
            for (int i = 0; i < 4; i++) { var r = Rig.Part(b.mesh.transform, "blockrune", () => MeshKit.DoubleSided(MeshKit.Plane(1.68f, 1.68f)), Mats.Glow(0xff8a3d), Mathf.Sin(i * Mathf.PI / 2) * (b.s / 2 + .01f), 0, Mathf.Cos(i * Mathf.PI / 2) * (b.s / 2 + .01f), false); r.localRotation = EV.Yaw(i * Mathf.PI / 2); }
            b.box = World.AddBox(0, 0, 0, 0, 0);
            s.plateMesh = Rig.Part(JS, Rig.Cyl(1.4f, 1.5f, .25f, 16), Mats.Lit(0x6f6a7a), s.plate.x, World.GroundH(s.plate.x, s.plate.y) + .1f, s.plate.y).gameObject;
            Rig.Rot(Rig.Part(s.plateMesh.transform, Rig.Torus(1.1f, .05f, 4, 32), Mats.Glow(0xff8a3d), 0, .14f, 0, false), Mathf.PI / 2, 0, 0);
            s.cage = Rig.Group(JS, s.x, s.y, s.z, "cage").gameObject;
            for (int i = 0; i < 12; i++) { float a = i / 12f * EV.TAU; Rig.Part(s.cage.transform, Rig.Cyl(.08f, .08f, 3.4f, 6), Mats.Lit(0x3a3640), Mathf.Cos(a) * 2.2f, 1.7f, Mathf.Sin(a) * 2.2f); s.cageCols.Add(World.AddCol(s.x + Mathf.Cos(a) * 2.2f, s.z + Mathf.Sin(a) * 2.2f, .3f)); }
            Rig.Rot(Rig.Part(s.cage.transform, Rig.Torus(2.2f, .1f, 5, 24), Mats.Lit(0x3a3640), 0, 3.4f, 0), Mathf.PI / 2, 0, 0);
            s.cageK = 0; s.cageOpen = false;
            b.plat = new Plat { type = 'b' }; World.PLATS.Add(b.plat);
            PlaceBlock(b);
            // wind rings
            var ws = World.SH("wind"); var WP = World.WIND_PILLAR; float cx = WP.x, cz = (WP.z + ws.z) / 2, R = 36;
            for (int i = 1; i <= 6; i++)
            {
                float ph = i / 6f * Mathf.PI * 1.05f, x = cx + Mathf.Sin(ph) * R, z = cz - Mathf.Cos(ph) * R;
                float y = Mathf.Max(EV.Lerp(WP.top - 3, ws.y + 6, i / 6f), World.GroundH(x, z) + 6);
                var mat = Mats.Glow(EV.Hex(0x9ff0ff), true);
                var m = Rig.Part(JS, MeshKit.Cached("ring2.8", () => MeshKit.Torus(2.8f, .2f, 8, 32)), mat, x, y, z, false);
                float nx = Mathf.Cos(ph), nz = Mathf.Sin(ph); m.localRotation = Quaternion.LookRotation(new Vector3(nx, 0, nz), Vector3.up);
                m.gameObject.SetActive(false); RINGS.Add(new Ring { x = x, y = y, z = z, m = m, mat = mat });
            }
        }
        static void PlaceBlock(PushBlock b)
        {
            float y = World.GroundH(b.x, b.z); b.y = y; b.mesh.transform.localPosition = new Vector3(b.x, y + b.s / 2 - .05f, b.z); float h = b.s / 2;
            b.box.x0 = b.x - h; b.box.x1 = b.x + h; b.box.z0 = b.z - h; b.box.z1 = b.z + h; b.box.top = y + b.s;
        }
        static void UpdateBlock(float dt)
        {
            var s = World.SH("weight"); var b = s.block; float h = b.s / 2, dx = P.pos.x - b.x, dz = P.pos.z - b.z;
            var mv = Hero.MoveInput();
            if (P.onGround && Mathf.Abs(P.pos.y - b.y) < 1 && mv.sqrMagnitude > .3f && Mathf.Max(Mathf.Abs(dx), Mathf.Abs(dz)) < h + .75f)
            {
                float ax = 0, az = 0; if (Mathf.Abs(dx) > Mathf.Abs(dz)) ax = -Mathf.Sign(dx); else az = -Mathf.Sign(dz);
                if (mv.x * ax + mv.z * az > .6f)
                {
                    float sp = 1.7f * dt, nx = b.x + ax * sp, nz = b.z + az * sp, ng = World.GroundH(nx, nz);
                    float dc = EV.Hypot(nx - s.x, nz - s.z);
                    if (dc < 13 && dc > 4.6f && Mathf.Abs(ng - b.y) < .8f) { b.x = nx; b.z = nz; PlaceBlock(b); if (EV.Rnd() < .1f) Fx.Burst(b.x - ax * h, b.y + .1f, b.z - az * h, 0xc8b89a, 2, 1.5f, .08f); }
                }
            }
            b.plat.x0 = b.x - h; b.plat.x1 = b.x + h; b.plat.z0 = b.z - h; b.plat.z1 = b.z + h; b.plat.y = b.y + b.s;
            bool onPlate = EV.Hypot(b.x - s.plate.x, b.z - s.plate.y) < 1.3f;
            bool heroOn = EV.Hypot(P.pos.x - s.plate.x, P.pos.z - s.plate.y) < 1.4f && P.onGround;
            var pm = s.plateMesh.transform.localPosition; pm.y = World.GroundH(s.plate.x, s.plate.y) + (onPlate ? -.05f : heroOn ? .04f : .1f); s.plateMesh.transform.localPosition = pm;
            if (heroOn && !onPlate && !s.cageOpen && !s.plateHint) { s.plateHint = true; Hud.Toast("The plate barely moves. You are not heavy enough."); }
            if (onPlate && !s.cageOpen) { s.cageOpen = true; Sfx.Reveal(); Hud.Toast("The iron bars sink into the ground"); foreach (var c in s.cageCols) c.off = true; G.known.Add("weight"); }
            s.cageK = EV.Lerp(s.cageK, s.cageOpen ? 1 : 0, EV.Damp(1.5f, dt)); s.cage.transform.localPosition = new Vector3(s.x, s.y - s.cageK * 3.5f, s.z);
        }

        // ---------- trials ----------
        static readonly string[][] BLADE_WAVES = { new[] { "blob", "blob", "blob", "blob" }, new[] { "grub", "grub", "archer" }, new[] { "brute", "grub", "grub" } };
        public static void StartTrial(Shrine s)
        {
            if (G.trial != null) return;
            G.trial = new Trial { s = s, left = s.id == "sight" ? 50 : s.id == "wind" ? 70 : 0 };
            Sfx.Reveal(); Hud.Banner(s.name, s.desc, 3);
            if (s.id == "blade") SpawnWave();
            if (s.id == "sight") { foreach (var c in s.crystals) { c.lit = false; CrystalColor(c, 0xa8d8ff, 0x3a6aa0); } Hud.Toast("Use your bow (hold R) or reach them however you can"); }
            if (s.id == "wind") { foreach (var r in RINGS) { r.got = false; r.m.gameObject.SetActive(true); Mats.SetColor(r.mat, EV.Hex(0x9ff0ff)); } Hud.Toast("Climb the Wind Pillar and glide through every ring"); }
        }
        static void SpawnWave()
        {
            var T = G.trial; var s = T.s; var list = BLADE_WAVES[T.wave]; T.list.Clear();
            for (int i = 0; i < list.Length; i++) { float a = i / (float)list.Length * EV.TAU + T.wave; var e = Enemies.SpawnEnemy(list[i], s.x + Mathf.Cos(a) * 13, s.z + Mathf.Sin(a) * 13, true); e.alertBoost = 4; e.state = "alert"; e.alertOn = true; T.list.Add(e); }
            Hud.Toast($"Wave {T.wave + 1} of {BLADE_WAVES.Length}");
        }
        public static void EndTrial(bool fail)
        {
            var T = G.trial; if (T == null) return; G.trial = null;
            if (T.s.id == "blade") foreach (var e in T.list) if (e.alive) Enemies.KillEnemy(e, true);
            if (T.s.id == "wind") foreach (var r in RINGS) r.m.gameObject.SetActive(false);
            if (T.s.id == "sight" && fail) foreach (var c in T.s.crystals) { c.lit = false; CrystalColor(c, 0x7a8aa8, 0x223344); }
            if (fail) { Hud.Toast("The trial fades. Try again at the shrine."); Sfx.Die(); }
        }
        public static string trialText;
        static void UpdateTrial(float dt)
        {
            var T = G.trial; trialText = null; if (T == null) return; var s = T.s; T.t += dt;
            float dist = EV.Hypot(P.pos.x - s.x, P.pos.z - s.z);
            if (s.id == "blade")
            {
                trialText = $"{s.name} · Wave {T.wave + 1}/{BLADE_WAVES.Length}";
                if (dist > 48 || P.dead) { EndTrial(true); return; }
                if (T.list.TrueForAll(e => !e.alive)) { T.wave++; if (T.wave >= BLADE_WAVES.Length) SolveShrine(s); else SpawnWave(); }
            }
            else
            {
                T.left -= dt; string n = s.id == "sight" ? s.crystals.Count(c => c.lit) + "/3 crystals" : RINGS.Count(r => r.got) + "/6 rings";
                trialText = $"{s.name} · {n} · {Mathf.CeilToInt(T.left)}s";
                if (T.left <= 0 || P.dead) { EndTrial(true); return; }
                if (s.id == "wind")
                {
                    foreach (var r in RINGS)
                    {
                        r.m.localRotation = r.m.localRotation * Quaternion.AngleAxis(dt * Mathf.Rad2Deg, Vector3.forward);
                        if (!r.got && EV.Hypot(P.pos.x - r.x, P.pos.y + 1 - r.y, P.pos.z - r.z) < 3)
                        { r.got = true; Mats.SetColor(r.mat, EV.Hex(0xffb060)); Sfx.Ring(); P.sta = Mathf.Min(P.maxSta, P.sta + 30); P.exhausted = false; Fx.Burst(r.x, r.y, r.z, 0x9ff0ff, 24, 6, .1f); }
                    }
                    if (RINGS.TrueForAll(r => r.got)) { foreach (var r in RINGS) r.m.gameObject.SetActive(false); SolveShrine(s); }
                }
            }
        }

        // ---------- towers ----------
        static readonly Dictionary<Tower, Material> towerMats = new Dictionary<Tower, Material>();
        void BuildTowers()
        {
            var contents = new[] { Content("item", "shield_soldier"), Content("item", "bow_ranger"), Content("stamina"), Content("item", "claymore") };
            for (int i = 0; i < World.TOWERS.Length; i++)
            {
                var t = World.TOWERS[i]; var cm = Mats.Glow(EV.Hex(0x6a7a8a), true); towerMats[t] = cm;
                t.crystal = Rig.Part(JS, MeshKit.Cached("oct.4", () => MeshKit.Octahedron(.4f)), cm, t.x + 2, t.top + 2.4f, t.z - 1.4f, false).gameObject;
                Rig.Part(JS, Rig.Cyl(.25f, .4f, 1.6f, 6), Mats.Lit(0x5b5560), t.x + 2, t.top + .8f, t.z - 1.4f); World.AddCol(t.x + 2, t.z - 1.4f, .45f, t.top + 1.6f);
                var tt = t; t.onTop = () => { if (!G.towers.Contains(tt.id)) ActivateTower(tt); };
                AddInter(new Inter { x = t.x, z = t.z + 3.9f, y = t.y0 + 1, r = 2.6f, label = () => P.pos.y < tt.top - 3 ? "Climb" : null, act = () => Hero.StartLadder(tt) });
                AddChest("tower_" + t.id, t.x - 2.2f, t.z - 1.8f, t.top, contents[i], null, .6f);
            }
            var WP = World.WIND_PILLAR;
            AddInter(new Inter { x = WP.x, z = WP.z + 3.9f, y = WP.y0 + 1, r = 2.6f, label = () => P.pos.y < WP.top - 3 ? "Climb" : null, act = () => Hero.StartLadder(WP) });
        }
        static void ActivateTower(Tower t)
        {
            G.towers.Add(t.id); Mats.SetColor(towerMats[t], EV.Hex(0x6fe8ff)); Sfx.Reveal(); RevealFog(t.x, t.z, 330);
            foreach (var s in World.SHRINES) if (EV.Hypot(s.x - t.x, s.z - t.z) < 340) G.known.Add(s.id);
            Fx.Burst(t.x, t.top + 2, t.z, 0x9ff0ff, 40, 8, .12f, -2);
            Hud.Banner(t.name, "Map updated · fast travel unlocked", 3.5f); SaveGame();
        }

        // ---------- chests ----------
        static Dictionary<string, object> Content(string kind, object v = null)
        {
            var d = new Dictionary<string, object> { { "kind", kind } };
            if (v is string s) d["id"] = s; else if (v != null) d["val"] = v; return d;
        }
        public static Chest AddChest(string id, float x, float z, float y, Dictionary<string, object> content, Camp camp = null, float yaw = float.NaN)
        {
            var g = Rig.Group(JS, x, y, z, "chest_" + id); g.localRotation = EV.Yaw(float.IsNaN(yaw) ? EV.Rand(0, EV.TAU) : yaw);
            var wood = Mats.Lit(0x8a5631); var band = Mats.Lit(0xd9a441, .5f);
            Rig.Part(g, Rig.Box(1.2f, .62f, .8f), wood, 0, .31f, 0); foreach (float s in new[] { -.42f, .42f }) Rig.Part(g, Rig.Box(.1f, .64f, .82f), band, s, .31f, 0);
            var lid = Rig.Group(g, 0, .62f, -.4f, "lid");
            Rig.Rot(Rig.Part(lid, "chestlid", () => MeshKit.Cyl(.4f, .4f, 1.2f, 10, false, 0, Mathf.PI), wood, 0, 0, .4f), 0, 0, Mathf.PI / 2);
            foreach (float s in new[] { -.42f, .42f }) Rig.Rot(Rig.Part(lid, "chestband", () => MeshKit.Cyl(.41f, .41f, .1f, 10, false, 0, Mathf.PI), band, s, 0, .4f), 0, 0, Mathf.PI / 2);
            Rig.Part(lid, Rig.Box(.16f, .2f, .06f), band, 0, -.02f, .82f);
            PROPS.Add(g);
            var c = new Chest { id = id, x = x, z = z, y = y, g = g, lid = lid, content = content, opened = G.chests.Contains(id), locked = camp != null, camp = camp };
            if (c.opened) Rig.Rot(lid, -1.9f, 0, 0);
            World.AddCol(x, z, .7f, y + .9f);
            CHESTS.Add(c);
            AddInter(new Inter { x = x, z = z, y = y, r = 2.2f, label = () => c.opened ? null : c.locked ? "Locked · defeat the camp" : "Open", co = () => c.locked ? Locked() : OpenChest(c) });
            return c;
        }
        static IEnumerator Locked() { Sfx.Block(); yield break; }
        static IEnumerator OpenChest(Chest c)
        {
            if (c.opened) yield break; c.opened = true; G.chests.Add(c.id); G.stats["chests"]++; Hero.OneShot("Interact", 1);
            Sfx.Open(); I.StartCoroutine(LidAnim(c));
            Fx.Burst(c.x, c.y + 1, c.z, 0xffe7a0, 18, 4, .08f, -1);
            yield return new WaitForSecondsRealtime(.45f);
            var k = c.content; string kind = (string)k["kind"];
            if (kind == "gems") { int v = Json.I(k["val"]); G.gems += v; Sfx.Chest(); Hud.Toast($"Found {v} gems"); Hud.BumpGems(); }
            else if (kind == "arrows") { int v = Json.I(k["val"]); G.arrows = Mathf.Min(G.maxArrows, G.arrows + v); Sfx.Chest(); Hud.Toast($"Found {v} arrows"); }
            else if (kind == "potion") { G.potions = Mathf.Min(5, G.potions + 1); Sfx.Chest(); Hud.Toast("Found a Red Tonic"); }
            else if (kind == "stamina") { P.maxSta += 25; P.sta = P.maxSta; yield return Dialog.ShowGet("stamina", "Stamina Vessel", "Your stamina wheel grows. You can sprint, climb and glide for longer."); }
            else if (kind == "item")
            {
                string id = (string)k["id"]; var d = Items.ITEMS[id];
                if (!Items.AddItem(id, 1, true)) { Items.DropItem(id, c.x + 1.2f, c.z + 1.2f, c.y); Hud.Toast($"No room. The {d.name} was left on the ground."); }
                yield return Dialog.ShowGet(id, d.name, d.desc);
            }
            else if (kind == "satchel") { G.satchel = true; yield return Dialog.ShowGet("satchel", "Pip's Satchel", G.Q("pip") > 0 ? "Bring it back to Pip in Meadowrest." : "A merchant's satchel. Someone in Meadowrest must be missing it."); if (G.Q("pip") < 2) G.quest["pip"] = 2; }
            SaveGame();
        }
        static IEnumerator LidAnim(Chest c) { float t = 0; while (t < .7f) { t += .05f; Rig.Rot(c.lid, -Mathf.Min(1.9f, t * 3), 0, 0); yield return null; } }

        // ---------- camps, ruins, blobs ----------
        void BuildCamps()
        {
            var contents = new[] { Content("gems", 30), Content("arrows", 12), Content("gems", 50), Content("potion") };
            for (int i = 0; i < World.CAMPS.Length; i++)
            {
                var c = World.CAMPS[i]; c.enemies.Clear();
                int n = c.brute ? 1 : 2 + (i % 2);
                for (int k = 0; k < n; k++) { float a = k / (float)n * EV.TAU + i; c.enemies.Add(Enemies.SpawnEnemy(k == 0 && i % 3 == 0 && !c.brute ? "archer" : "grub", c.x + Mathf.Cos(a) * 4.5f, c.z + Mathf.Sin(a) * 4.5f, false, c)); }
                if (c.brute) c.enemies.Add(Enemies.SpawnEnemy("brute", c.x + 3, c.z - 3, false, c));
                var content = c.satchel ? Content("satchel") : c.brute && i == 1 ? Content("stamina") : contents[i % 4];
                float ca = i * 1.7f + 2.2f, cx = c.x + Mathf.Cos(ca) * 7.5f, cz = c.z + Mathf.Sin(ca) * 7.5f;
                c.chest = AddChest("camp" + i, cx, cz, World.GroundH(cx, cz), content, c);
                if (G.chests.Contains("camp" + i)) c.cleared = true;
                for (int k = 0; k < 2; k++) { float b = i * 2.3f + k * 2.5f + 1; Enemies.AddCrate(c.x + Mathf.Cos(b) * 8.5f, c.z + Mathf.Sin(b) * 8.5f); }
                c.fire = Rig.Part(JS, Rig.Cone(.45f, 1.1f, 7), Mats.Glow(0xff8a30), c.x, c.y + .55f, c.z, false).gameObject;
                var lt = new GameObject("campfire light").AddComponent<Light>(); lt.type = LightType.Point; lt.color = EV.Hex(0xff9a40); lt.range = 9; lt.intensity = 1.6f; lt.transform.SetParent(c.fire.transform, false); lt.transform.localPosition = Vector3.up * .6f;
            }
        }
        void BuildRuinChests()
        {
            var cont = new[] { Content("item", "axe_wood"), Content("arrows", 8), Content("item", "dagger"), Content("item", "shield_spiked"), Content("item", "xbow_light"), Content("gems", 40), Content("item", "shield_barb"), Content("item", "royal_blade") };
            for (int i = 0; i < World.RUINS.Count; i++)
            {
                var r = World.RUINS[i];
                if (i % 2 == 0) { float a = i * 2.1f, x = r.x + Mathf.Cos(a) * 4, z = r.y + Mathf.Sin(a) * 4; AddChest("ruin" + i, x, z, World.GroundH(x, z), cont[(i / 2) % 8]); }
                else Enemies.AddCrate(r.x + 3, r.y - 3);
            }
        }
        void SpawnBlobs()
        {
            EV.seedN = 31337;
            for (int i = 0, tries = 0; i < 52 && tries < 2000; tries++)
            {
                float a = EV.SR(0, EV.TAU), r = EV.SR(70, 520), x = Mathf.Cos(a) * r, z = Mathf.Sin(a) * r, h = World.GroundH(x, z); int t = World.TypeAt(x, z);
                if (h < 2 || t == 5 || t == 7 || t == 3 || EV.Hypot(x - World.VILLAGE.x, z - World.VILLAGE.y) < 95 || EV.Hypot(x - World.ARENA_X, z - World.ARENA_Z) < 45) continue;
                Enemies.SpawnEnemy("blob", x, z); if (EV.SRand() < .4f) Enemies.SpawnEnemy("blob", x + 2.5f, z + 1.5f); i++;
            }
        }

        // ---------- lanterns ----------
        void PlaceLanterns()
        {
            EV.seedN = 9090;
            for (int i = 0; i < 15; i++)
            {
                Vector3? best = null; float bs = -1e9f;
                for (int k = 0; k < 40; k++)
                {
                    float a = (i + EV.SR(0, 1)) / 15 * EV.TAU, r = EV.SR(110, 500), x = Mathf.Cos(a) * r, z = Mathf.Sin(a) * r, h = World.GroundH(x, z); int t = World.TypeAt(x, z);
                    if (h < 2 || t == 5 || t == 7 || t == 1 || World.GroundN(x, z).y < .75f) continue;
                    float sc = h * .6f + EV.SR(0, 25) + (t == 6 ? 15 : 0); if (sc > bs) { bs = sc; best = new Vector3(x, h, z); }
                }
                if (best == null) continue; var B = best.Value;
                string id = "l" + i; var g = Rig.Group(JS, B.x, B.y, B.z, "lantern_" + id);
                Rig.Part(g, Rig.Cyl(.06f, .08f, 1.6f, 6), Mats.Lit(0x6b4329), 0, .8f, 0); Rig.Part(g, Rig.Box(.5f, .06f, .06f), Mats.Lit(0x6b4329), .2f, 1.58f, 0);
                var lan = Rig.Group(g, .42f, 1.32f, 0, "lan");
                Rig.Part(lan, Rig.Cyl(.16f, .2f, .36f, 6), Mats.Glow(0xffc86a), 0, 0, 0, false); Rig.Part(lan, Rig.Cone(.22f, .16f, 6), Mats.Lit(0x3a2a20), 0, .25f, 0); Rig.Part(lan, Rig.Cyl(.2f, .2f, .05f, 6), Mats.Lit(0x3a2a20), 0, -.2f, 0);
                var L = new Lantern { id = id, x = B.x, z = B.z, y = B.y, g = g, lan = lan, got = G.lanterns.Contains(id) }; g.gameObject.SetActive(!L.got); LANTERNS.Add(L); PROPS.Add(g);
                AddInter(new Inter
                {
                    x = B.x + .4f, z = B.z, y = B.y + 1, r = 2.4f, label = () => L.got ? null : "Take lantern",
                    act = () =>
                    {
                        L.got = true; G.lanterns.Add(id); g.gameObject.SetActive(false); Hero.OneShot("PickUp", .9f); Sfx.Chest(); Fx.Burst(L.x, L.y + 1.3f, L.z, 0xffd27a, 20, 3, .08f, -2);
                        int n = G.lanterns.Count; Hud.Toast($"Festival lantern {n}/15"); if (n == 1 && G.Q("lant") == 0) Hud.Toast("Elder Maren might like to hear about these"); SaveGame();
                    }
                });
            }
        }

        // ---------- Ember Spire barrier ----------
        static Transform barrier, emberFlame; static Material barrierMat, flameMat; static float barrierA = 1;
        void BuildBarrier()
        {
            barrierMat = Mats.Transparent(EV.Hex(0xff8030, .25f));
            barrier = Rig.Part(JS, MeshKit.Cached("barrier", () => MeshKit.DoubleSided(MeshKit.Sphere(32, 48, 24, 0, EV.TAU, 0, Mathf.PI / 2))), barrierMat, World.ARENA_X, World.ARENA_Y - 2, World.ARENA_Z, false);
            flameMat = Mats.Glow(EV.Hex(0x5a3a2a), true);
            emberFlame = Rig.Part(JS, Rig.Sph(2.4f, 16, 12), flameMat, 0, World.GroundH(0, -112) + 64, -112, false);
        }
        static IEnumerator BossIntro()
        {
            G.barrierUp = false; G.cine = true; if (P.lockE != null) Hero.SetLock(null); if (P.aim) Hero.AimEnd(false);
            P.vel = Vector3.zero; P.gliding = false;
            float t0 = G.time0;
            CAM.cineCam = dt => { float k = Mathf.Min(1, (G.time0 - t0) / 5); Hero.SetCam(cam, new Vector3(World.ARENA_X + Mathf.Sin(k * 1.2f) * 30, World.ARENA_Y + 8 + k * 4, World.ARENA_Z + 28 - k * 6), new Vector3(World.ARENA_X, World.ARENA_Y + 5 - k, World.ARENA_Z - 14)); };
            Sfx.Boom();
            yield return new WaitForSecondsRealtime(1.2f); Enemies.SpawnBoss(); Hud.Banner("The Hollow Warden", "Thief of the Ember", 3.5f);
            yield return new WaitForSecondsRealtime(3.8f);
            G.cine = false; CAM.cineCam = null; G.arenaLock = true;
            float d = EV.Hypot(P.pos.x - World.ARENA_X, P.pos.z - World.ARENA_Z);
            if (d > 26) { P.pos.x = World.ARENA_X + (P.pos.x - World.ARENA_X) / d * 24; P.pos.z = World.ARENA_Z + (P.pos.z - World.ARENA_Z) / d * 24; P.pos.y = World.GetFloor(P.pos.x, P.pos.z); }
        }
        public static void OnBossDefeated() { I.StartCoroutine(BossDefeated()); }
        static IEnumerator BossDefeated()
        {
            G.bossDone = true; G.quest["main"] = 3; G.arenaLock = false; G.warm = 1; G.checkpoint = "village";
            Mats.SetColor(flameMat, EV.Hex(0xffa040)); Fx.Burst(0, emberFlame.localPosition.y, -112, 0xffd080, 80, 18, .25f, -1);
            foreach (var e in Enemies.ENEMIES.ToArray()) if (e.trial && e.alive) Enemies.KillEnemy(e, true);
            Enemies.BOSS = null;
            SaveGame(); yield return new WaitForSecondsRealtime(2.5f);
            Hud.ShowWin();
        }
        public static void OnEnemyKilled(Enemy e) { }

        // ---------- objectives ----------
        public static Objective Obj(string t, string x) => new Objective { title = t, text = x };
        public static Objective Obj(string t, string x, float px, float pz) => new Objective { title = t, text = x, x = px, z = pz };
        public static Objective CurrentObjective()
        {
            if (G.challenge != null) return new Objective { title = G.challenge.title, text = G.challenge.text(), x = G.challenge.x, z = G.challenge.z };
            if (G.hint != null) { if (EV.Hypot(G.hint.x - P.pos.x, G.hint.z - P.pos.z) < 8) G.hint = null; else return G.hint; }
            var maren = World.NPCSPOTS["maren"]; var pip = World.NPCSPOTS["pip"]; float main = G.Q("main"), pq = G.Q("pip");
            if (G.V("dov") == 1 && main != 0) return Obj("Dov's Parcel", "Bring the parcel to Pip", pip.x, pip.z);
            if (main == 0) return Obj("The Fading Ember", "Speak with Elder Maren", maren.x, maren.z);
            if (main == 1)
            {
                if (G.trial != null) return Obj(G.trial.s.name, G.trial.s.desc, G.trial.s.x, G.trial.s.z);
                Shrine best = null; float bd = 1e9f;
                foreach (var s in World.SHRINES) { if (G.shrines.Contains(s.id) || !G.known.Contains(s.id)) continue; float d = EV.Hypot(s.x - P.pos.x, s.z - P.pos.z); if (d < bd) { bd = d; best = s; } }
                if (best != null) return Obj("The Fading Ember", $"{(best.solved ? "Claim the shard at" : "Visit")} the {best.name} · {G.shards}/4", best.x, best.z);
                Tower bt = null; bd = 1e9f; foreach (var t in World.TOWERS) { if (G.towers.Contains(t.id)) continue; float d = EV.Hypot(t.x - P.pos.x, t.z - P.pos.z); if (d < bd) { bd = d; bt = t; } }
                if (bt != null) return Obj("The Fading Ember", $"Climb {bt.name} to find more shrines · {G.shards}/4", bt.x, bt.z);
                return Obj("The Fading Ember", $"Explore to find the remaining shrines · {G.shards}/4");
            }
            if (main == 2) return Obj("The Ember Spire", "Defeat the Hollow Warden", World.ARENA_X, World.ARENA_Z);
            if (main == 3) return Obj("Homecoming", "Return to Elder Maren", maren.x, maren.z);
            if (pq == 1) return Obj("Pip's Satchel", "Raid the skeleton camp in Thornwood", World.CAMPS[2].x, World.CAMPS[2].z);
            if (pq == 2) return Obj("Pip's Satchel", "Return the satchel to Pip", pip.x, pip.z);
            return Obj("Free roam", $"Lanterns {G.lanterns.Count}/15 · chests {G.chests.Count}/{CHESTS.Count}");
        }

        // ---------- fog of war ----------
        public const int FOGN = 96; public static readonly byte[] FOG = new byte[FOGN * FOGN];
        public static Texture2D fogTex; static bool fogDirty;
        static void ResetFog()
        {
            if (fogTex == null) fogTex = new Texture2D(FOGN, FOGN, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear };
            System.Array.Clear(FOG, 0, FOG.Length); fogDirty = true; ApplyFog();
        }
        public static void RevealFog(float x, float z, float r)
        {
            float c = World.WS / FOGN;
            for (int j = Mathf.FloorToInt((z - r + World.HALF) / c); j <= Mathf.FloorToInt((z + r + World.HALF) / c); j++)
                for (int i = Mathf.FloorToInt((x - r + World.HALF) / c); i <= Mathf.FloorToInt((x + r + World.HALF) / c); i++)
                {
                    if (i < 0 || j < 0 || i >= FOGN || j >= FOGN) continue; float cx = -World.HALF + (i + .5f) * c, cz = -World.HALF + (j + .5f) * c;
                    if (EV.Hypot(cx - x, cz - z) < r && FOG[j * FOGN + i] == 0) { FOG[j * FOGN + i] = 1; fogDirty = true; }
                }
        }
        static void ApplyFog()
        {
            if (!fogDirty) return; fogDirty = false;
            var px = new Color32[FOGN * FOGN]; var parch = new Color32(0xd8, 0xcd, 0xb0, 255);
            // map texture rows run north (top) to south: row 0 of a Texture2D is the bottom, so z=+HALF is row 0
            for (int j = 0; j < FOGN; j++) for (int i = 0; i < FOGN; i++) { var c = parch; c.a = FOG[j * FOGN + i] != 0 ? (byte)0 : (byte)255; px[(FOGN - 1 - j) * FOGN + i] = c; }
            fogTex.SetPixels32(px); fogTex.Apply();
        }
        public static bool FogAt(float x, float z) { float c = World.WS / FOGN; int i = Mathf.FloorToInt((x + World.HALF) / c), j = Mathf.FloorToInt((z + World.HALF) / c); return i >= 0 && j >= 0 && i < FOGN && j < FOGN && FOG[j * FOGN + i] != 0; }
        static string FogToStr() { var b = new byte[(FOG.Length + 7) / 8]; for (int i = 0; i < FOG.Length; i++) if (FOG[i] != 0) b[i >> 3] |= (byte)(1 << (i & 7)); return System.Convert.ToBase64String(b); }
        static void FogFromStr(string s)
        {
            System.Array.Clear(FOG, 0, FOG.Length); fogDirty = true; if (string.IsNullOrEmpty(s)) return;
            try { var b = System.Convert.FromBase64String(s); for (int i = 0; i < FOG.Length && (i >> 3) < b.Length; i++) if (((b[i >> 3] >> (i & 7)) & 1) != 0) FOG[i] = 1; } catch { }
        }

        // ---------- save / load ----------
        static Dictionary<string, object> SetD(HashSet<string> s) { var d = new Dictionary<string, object>(); foreach (var k in s) d[k] = 1; return d; }
        static void GetSet(HashSet<string> s, object o) { s.Clear(); foreach (var k in Json.D(o).Keys) s.Add(k); }
        static Dictionary<string, object> NumD(Dictionary<string, float> d) { var r = new Dictionary<string, object>(); foreach (var kv in d) r[kv.Key] = kv.Value; return r; }
        static List<object> GearL(List<Gear> l) => l.Select(g => (object)new Dictionary<string, object> { { "id", g.id }, { "dur", g.dur } }).ToList();
        public static void SaveGame()
        {
            if (!G.started) return;
            var I = G.inv; var quest = NumD(G.quest); quest["v"] = NumD(G.qv);
            var inv = new Dictionary<string, object> {
                { "weapons", GearL(I.weapons) }, { "shields", GearL(I.shields) }, { "bows", GearL(I.bows) },
                { "mats", I.mats.ToDictionary(kv => kv.Key, kv => (object)kv.Value) },
                { "food", I.food.Select(f => (object)new Dictionary<string, object> { { "name", f.name }, { "desc", f.desc }, { "buff", f.buff }, { "heal", f.heal }, { "dur", f.dur }, { "sta", f.sta }, { "extra", f.extra }, { "dubious", f.dubious } }).ToList() },
                { "eq", I.eq.ToDictionary(kv => kv.Key, kv => (object)kv.Value) } };
            var d = new Dictionary<string, object> {
                { "v", 1 }, { "inv", inv }, { "pos", new List<object> { P.pos.x, P.pos.y, P.pos.z } }, { "yaw", P.yaw }, { "hp", P.hp }, { "maxHp", P.maxHp }, { "maxSta", P.maxSta },
                { "gems", G.gems }, { "arrows", G.arrows }, { "maxArrows", G.maxArrows }, { "potions", G.potions }, { "shards", G.shards }, { "glider", Hero.HasGlider }, { "satchel", G.satchel },
                { "quest", quest }, { "shrines", SetD(G.shrines) }, { "towers", SetD(G.towers) }, { "chests", SetD(G.chests) }, { "lanterns", SetD(G.lanterns) }, { "rewards", SetD(G.rewards) }, { "known", SetD(G.known) },
                { "checkpoint", G.checkpoint }, { "clock", G.clock }, { "day", G.day }, { "stats", NumD(G.stats) }, { "fog", FogToStr() }, { "bossDone", G.bossDone }, { "warm", G.warm }, { "cuts", null } };
            PlayerPrefs.SetString(SAVE, Json.Write(d)); PlayerPrefs.Save();
        }
        static List<Gear> ReadGear(object o) => (o as List<object> ?? new List<object>()).Select(x => { var d = Json.D(x); return new Gear { id = (string)Json.Get(d, "id"), dur = Json.F(Json.Get(d, "dur")) }; }).Where(g => g.id != null && Items.ITEMS.ContainsKey(g.id)).ToList();
        static void LoadGame(Dictionary<string, object> d)
        {
            var pos = Json.Get(d, "pos") as List<object>; if (pos != null && pos.Count == 3) P.pos = new Vector3(Json.F(pos[0]), Json.F(pos[1]), Json.F(pos[2]));
            P.yaw = Json.F(Json.Get(d, "yaw"), Mathf.PI); P.maxHp = Json.F(Json.Get(d, "maxHp"), 12); P.hp = Mathf.Max(4, Json.F(Json.Get(d, "hp"), 12)); P.maxSta = Json.F(Json.Get(d, "maxSta"), 100); P.sta = P.maxSta;
            G.gems = Json.I(Json.Get(d, "gems")); G.arrows = Json.I(Json.Get(d, "arrows"), 10); G.maxArrows = Json.I(Json.Get(d, "maxArrows"), 30); G.potions = Json.I(Json.Get(d, "potions")); G.shards = Json.I(Json.Get(d, "shards"));
            G.satchel = Json.B(Json.Get(d, "satchel"));
            var q = Json.D(Json.Get(d, "quest")); G.quest.Clear(); G.qv.Clear();
            foreach (var kv in q) { if (kv.Key == "v") { foreach (var v in Json.D(kv.Value)) if (v.Value is double || v.Value is bool) G.qv[v.Key] = v.Value is bool bb ? (bb ? 1 : 0) : Json.F(v.Value); } else if (kv.Value is double) G.quest[kv.Key] = Json.F(kv.Value); }
            GetSet(G.shrines, Json.Get(d, "shrines")); GetSet(G.towers, Json.Get(d, "towers")); GetSet(G.chests, Json.Get(d, "chests")); GetSet(G.lanterns, Json.Get(d, "lanterns")); GetSet(G.rewards, Json.Get(d, "rewards")); GetSet(G.known, Json.Get(d, "known"));
            G.checkpoint = Json.Get(d, "checkpoint") as string ?? "village"; G.clock = Json.F(Json.Get(d, "clock"), 17); G.day = Json.I(Json.Get(d, "day"), 1);
            foreach (var kv in Json.D(Json.Get(d, "stats"))) G.stats[kv.Key] = Json.F(kv.Value);
            G.bossDone = Json.B(Json.Get(d, "bossDone")); G.warm = Json.F(Json.Get(d, "warm"));
            Hero.HasGlider = Json.B(Json.Get(d, "glider")); FogFromStr(Json.Get(d, "fog") as string);
            var inv = Json.Get(d, "inv") as Dictionary<string, object>;
            if (inv == null) G.inv = Items.NewInventory();
            else
            {
                var I = new Inventory { weapons = ReadGear(Json.Get(inv, "weapons")), shields = ReadGear(Json.Get(inv, "shields")), bows = ReadGear(Json.Get(inv, "bows")) };
                foreach (var kv in Json.D(Json.Get(inv, "mats"))) if (Items.ITEMS.ContainsKey(kv.Key)) I.mats[kv.Key] = Json.I(kv.Value);
                foreach (var f in (Json.Get(inv, "food") as List<object> ?? new List<object>())) { var fd = Json.D(f); I.food.Add(new Dish { name = Json.Get(fd, "name") as string ?? "Dish", desc = Json.Get(fd, "desc") as string ?? "", buff = Json.Get(fd, "buff") as string, heal = Json.F(Json.Get(fd, "heal")), dur = Json.F(Json.Get(fd, "dur")), sta = Json.F(Json.Get(fd, "sta")), extra = Json.F(Json.Get(fd, "extra")), dubious = Json.B(Json.Get(fd, "dubious")) }); }
                foreach (var kv in Json.D(Json.Get(inv, "eq"))) { int v = Json.I(kv.Value, -1); var l = I.Cat(kv.Key); I.eq[kv.Key] = v >= 0 && v < l.Count ? v : (l.Count > 0 ? 0 : -1); }
                G.inv = I;
            }
            ApplyWorldState();
        }
        static void ApplyWorldState()
        {
            foreach (var c in CHESTS) { c.opened = G.chests.Contains(c.id); Rig.Rot(c.lid, c.opened ? -1.9f : 0, 0, 0); if (c.camp != null && c.opened) { c.locked = false; c.camp.cleared = true; } }
            foreach (var L in LANTERNS) { L.got = G.lanterns.Contains(L.id); L.g.gameObject.SetActive(!L.got); }
            foreach (var t in World.TOWERS) Mats.SetColor(towerMats[t], EV.Hex(G.towers.Contains(t.id) ? 0x6fe8ff : 0x6a7a8a));
            foreach (var s in World.SHRINES) { ShrineColors(s, G.shrines.Contains(s.id)); s.solved = false; s.orb.SetActive(false); }
            { var w = World.SH("weight"); w.cageOpen = G.shrines.Contains("weight"); foreach (var c in w.cageCols) c.off = w.cageOpen; }
            G.barrierUp = !G.bossDone; Mats.SetColor(flameMat, EV.Hex(G.bossDone ? 0xffa040 : 0x5a3a2a));
            if (G.trial != null) EndTrial(false); if (G.challenge != null) G.challenge = null;
        }
        public static void UnlockAll()
        {
            foreach (var t in World.TOWERS) G.towers.Add(t.id); foreach (var s in World.SHRINES) { G.known.Add(s.id); G.shrines.Add(s.id); }
            G.shards = World.SHRINES.Length; G.barrierUp = false;
            G.gems = Mathf.Max(G.gems, 9999); G.maxArrows = 50; G.arrows = 50; G.potions = 5; G.satchel = false; Hero.HasGlider = true;
            P.maxHp = Mathf.Max(P.maxHp, 12 + World.SHRINES.Length * 4 + 4); P.hp = P.maxHp; P.maxSta = Mathf.Max(P.maxSta, 250); P.sta = P.maxSta;
            foreach (var L in LANTERNS) G.lanterns.Add(L.id); G.quest["lant"] = Mathf.Max(G.Q("lant"), 1); G.rewards.Add("l5"); G.rewards.Add("l10"); G.rewards.Add("l15");
            if (G.quest["main"] < 1) G.quest["main"] = 1;
            var I = G.inv ?? (G.inv = Items.NewInventory());
            foreach (var kv in Items.ITEMS)
            {
                var d = kv.Value;
                if (d.cat == "weapons" || d.cat == "shields" || d.cat == "bows") { var l = I.Cat(d.cat); var x = l.Find(g => g.id == kv.Key); if (x == null && l.Count < Items.MAX[d.cat]) l.Add(new Gear { id = kv.Key, dur = d.dur }); else if (x != null) x.dur = d.dur; }
                else if (d.cat == "mats") I.mats[kv.Key] = 20;
            }
            RevealFog(0, 0, 2000); ApplyWorldState(); Hero.RefreshEquipVisuals(); SaveGame(); Sfx.Reveal(); Hud.Toast("Everything unlocked");
        }
        public static Vector2 CheckpointPos()
        {
            var id = G.checkpoint;
            if (id == "village" || string.IsNullOrEmpty(id)) return new Vector2(World.VILLAGE.x - 4, World.VILLAGE.y + 15);
            var s = World.SH(id); if (s != null) return new Vector2(s.x + 4, s.z + 4);
            foreach (var t in World.TOWERS) if (t.id == id) return new Vector2(t.x, t.z + 6);
            return new Vector2(World.VILLAGE.x, World.VILLAGE.y + 15);
        }
        public static void Teleport(float x, float z)
        {
            P.pos = new Vector3(x, World.GetFloor(x, z, World.GroundH(x, z) + 1) + .1f, z); P.vel = Vector3.zero; P.lastSafe = P.pos;
            CAM.tgt = new Vector3(x, P.pos.y + 1.5f, z); WorldView.RebuildGrass(P.pos, G.time0, true);
        }
        public static IEnumerator Revive()
        {
            yield return Hud.Fade(true);
            if (G.trial != null) EndTrial(true);
            var B = Enemies.BOSS;
            if (B != null) { Object.Destroy(B.g.gameObject); Enemies.ENEMIES.Remove(B); Enemies.BOSS = null; G.barrierUp = true; G.arenaLock = false; Fx.Wave(false); foreach (var e in Enemies.ENEMIES.ToArray()) if (e.trial && e.alive) Enemies.KillEnemy(e, true); }
            foreach (var p in Enemies.PROJ) Object.Destroy(p.mesh.gameObject); Enemies.PROJ.Clear();
            foreach (var e in Enemies.ENEMIES) if (e.alive && e.state != "idle") { e.state = "return"; e.st = 0; }
            P.dead = false; P.hp = P.maxHp; P.sta = P.maxSta; P.exhausted = false; P.iframe = 2;
            var c = CheckpointPos(); Teleport(c.x, c.y); SaveGame();
            Fx.Warp("in", P.pos.x, P.pos.y, P.pos.z, 0xffd08a); yield return Hud.Fade(false);
        }
        public static IEnumerator FastTravel(string id, float x, float z, string name)
        {
            Hud.CloseMenu(); G.cine = true; CAM.cineCam = dt => { };
            Fx.Warp("out", P.pos.x, P.pos.y, P.pos.z); yield return new WaitForSecondsRealtime(.65f); yield return Hud.Fade(true);
            var c = id == "village" ? new Vector2(World.VILLAGE.x - 4, World.VILLAGE.y + 15) : World.SH(id) != null ? new Vector2(x + 4, z + 4) : new Vector2(x, z + 6);
            Teleport(c.x, c.y); CAM.yaw = P.yaw + Mathf.PI; yield return new WaitForSecondsRealtime(.25f); Fx.Warp("in", P.pos.x, P.pos.y, P.pos.z);
            CAM.cineCam = null; G.cine = false; yield return Hud.Fade(false); Hud.Banner(name, "", 2);
        }

        // ---------- start ----------
        /// <summary>Put all game state back to a fresh start (used at boot and for a new game).</summary>
        public static void ResetState()
        {
            G.started = G.paused = G.dialog = G.cine = G.getOpen = G.satchel = G.arenaLock = G.bossDone = G.script = false; G.barrierUp = true;
            G.time0 = 0; G.clock = 8.5f; G.hitstop = G.slow = G.warm = G.extraHp = G.flurry = 0; G.day = 1; G.gems = 0; G.arrows = 10; G.maxArrows = 30; G.potions = 1; G.shards = 0;
            G.stats = new System.Collections.Generic.Dictionary<string, float> { { "kills", 0 }, { "deaths", 0 }, { "play", 0 }, { "chests", 0 } };
            G.quest = new System.Collections.Generic.Dictionary<string, float> { { "main", 0 }, { "pip", 0 }, { "lant", 0 } }; G.qv.Clear();
            G.shrines.Clear(); G.towers.Clear(); G.chests.Clear(); G.lanterns.Clear(); G.rewards.Clear(); G.known.Clear();
            G.checkpoint = "village"; G.trial = null; G.challenge = null; G.hint = null; G.buff = null; G.flurryTarget = null; G.inv = null; G.region = null;
            P.Reset();
        }
        public static bool HasSave => PlayerPrefs.HasKey(SAVE);
        public static IEnumerator StartGame(bool fresh)
        {
            Sfx.UI(); Hud.screen = Hud.Screen.None;
            if (fresh)
            {
                PlayerPrefs.DeleteKey(SAVE); float t0g = G.time0; ResetState(); G.time0 = t0g; Hero.HasGlider = false; ResetFog(); ApplyWorldState();
                G.inv = Items.NewInventory(); G.clock = 8.5f; G.cine = true;
                string[] lines = { "For a thousand years, the Ember burned above the wilds.", "Then something hollow climbed the Spire, and the light began to fade.", "In the village of Meadowrest, a traveler wakes." };
                float t0 = G.time0;
                CAM.cineCam = dt => { float k = (G.time0 - t0) / 14; Hero.SetCam(cam, new Vector3(Mathf.Sin(k * 1.3f + 2) * 160, 75 - k * 30, -80 + Mathf.Cos(k * 1.3f + 2) * 160 + k * 200), new Vector3(0, 30 - k * 10, -80 + k * 300)); };
                Hud.skipStory = false;
                foreach (var l in lines) { if (Hud.skipStory) break; Hud.story = l; for (int i = 0; i < 38 && !Hud.skipStory; i++) yield return new WaitForSecondsRealtime(.1f); Hud.story = null; for (int i = 0; i < 12 && !Hud.skipStory; i++) yield return new WaitForSecondsRealtime(.1f); }
                Hud.story = null;
                yield return Hud.Fade(true); G.cine = false; CAM.cineCam = null;
                Teleport(World.VILLAGE.x + 1, World.VILLAGE.y + 20); P.yaw = Mathf.PI; CAM.yaw = 0; CAM.pitch = .3f;
                G.started = true; SaveGame();
                yield return Hud.Fade(false);
                Hud.Banner("Meadowrest", "Last village of the warm valley", 3.5f);
                After(1.5f, () => Hud.Toast("Click the game to control the camera · E to talk"));
            }
            else
            {
                yield return Hud.Fade(true);
                var d = Json.D(Json.Read(PlayerPrefs.GetString(SAVE, "{}"))); LoadGame(d);
                Teleport(P.pos.x, P.pos.z); CAM.yaw = P.yaw + Mathf.PI; G.started = true;
                yield return Hud.Fade(false);
                Hud.Banner(World.RegionAt(P.pos.x, P.pos.z).name, "Welcome back", 2.5f);
            }
            if (G.inv == null) G.inv = Items.NewInventory(); Hero.RefreshEquipVisuals();
            G.region = World.RegionAt(P.pos.x, P.pos.z); regionSeen[G.region.id] = G.time0;
            RevealFog(P.pos.x, P.pos.z, 80);
            GameInput.Lock(true);
        }

        // ---------- interact & input ----------
        public static Inter NearestInter()
        {
            if (!Hero.CanAct() || (!P.onGround && !P.swim)) return null;
            Inter best = null; float bd = 1e9f;
            foreach (var it in INTER) { float d = EV.Hypot(P.pos.x - it.x, P.pos.z - it.z); if (d > it.r || Mathf.Abs(P.pos.y + 1 - it.y) > 3) continue; var l = it.label(); if (l == null) continue; if (d < bd) { bd = d; best = it; } }
            return best;
        }
        public static Inter current;
        static void Interact()
        {
            var it = current; if (it == null || !Hero.CanAct() || G.script) return;
            if (it.co != null) I.StartCoroutine(Script(it.co())); else it.act?.Invoke();
        }
        public static IEnumerator Script(IEnumerator body) { G.script = true; try { yield return body; } finally { G.script = false; } }
        public static void DrinkPotion()
        {
            if (!Hero.CanAct() || G.potions <= 0) { if (G.potions <= 0) Hud.Toast("No tonics left"); return; }
            if (P.hp >= P.maxHp) { Hud.Toast("Already at full health"); return; }
            G.potions--; P.hp = Mathf.Min(P.maxHp, P.hp + 12); Sfx.Heart(); Fx.Burst(P.pos.x, P.pos.y + 1, P.pos.z, 0xff8090, 16, 3, .08f, -3);
        }
        void HandleInput()
        {
            if (!G.started) return;
            if (G.dialog) { Dialog.HandleInput(); return; }
            if (GameInput.Down(KeyCode.Escape) || GameInput.Down(KeyCode.P)) { if (G.paused) Hud.CloseAll(); else Hud.OpenMenu(null); return; }
            if (Hud.screen == Hud.Screen.Inventory) { Hud.InvKeys(); return; }
            if (Hud.screen == Hud.Screen.Cooking) { if (GameInput.Down(KeyCode.Tab)) Hud.CloseAll(); return; }
            if (GameInput.Down(KeyCode.Tab) || GameInput.Down(KeyCode.I)) { if (!G.paused) Hud.OpenInventory(); return; }
            if (GameInput.Down(KeyCode.M)) { if (G.paused && Hud.menuTab == "map") Hud.CloseAll(); else if (!G.paused) Hud.OpenMenu("map"); return; }
            if (G.paused) return;
            if (!GameInput.Locked && !G.cine) { if (GameInput.MouseDown(0) || GameInput.MouseDown(1)) { GameInput.Lock(true); return; } }
            // camera
            var md = GameInput.MouseDelta; if (GameInput.Locked) { Inp.camDX += md.x; Inp.camDY -= md.y; }
            float wh = GameInput.Wheel; if (wh != 0) Inp.wheel -= Mathf.Sign(wh);
            if (GameInput.Down(KeyCode.R)) Hero.AimStart(); if (GameInput.Up(KeyCode.R)) Hero.AimEnd(true);
            bool shieldDown = GameInput.Down(KeyCode.K) || (GameInput.Locked && GameInput.MouseDown(1));
            if (shieldDown) Inp.shieldT = G.time0;
            Inp.shield = GameInput.Held(KeyCode.K) || (GameInput.Locked && GameInput.MouseHeld(1));
            bool atkDown = GameInput.Down(KeyCode.J) || (GameInput.Locked && GameInput.MouseDown(0));
            Inp.atk = GameInput.Held(KeyCode.J) || (GameInput.Locked && GameInput.MouseHeld(0));
            if (atkDown) { Inp.atkHeld = 0; Hero.StartAttack(); }
            if (GameInput.Down(KeyCode.Space)) Hero.DoJump();
            if (GameInput.Down(KeyCode.F) || GameInput.Down(KeyCode.L)) Hero.DoRoll();
            if (GameInput.Down(KeyCode.E)) Interact();
            if (GameInput.Down(KeyCode.Q)) Hero.ToggleLock();
            if (GameInput.Down(KeyCode.Alpha1) || GameInput.Down(KeyCode.H)) DrinkPotion();
            if (GameInput.Down(KeyCode.Z)) Items.CycleGear("weapons");
            if (GameInput.Down(KeyCode.X)) Items.CycleGear("shields");
            if (GameInput.Down(KeyCode.C)) Items.CycleGear("bows");
        }

        // ---------- world animation ----------
        static float wispT; static readonly Dictionary<string, float> regionSeen = new Dictionary<string, float>(); static float halfTick;
        static void UpdateWorld(float dt)
        {
            float t = G.time0;
            foreach (var s in World.SHRINES)
            {
                s.gem.transform.localPosition = new Vector3(s.x, s.y + 2.1f + Mathf.Sin(t * 2) * .1f, s.z); s.gem.transform.localRotation = EV.Yaw(t);
                if (s.orb.activeSelf) { s.orb.transform.localPosition = new Vector3(s.x, s.y + 2.6f + Mathf.Sin(t * 2.5f) * .15f, s.z); Rig.Scale(s.orb.transform, 1 + Mathf.Sin(t * 6) * .06f); if (EV.Rnd() < .3f) Fx.Spawn(s.x + EV.Rand(-1, 1), s.y + 2, s.z + EV.Rand(-1, 1), 0, 1.5f, 0, 1, .07f, EV.Hex(0xffc070), 0); }
            }
            foreach (var tw in World.TOWERS) { tw.crystal.transform.localRotation = EV.Yaw(t * .8f); tw.crystal.transform.localPosition = new Vector3(tw.x + 2, tw.top + 2.4f + Mathf.Sin(t * 1.5f + tw.x) * .12f, tw.z - 1.4f); }
            foreach (var L in LANTERNS) if (!L.got) Rig.Rot(L.lan, 0, 0, Mathf.Sin(t * 1.4f + L.x) * .12f);
            foreach (var c in World.CAMPS)
            {
                if (c.fire == null) continue; c.fire.transform.localScale = new Vector3(1 + Mathf.Sin(t * 13 + c.x) * .12f, 1 + Mathf.Sin(t * 17 + c.z) * .2f, 1 + Mathf.Cos(t * 11) * .12f);
                if (EV.Rnd() < dt * 8 && EV.Hypot(P.pos.x - c.x, P.pos.z - c.z) < 60) Fx.Spawn(c.x + EV.Rand(-.3f, .3f), c.y + 1, c.z + EV.Rand(-.3f, .3f), EV.Rand(-.3f, .3f), EV.Rand(1.5f, 3), EV.Rand(-.3f, .3f), EV.Rand(.5f, 1), .07f, EV.Hex(0xffb050), 0);
            }
            Npcs.Update(dt);
            UpdateBlock(dt);
            // barrier
            if (G.barrierUp) { barrierA = EV.Lerp(barrierA, G.shards >= 4 ? 1.3f : .8f, .05f); if (G.shards >= 4 && !G.bossDone && EV.Hypot(P.pos.x - World.ARENA_X, P.pos.z - World.ARENA_Z) < 36 && Enemies.BOSS == null && !G.cine) I.StartCoroutine(BossIntro()); }
            else barrierA = Mathf.Max(0, barrierA - dt * .6f);
            barrier.gameObject.SetActive(barrierA > .01f); Mats.SetColor(barrierMat, EV.Hex(0xff8030, Mathf.Clamp01(barrierA) * (.18f + Mathf.Sin(t * 2) * .04f)));
            Rig.Scale(emberFlame, 1 + Mathf.Sin(t * 3) * .05f);
            // twice a second: fog, discoveries, region banner, prop culling
            if (Mathf.Floor(t * 2) != Mathf.Floor((t - dt) * 2))
            {
                foreach (var g in PROPS) if (g) g.gameObject.SetActive(EV.Hypot(g.localPosition.x - P.pos.x, g.localPosition.z - P.pos.z) < 150 && !LANTERNS.Exists(L => L.g == g && L.got));
                RevealFog(P.pos.x, P.pos.z, 55); ApplyFog();
                foreach (var s in World.SHRINES) if (!G.known.Contains(s.id) && EV.Hypot(s.x - P.pos.x, s.z - P.pos.z) < 70) { G.known.Add(s.id); Hud.Toast($"Discovered: {s.name}"); }
                var r = World.RegionAt(P.pos.x, P.pos.z);
                if (r != G.region) { bool seen = regionSeen.TryGetValue(r.id, out var last); if (G.region != null && (!seen || t - last > 60) && !G.cine) Hud.Banner(r.name, r.sub); regionSeen[r.id] = t; G.region = r; }
            }
            // night wisps
            wispT -= dt;
            if (wispT < 0)
            {
                wispT = 4; var wisps = Enemies.ENEMIES.FindAll(e => e.type == "wisp" && e.alive && !e.trial);
                if (G.IsNight && wisps.Count < 3 && EV.Rnd() < .4f && EV.Hypot(P.pos.x - World.VILLAGE.x, P.pos.z - World.VILLAGE.y) > 110 && G.trial == null)
                { float a = EV.Rand(0, EV.TAU), x = P.pos.x + Mathf.Cos(a) * 34, z = P.pos.z + Mathf.Sin(a) * 34; if (World.GroundH(x, z) > 1) Enemies.SpawnEnemy("wisp", x, z); }
                if (!G.IsNight) foreach (var e in wisps) { Fx.Burst(e.x, e.y + 1, e.z, 0xb07cff, 10, 2, .1f); Enemies.KillEnemy(e, true); }
            }
        }

        // ---------- main loop ----------
        float saveT = 15; public static float dayK = 1; public static bool combat;
        void Update()
        {
            float rdt = Mathf.Min(.05f, Time.unscaledDeltaTime);
            for (int i = timers.Count - 1; i >= 0; i--) { timers[i].t -= rdt; if (timers[i].t <= 0) { var a = timers[i].a; timers.RemoveAt(i); a(); } }
            if (cam == null) return;
            HandleInput();
            G.time0 += rdt; if (Inp.atk) Inp.atkHeld += rdt;
            float dt = rdt;
            if (G.hitstop > 0) { G.hitstop -= rdt; dt *= .06f; }
            if (G.slow > 0) { G.slow -= rdt; dt *= .3f; }
            if (P.aim) { P.aimT += rdt; if (!P.onGround && !P.swim && !P.climb) { dt *= .3f; Hero.UseSta(rdt * 12); if (P.sta <= 0) Hero.AimEnd(false); } }
            if (G.started && !G.paused)
            {
                if (!G.dialog)
                {
                    Hero.Update(dt);
                    float edt = G.flurry > 0 ? dt * .1f : dt; Items.UpdateFlurry(rdt); Items.UpdateBuffs(dt); Items.UpdateGather(dt);
                    if (!G.cine) { Enemies.Update(edt); Enemies.UpdateProjectiles(edt); Enemies.UpdatePickups(dt); UpdateTrial(dt); }
                    G.clock += dt / 40; if (G.clock >= 24) { G.clock -= 24; G.day++; }
                    G.stats["play"] += rdt;
                }
                UpdateWorld(dt);
                saveT -= rdt; if (saveT < 0) { saveT = 15; if (!P.dead && !G.arenaLock) SaveGame(); }
            }
            else if (!G.started && !G.cine)
            {
                float t = G.time0 * .04f; Hero.SetCam(cam, new Vector3(Mathf.Sin(t) * 120, 70, -80 + Mathf.Cos(t) * 120), new Vector3(0, 30, -80));
            }
            if (G.started || G.cine) Hero.UpdateCamera(rdt, cam);
            var camJS = EV.ToJS(cam.transform.position);
            float rain = Fx.UpdateWeather(G.started ? dt : 0, camJS, P.pos);
            dayK = WorldView.UpdateSky(G.clock, rain, G.IsNight, G.warm, cam);
            if (G.started) WorldView.RebuildGrass(P.pos, G.time0, false);
            WorldView.DrawTrees(camJS); WorldView.DrawGrass();
            Fx.Update(rdt, G.time0, cam, G.started ? P.pos : camJS, dayK);
            Sfx.Ambience(rdt, dayK, rain, G.started && !G.paused, P.pos.y, P.gliding);
            combat = G.started && Enemies.ENEMIES.Exists(e => e.alive && (e.state == "chase" || e.state == "windup" || e.state == "attack") && EV.Hypot(e.x - P.pos.x, e.z - P.pos.z) < 30) || (Enemies.BOSS != null && Enemies.BOSS.alive);
            Sfx.Music(rdt, WantedTrack(rdt, combat));
            Hud.Tick(rdt);
        }
        static float combatHold;
        static string WantedTrack(float dt, bool combat)
        {
            combatHold -= dt;
            if (Enemies.BOSS != null && Enemies.BOSS.alive) return "boss";
            if (combat) combatHold = 4; if (combatHold > 0) return "combat";
            if (!G.started) return "field";
            if (G.trial != null || System.Array.Exists(World.SHRINES, s => !G.shrines.Contains(s.id) && EV.Hypot(s.x - P.pos.x, s.z - P.pos.z) < 30)) return "shrine";
            if (EV.Hypot(P.pos.x - World.VILLAGE.x, P.pos.z - World.VILLAGE.y) < 110) return "village";
            if (G.IsNight) return "night";
            var r = World.RegionAt(P.pos.x, P.pos.z).id; if (r == "thorn" || World.ForestD(P.pos.x, P.pos.z) > .6f || r == "spire") return "forest";
            return "field";
        }
        void OnGUI() { Hud.Draw(); }
        void OnApplicationQuit() { if (G.started && !P.dead && !G.arenaLock) SaveGame(); }
        void OnApplicationFocus(bool f) { if (!f) { Inp.atk = Inp.shield = false; } }
    }
}
