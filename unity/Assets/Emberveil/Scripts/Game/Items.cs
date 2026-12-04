// ITEMS: weapons with durability, shields, bows, materials, food, gathering, cooking, buffs,
// flurry rush and shield surfing. Port of src/48_items.js.
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace Emberveil
{
    public class ItemDef
    {
        public string id, cat, name, desc, model, buff; public float p, dur, def, heal, sell; public bool heavy, fast, xbow; public int tint;
    }
    public class Gear { public string id; public float dur; }
    public class Dish { public string name, desc, buff; public float heal, dur, sta, extra; public bool dubious; }
    public class Inventory
    {
        public List<Gear> weapons = new List<Gear>(), shields = new List<Gear>(), bows = new List<Gear>();
        public Dictionary<string, int> mats = new Dictionary<string, int>();
        public List<Dish> food = new List<Dish>();
        public Dictionary<string, int> eq = new Dictionary<string, int> { { "weapons", 0 }, { "shields", 0 }, { "bows", 0 } };
        public List<Gear> Cat(string c) => c == "weapons" ? weapons : c == "shields" ? shields : bows;
    }
    public class Buff { public string type; public float t; }

    public static class Items
    {
        public static readonly Dictionary<string, ItemDef> ITEMS = new Dictionary<string, ItemDef>();
        static void D(string id, string cat, string name, string desc, float p = 0, float dur = 0, string model = null, bool heavy = false, bool fast = false, float def = 0, bool xbow = false, int tint = 0, float heal = 0, string buff = null, float sell = 0)
            => ITEMS[id] = new ItemDef { id = id, cat = cat, name = name, desc = desc, p = p, dur = dur, model = model, heavy = heavy, fast = fast, def = def, xbow = xbow, tint = tint, heal = heal, buff = buff, sell = sell };
        static Items()
        {
            D("sword_traveler", "weapons", "Traveler's Sword", "A dependable one-handed sword. Nothing fancy, but it gets the job done.", 1, 24, "sword");
            D("dagger", "weapons", "Hunter's Knife", "Light and quick. Strikes faster than a sword but with less force.", .8f, 30, "dagger", fast: true);
            D("rusty_blade", "weapons", "Rusty Blade", "Pried from a skeleton. Pitted and chipped, it will not last long.", 1.2f, 14, "rusty");
            D("axe_wood", "weapons", "Woodcutter's Axe", "Meant for logs, but skeletons split just as well.", 1.6f, 22, "axe");
            D("bone_axe", "weapons", "Bone Axe", "A crude skeleton axe. Hits hard, breaks fast.", 1.8f, 16, "boneaxe");
            D("claymore", "weapons", "Knight's Claymore", "A two-handed blade. Slow, wide swings that knock foes back. You cannot use a shield with it.", 2.6f, 30, "claymore", heavy: true);
            D("axe_great", "weapons", "Barbarian's Axe", "A massive two-handed axe from the northern clans.", 3, 26, "greataxe", heavy: true);
            D("royal_blade", "weapons", "Ember Greatsword", "Forged in the old kingdom, its edge still holds a little of the Ember's heat.", 4, 45, "royal", heavy: true);
            D("shield_wood", "shields", "Wooden Shield", "Plain planks bound with iron. Better than nothing.", dur: 14, def: 1);
            D("shield_traveler", "shields", "Traveler's Shield", "A sturdy shield with a red-and-white crest.", dur: 20, def: 2);
            D("shield_bone", "shields", "Bone Buckler", "Lashed-together bones. It rattles when hit.", dur: 10, def: 1);
            D("shield_soldier", "shields", "Soldier's Shield", "Standard issue of the old Meadowrest guard.", dur: 30, def: 3);
            D("shield_spiked", "shields", "Spiked Shield", "Iron spikes on oak. A favourite of the old border guard.", dur: 24, def: 3);
            D("shield_barb", "shields", "Clan Shield", "Thick hide over oak. Very hard to break.", dur: 36, def: 4);
            D("shield_tower", "shields", "Bone Tower Shield", "Big enough to hide behind. Great for surfing down slopes.", dur: 26, def: 3);
            D("bow_hunting", "bows", "Hunting Bow", "A simple wooden bow.", 2, 30, tint: 0x8a5a35);
            D("bow_ranger", "bows", "Ranger's Bow", "A recurve bow favoured by the forest rangers. Draws faster.", 3, 40, tint: 0x3c5a3a);
            D("xbow_bone", "bows", "Bone Crossbow", "Taken from a skeleton archer. Slow to aim, strong bolts.", 2.5f, 18, xbow: true, tint: 0xe8dcc0);
            D("xbow_light", "bows", "Light Crossbow", "A finely made crossbow with a steel prod.", 3.5f, 32, xbow: true, tint: 0x9aa3ad);
            D("apple", "mats", "Apple", "A crisp red apple. Restores a little health. Better when cooked.", heal: 2);
            D("mushroom", "mats", "Hearty Mushroom", "A plump mushroom from deep forests. Cook it for extra hearts.", heal: 4, buff: "hearty");
            D("herb", "mats", "Swift Herb", "A fragrant meadow herb. Dishes made with it make you faster.", heal: 1, buff: "swift");
            D("pepper", "mats", "Ember Pepper", "Fiery red. Dishes made with it raise your attack.", heal: 1, buff: "mighty");
            D("ironcap", "mats", "Ironcap Mushroom", "Grows on cold rock. Dishes made with it raise your defense.", heal: 1, buff: "tough");
            D("vigor", "mats", "Vigor Root", "A knotted root from the hills. Restores stamina when cooked.", heal: 1, buff: "energy");
            D("jelly", "mats", "Blob Jelly", "Wobbly and faintly glowing. Traders pay well for it.", sell: 5);
            D("bone", "mats", "Bone Shard", "Left behind by a skeleton. Worth a few gems.", sell: 8);
            D("essence", "mats", "Wisp Essence", "Captured light from a night wisp. Rare and valuable.", sell: 20);
        }
        public static readonly Dictionary<string, int> MAX = new Dictionary<string, int> { { "weapons", 8 }, { "shields", 6 }, { "bows", 5 } };
        public static readonly Dictionary<string, (string name, int col)> BUFFS = new Dictionary<string, (string, int)> {
            { "hearty", ("Hearty", 0xffd23a) }, { "swift", ("Swift", 0x7fd4ff) }, { "mighty", ("Mighty", 0xff7a4a) }, { "tough", ("Tough", 0xb8c4d0) }, { "energy", ("Energizing", 0x9be36b) } };
        public static readonly string[] CATS = { "weapons", "shields", "bows" };

        public static Inventory NewInventory()
        {
            var I = new Inventory();
            I.weapons.Add(new Gear { id = "sword_traveler", dur = ITEMS["sword_traveler"].dur });
            I.shields.Add(new Gear { id = "shield_traveler", dur = ITEMS["shield_traveler"].dur });
            I.bows.Add(new Gear { id = "bow_hunting", dur = ITEMS["bow_hunting"].dur });
            I.mats["apple"] = 3; return I;
        }
        static Inventory INV => G.inv;
        public static Gear Equipped(string cat) { var I = INV; if (I == null) return null; int i = I.eq[cat]; var l = I.Cat(cat); return i >= 0 && i < l.Count ? l[i] : null; }
        public static ItemDef EqDef(string cat) { var e = Equipped(cat); return e != null ? ITEMS[e.id] : null; }
        public static float WeaponPower() { var d = EqDef("weapons"); return (d != null ? d.p : .5f) * (G.buff != null && G.buff.type == "mighty" ? 1.5f : 1); }
        public static bool HeavyWeapon() { var d = EqDef("weapons"); return d != null && d.heavy; }
        public static bool CanBlock() => Equipped("shields") != null && !HeavyWeapon();
        public static int Mat(string id) => INV.mats.TryGetValue(id, out var n) ? n : 0;

        public static bool AddItem(string id, int n = 1, bool quiet = false, float dur = -1)
        {
            var d = ITEMS[id]; var I = INV;
            if (d.cat == "weapons" || d.cat == "shields" || d.cat == "bows")
            {
                var l = I.Cat(d.cat);
                if (l.Count >= MAX[d.cat])
                {
                    int ei = I.eq[d.cat]; if (ei < 0 || quiet) { if (!quiet) Hud.Toast($"No room for the {d.name}"); return false; }
                    var old = l[ei]; l[ei] = new Gear { id = id, dur = dur >= 0 ? dur : d.dur };
                    DropItem(old.id, P.pos.x - Mathf.Sin(P.yaw) * 1.2f, P.pos.z - Mathf.Cos(P.yaw) * 1.2f, float.NaN, old.dur);
                    Hero.RefreshEquipVisuals(); Hud.Toast($"Swapped for {d.name}", id); return true;
                }
                l.Add(new Gear { id = id, dur = dur >= 0 ? dur : d.dur }); if (I.eq[d.cat] < 0) { I.eq[d.cat] = l.Count - 1; Hero.RefreshEquipVisuals(); }
            }
            else I.mats[id] = Mat(id) + n;
            if (!quiet) Hud.Toast(d.name + (n > 1 ? " x" + n : ""), id);
            return true;
        }
        public static void Take(string id, int n) { INV.mats[id] = Mat(id) - n; if (INV.mats[id] <= 0) INV.mats.Remove(id); }

        public static void Wear(string cat, float n = 1)
        {
            var I = INV; if (I == null) return; var it = Equipped(cat); if (it == null) return;
            it.dur -= n; var d = ITEMS[it.id];
            if (it.dur <= Mathf.Ceil(d.dur * .2f) && it.dur + n > Mathf.Ceil(d.dur * .2f)) Hud.Toast($"Your {d.name} is badly damaged");
            if (it.dur <= 0)
            {
                var l = I.Cat(cat); l.RemoveAt(I.eq[cat]); I.eq[cat] = -1;
                Sfx.Play("break"); float fx = P.pos.x + Mathf.Sin(P.yaw), fz = P.pos.z + Mathf.Cos(P.yaw);
                Fx.HitSpark(fx, P.pos.y + 1.2f, fz, 0xffffff, 2.2f); Fx.Burst(fx, P.pos.y + 1.2f, fz, 0xdfe6ee, 22, 7, .09f);
                Hud.Toast($"Your {d.name} broke!");
                int best = -1; float bp = -1;
                for (int i = 0; i < l.Count; i++) { var w = l[i]; float p = (ITEMS[w.id].p > 0 ? ITEMS[w.id].p : ITEMS[w.id].def) + w.dur / 1000; if (p > bp) { bp = p; best = i; } }
                I.eq[cat] = best; Hero.RefreshEquipVisuals();
                if (best >= 0) Game.After(.5f, () => Hud.Toast($"Equipped {ITEMS[l[best].id].name}"));
            }
        }

        // ---------- drops & gathering ----------
        public class Drop { public string id; public Transform g, mesh; public float x, z, y, t, dur; public Inter inter; public Material beam; }
        public static readonly List<Drop> DROPS = new List<Drop>();
        public static Drop DropItem(string id, float x, float z, float y = float.NaN, float dur = -1)
        {
            var d = ITEMS[id];
            var g = Rig.Group(WorldView.JSRoot, 0, 0, 0, "drop_" + id);
            Transform mesh = d.cat == "weapons" ? Props.Weapon(id) : d.cat == "shields" ? Props.Shield(id) : d.cat == "bows" ? Props.Bow(id) : GatherMesh(id);
            mesh.SetParent(g, false); Rig.Rot(mesh, Mathf.PI / 2, 0, EV.Rand(0, EV.TAU));
            float gy = (float.IsNaN(y) ? World.GroundH(x, z) : y) + .15f; g.localPosition = new Vector3(x, gy, z);
            var bm = Mats.Transparent(EV.Hex(d.cat == "weapons" ? 0xfff0c0 : 0xbfe8ff, .55f));
            Rig.Part(g, "dropbeam", () => MeshKit.Cyl(.04f, .04f, 1.4f, 6).Translated(0, .7f, 0), bm, 0, 0, 0, false);
            var D = new Drop { id = id, g = g, mesh = mesh, x = x, z = z, y = gy, dur = dur, beam = bm };
            D.inter = Game.AddInter(new Inter { x = x, z = z, y = gy + 1, r = 2, label = () => "Pick up " + d.name, act = () => { if (AddItem(id, 1, false, D.dur)) { RemoveDrop(D); Sfx.Gem(); } } });
            DROPS.Add(D); while (DROPS.Count > 30) RemoveDrop(DROPS[0]);
            return D;
        }
        public static void RemoveDrop(Drop D) { if (D.g) Object.Destroy(D.g.gameObject); DROPS.Remove(D); Game.INTER.Remove(D.inter); }

        public static Transform GatherMesh(string id)
        {
            var g = Rig.Group(WorldView.JSRoot, 0, 0, 0, id);
            if (id == "apple") { Rig.Part(g, Rig.Sph(.16f), Mats.Lit(0xd9413a, .35f), 0, .16f, 0); Rig.Part(g, Rig.Cyl(.012f, .012f, .08f, 4), Mats.Lit(0x5a3a22), 0, .34f, 0); }
            else if (id == "mushroom" || id == "ironcap")
            {
                Rig.Part(g, Rig.Cyl(.06f, .08f, .22f, 8), Mats.Lit(0xf2e6cc), 0, .11f, 0);
                var cap = Rig.Part(g, "mushcap", () => MeshKit.Sphere(.18f, 12, 8, 0, EV.TAU, 0, Mathf.PI / 2), Mats.Lit(id == "mushroom" ? 0xe8a63a : 0x7d8894), 0, .2f, 0); cap.localScale = new Vector3(1, .7f, 1);
            }
            else if (id == "herb" || id == "vigor")
                for (int i = 0; i < 5; i++) { var l = Rig.Part(g, Rig.Cone(.05f, .35f, 4), Mats.Lit(id == "herb" ? 0x7fc45a : 0xc9a24a), Mathf.Cos(i * 1.3f) * .06f, .17f, Mathf.Sin(i * 1.3f) * .06f); Rig.Rot(l, Mathf.Cos(i * 1.3f) * .5f, 0, Mathf.Sin(i * 1.3f) * .5f); }
            else if (id == "pepper") { var p = Rig.Part(g, Rig.Cone(.07f, .3f, 8), Mats.Lit(0xe0402a, .4f), 0, .15f, 0); Rig.Rot(p, 0, 0, Mathf.PI); }
            else if (id == "jelly") { var j = Rig.Part(g, Rig.Sph(.16f, 10, 8), Mats.LitTransparent(EV.Hex(0x6fd38e, .8f)), 0, .12f, 0); j.localScale = new Vector3(1, .7f, 1); }
            else if (id == "bone") { var b = Rig.Part(g, Rig.Cyl(.03f, .03f, .4f, 5), Mats.Lit(0xe8dcc0), 0, .05f, 0); Rig.Rot(b, 0, 0, Mathf.PI / 2); }
            else if (id == "essence") Rig.Part(g, Rig.Sph(.12f, 10, 8), Mats.Glow(0xd9b8ff), 0, .3f, 0, false);
            return g;
        }
        public class Gather { public string id; public float x, z, y, gone; public Transform g; public Inter inter; }
        public static readonly List<Gather> GATHER = new List<Gather>();
        static string GatherKind(float x, float z, int t, float h)
        {
            var r = World.RegionAt(x, z).id;
            if (t == 6) return EV.SRand() < .55f ? "mushroom" : "apple";
            if (h > 55) return "ironcap";
            if (r == "hills") return EV.SRand() < .5f ? "vigor" : "herb";
            if (r == "ruins" || r == "coast" || r == "lake") return EV.SRand() < .6f ? "pepper" : "herb";
            return EV.SRand() < .55f ? "herb" : "apple";
        }
        public static void SpawnGatherables()
        {
            EV.seedN = 5151;
            for (int i = 0, tries = 0; i < 260 && tries < 6000; tries++)
            {
                float a = EV.SR(0, EV.TAU), r = EV.SR(40, 560), x = Mathf.Cos(a) * r, z = Mathf.Sin(a) * r, h = World.GroundH(x, z); int t = World.TypeAt(x, z);
                if (h < 1.5f || t == 5 || t == 7 || t == 1 || t == 3) continue;
                if (EV.Hypot(x - World.VILLAGE.x, z - World.VILLAGE.y) < 50) continue;
                var id = GatherKind(x, z, t, h);
                var g = GatherMesh(id); g.localPosition = new Vector3(x, h, z); g.localRotation = EV.Yaw(EV.SR(0, EV.TAU));
                var G1 = new Gather { id = id, x = x, z = z, y = h, g = g };
                G1.inter = Game.AddInter(new Inter { x = x, z = z, y = h + 1, r = 1.8f, label = () => G1.gone > 0 ? null : "Pick " + ITEMS[id].name, act = () => { if (G1.gone > 0) return; AddItem(id); G1.gone = 400; g.gameObject.SetActive(false); Hero.OneShot("PickUp", .8f); Sfx.Gem(); Fx.Burst(x, h + .3f, z, 0xfff0c0, 8, 2, .06f, -1); } });
                GATHER.Add(G1); i++;
            }
        }
        public static void UpdateGather(float dt)
        {
            foreach (var g in GATHER) if (g.gone > 0) { g.gone -= dt; if (g.gone <= 0) g.g.gameObject.SetActive(true); }
            foreach (var D in DROPS) { D.t += dt; D.mesh.localRotation = D.mesh.localRotation * Quaternion.AngleAxis(dt * .5f * Mathf.Rad2Deg, Vector3.forward); Mats.SetColor(D.beam, new Color(D.beam.color.r, D.beam.color.g, D.beam.color.b, .35f + Mathf.Sin(D.t * 3) * .2f)); }
        }
        public static void OnEnemyKilled(Enemy e)
        {
            if (e.trial && e.type == "wisp") return;
            if (e.type == "blob" && EV.Rnd() < .6f) DropItem("jelly", e.x + EV.Rand(-.8f, .8f), e.z + EV.Rand(-.8f, .8f));
            if (e.type == "wisp" && EV.Rnd() < .7f) DropItem("essence", e.x, e.z);
            if (e.type == "grub" || e.type == "archer" || e.type == "brute")
            {
                if (EV.Rnd() < .55f) DropItem("bone", e.x + EV.Rand(-1, 1), e.z + EV.Rand(-1, 1));
                var reg = World.RegionAt(e.x, e.z).id;
                if (e.type == "grub" && EV.Rnd() < .6f) DropItem(reg == "thorn" || reg == "hills" ? "rusty_blade" : "bone_axe", e.x + .8f, e.z);
                if (e.type == "grub" && EV.Rnd() < .25f && reg != "thorn" && reg != "hills") DropItem("shield_bone", e.x - .8f, e.z);
                if (e.type == "archer" && EV.Rnd() < .5f) DropItem("xbow_bone", e.x + .8f, e.z);
                if (e.type == "brute") { DropItem(EV.Rnd() < .5f ? "axe_great" : "claymore", e.x + 1, e.z); DropItem("shield_tower", e.x - 1, e.z); }
            }
        }

        // ---------- eating, buffs ----------
        public static bool EatMat(string id)
        {
            var d = ITEMS[id]; if (d.heal <= 0) { Hud.Toast("You can't eat that"); return false; }
            Take(id, 1); return Eat(d.heal, null, 0, 0, 0);
        }
        public static bool EatDish(Dish f) { INV.food.Remove(f); return Eat(f.heal, f.buff, f.dur, f.sta, f.extra); }
        static bool Eat(float heal, string buff, float dur, float sta, float extra)
        {
            P.hp = Mathf.Min(P.maxHp + G.extraHp, P.hp + heal);
            if (extra > 0) { G.extraHp = Mathf.Max(G.extraHp, extra); P.hp = P.maxHp + G.extraHp; }
            if (sta > 0) { P.sta = Mathf.Min(P.maxSta, P.sta + sta); P.exhausted = false; }
            if (buff != null && dur > 0) { G.buff = new Buff { type = buff, t = dur }; Hud.Toast($"{BUFFS[buff].name} for {Mathf.RoundToInt(dur)}s"); }
            Sfx.Heart(); Fx.Burst(P.pos.x, P.pos.y + 1.2f, P.pos.z, 0xffc080, 12, 3, .07f, -2); Hero.OneShot("Eat", 1.4f);
            return true;
        }
        public static void UpdateBuffs(float dt)
        {
            if (G.buff != null) { G.buff.t -= dt; if (G.buff.t <= 0) { Hud.Toast($"{BUFFS[G.buff.type].name} wore off"); G.buff = null; } }
            if (G.extraHp > 0 && P.hp <= P.maxHp) G.extraHp = 0;
        }

        // ---------- cooking ----------
        public static Dish CookDish(List<string> ids)
        {
            if (ids.Count == 0) return null;
            float heal = 0; var buffs = new Dictionary<string, int>();
            foreach (var id in ids) { var d = ITEMS[id]; heal += d.heal * 2; if (d.buff != null) buffs[d.buff] = (buffs.TryGetValue(d.buff, out var c) ? c : 0) + 1; }
            bool allJunk = ids.All(id => ITEMS[id].heal <= 0);
            if (allJunk || buffs.Count > 1) return new Dish { name = "Dubious Food", heal = 4, dubious = true, desc = "It is... technically edible." };
            var main = new Dictionary<string, int>(); foreach (var id in ids) main[id] = (main.TryGetValue(id, out var c) ? c : 0) + 1;
            string top = main.OrderByDescending(kv => kv.Value).First().Key;
            string b = buffs.Count > 0 ? buffs.Keys.First() : null; int n = b != null ? buffs[b] : 0;
            var names = new Dictionary<string, string> { { "apple", "Baked Apples" }, { "mushroom", "Hearty Mushroom Skewer" }, { "herb", "Swift Herb Tea" }, { "pepper", "Ember Stir-fry" }, { "ironcap", "Ironcap Soup" }, { "vigor", "Vigor Stew" }, { "jelly", "Jelly Pudding" }, { "bone", "Bone Broth" } };
            var dish = new Dish { name = ids.Count > 2 && top == "apple" && b == null ? "Honeyed Apple Pie" : names.TryGetValue(top, out var nm) ? nm : "Simple Meal", heal = Mathf.Max(4, heal) };
            if (b == "hearty") { dish.heal = 999; dish.extra = 4 * n; dish.desc = $"Restores all hearts and adds {n} temporary heart{(n > 1 ? "s" : "")}."; }
            else if (b == "energy") { dish.sta = 50 * n; dish.desc = $"Restores {Mathf.RoundToInt(heal / 4)} heart(s) and a lot of stamina."; }
            else if (b != null) { dish.buff = b; dish.dur = 60 + 50 * n; dish.desc = $"Restores {Mathf.RoundToInt(heal / 4)} heart(s). {BUFFS[b].name} for {dish.dur}s."; }
            else dish.desc = $"Restores {Mathf.RoundToInt(dish.heal / 4)} heart(s).";
            return dish;
        }

        // ---------- flurry rush (perfect dodge) ----------
        public static void PerfectDodge(Enemy e)
        {
            if (G.flurry > 0 || P.dead) return;
            G.flurry = 1.6f; G.flurryTarget = e; Sfx.Parry(); Sfx.Play("flurry");
        }
        public static void DoFlurry()
        {
            var e = G.flurryTarget; G.flurry = 0;
            if (e == null || !e.alive) return;
            P.flurryHits = 6; P.flurryT = 0; P.flurryE = e; P.iframe = 1.2f;
        }
        public static void UpdateFlurry(float dt)
        {
            if (G.flurry > 0) G.flurry -= dt;
            if (P.flurryHits > 0)
            {
                P.flurryT -= dt; var e = P.flurryE;
                if (e == null || !e.alive) { P.flurryHits = 0; return; }
                P.pos.x = e.x + Mathf.Sin(P.yaw + Mathf.PI) * (e.r + 1.2f); P.pos.z = e.z + Mathf.Cos(P.yaw + Mathf.PI) * (e.r + 1.2f); P.yaw = Mathf.Atan2(e.x - P.pos.x, e.z - P.pos.z);
                if (P.flurryT <= 0)
                {
                    P.flurryT = .085f; P.flurryHits--; P.atkId++; P.atk = (P.flurryHits % 2) + 1; P.atkT = .1f;
                    Enemies.HitEnemy(e, WeaponPower() * .9f, Mathf.Sin(P.yaw), Mathf.Cos(P.yaw), "sword");
                    Fx.HitSpark(e.x + EV.Rand(-.5f, .5f), e.y + e.h * EV.Rand(.3f, .8f), e.z + EV.Rand(-.5f, .5f), 0x9fe8ff, 1.6f); Sfx.Swing(); Wear("weapons", 1);
                    if (P.flurryHits <= 0) P.atk = 0;
                }
            }
        }

        // ---------- shield surfing ----------
        public static bool StartSurf()
        {
            if (Equipped("shields") == null || P.swim || P.climb || !P.onGround) return false;
            P.surf = true; P.vel.y = 5.5f; P.onGround = false; P.surfT = 0; P.surfWear = 0; Sfx.Jump(); Hero.SurfVisual(true);
            return true;
        }
        public static void EndSurf() { P.surf = false; Hero.SurfVisual(false); }
        public static void UpdateSurf(float dt)
        {
            var mv = Hero.MoveInput(); var n = World.GroundN(P.pos.x, P.pos.z);
            P.vel.x += n.x * 26 * dt; P.vel.z += n.z * 26 * dt;
            if (mv.sqrMagnitude > .01f) { P.vel.x += mv.x * 7 * dt; P.vel.z += mv.z * 7 * dt; }
            float hs = EV.Hypot(P.vel.x, P.vel.z), fr = Mathf.Exp(-(.35f + (n.y > .97f ? .9f : 0)) * dt); P.vel.x *= fr; P.vel.z *= fr;
            if (hs > 22) { P.vel.x *= 22 / hs; P.vel.z *= 22 / hs; }
            P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt;
            P.vel.y -= Hero.GRAV * dt; P.pos.y += P.vel.y * dt;
            World.Collide(ref P.pos, .45f, P.pos.y);
            float fl = World.GetFloor(P.pos.x, P.pos.z, P.pos.y);
            if (P.pos.y <= fl) { P.pos.y = fl; P.vel.y = 0; P.onGround = true; } else P.onGround = false;
            if (hs > .5f) P.yaw += EV.AngDiff(P.yaw, Mathf.Atan2(P.vel.x, P.vel.z)) * EV.Damp(6, dt);
            P.surfT += dt; P.surfWear += dt * (hs / 10);
            if (P.surfWear > 2.5f) { P.surfWear = 0; Wear("shields", 1); if (Equipped("shields") == null) { EndSurf(); return; } }
            if (P.onGround && hs > 3 && EV.Rnd() < .6f) Fx.Burst(P.pos.x, P.pos.y + .1f, P.pos.z, 0xd8c8a8, 1, 2, .12f, -.5f);
            if (World.SEA - fl > 1) EndSurf();
            if ((P.surfT > .6f && hs < .8f && P.onGround) || P.dead) EndSurf();
        }

        // ---------- quick switching (Z weapon, X shield, C bow) ----------
        public static void CycleGear(string cat)
        {
            var I = INV; if (I == null || I.Cat(cat).Count == 0 || !Hero.CanAct()) return;
            if (cat == "shields" && HeavyWeapon()) { Hud.Toast("Two-handed weapons need both hands"); return; }
            if (P.atk > 0) return;
            var l = I.Cat(cat);
            if (l.Count == 1 && I.eq[cat] == 0) { Hud.Toast($"Only one {(cat == "weapons" ? "weapon" : cat == "shields" ? "shield" : "bow")}"); return; }
            I.eq[cat] = (I.eq[cat] + 1) % l.Count; Hero.RefreshEquipVisuals(); Sfx.Block();
            Hud.Toast(EqDef(cat).name, l[I.eq[cat]].id);
        }
    }
}
