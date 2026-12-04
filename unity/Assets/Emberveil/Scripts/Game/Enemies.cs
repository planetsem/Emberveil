// ENEMIES, PROJECTILES, PICKUPS, CRATES, BOSS. Port of src/40_enemies.js with the procedural models.
using System.Collections.Generic;
using UnityEngine;

namespace Emberveil
{
    public class EType { public float hp, speed, sight, atkR, dmg, tw; public int g0, g1; public bool ranged, fly; }
    public class Enemy
    {
        public string type, state = "idle"; public EType T; public float x, z, y, yaw, hp, maxHp, st, vx, vz, flash, stun, phase, respawnT, dieT, spawnT, h = 1.1f, r = .7f, alertBoost = 1;
        public Vector3 pos; public Vector2 home; public bool alive = true, trial, boss, didHit, slam, alertOn, visible = true; public int hitBy = -1;
        public Camp camp; public Vector3? wander; public float wanderT;
        public Transform g, body, head, sword, core; public Transform[] arms, legs; public List<Material> mats = new List<Material>(); public Material shell, coreMat;
        public float baseScale = 1;
        // boss
        public float poise; public bool summoned; public Vector4? wave; public bool waveHit;
    }
    public class Hittable { public float x, y, z, r; public bool dead; public int hitBy = -1; public System.Action<float, string> onHit; public Transform g; }
    public class Proj { public Transform mesh; public Vector3 pos, vel, prev; public string owner, kind; public float dmg, life, grav, home; public Enemy src; public bool reflectable, reflected, stuck; }
    public class Pick { public string kind; public int val; public Transform mesh; public Vector3 pos, vel; public float t; }

    public static class Enemies
    {
        public static readonly List<Enemy> ENEMIES = new List<Enemy>();
        public static readonly List<Proj> PROJ = new List<Proj>();
        public static readonly List<Pick> PICKS = new List<Pick>();
        public static readonly List<Hittable> HITTABLES = new List<Hittable>();
        public static Enemy BOSS;

        public static readonly Dictionary<string, EType> ETYPE = new Dictionary<string, EType> {
            { "blob", new EType{ hp=2, speed=3.4f, sight=13, atkR=1.7f, dmg=2, g0=1, g1=3, tw=.5f } },
            { "grub", new EType{ hp=5, speed=4.5f, sight=18, atkR=2.3f, dmg=4, g0=3, g1=7, tw=.55f } },
            { "archer", new EType{ hp=3, speed=3.8f, sight=26, atkR=22, dmg=3, g0=3, g1=7, tw=1.0f, ranged=true } },
            { "brute", new EType{ hp=16, speed=3.5f, sight=18, atkR=3.6f, dmg=8, g0=15, g1=30, tw=.85f } },
            { "wisp", new EType{ hp=2, speed=5, sight=24, atkR=1.8f, dmg=3, g0=2, g1=4, tw=.45f, fly=true } },
        };
        static Material EMat(Enemy e, Color c) { var m = Mats.LitEmissive(c, Color.white, 0); e.mats.Add(m); return m; }
        static Transform M(Mesh m, Material mat, float x, float y, float z, Transform p) => Rig.Part(p, m, mat, x, y, z);

        // ---------- models ----------
        static void MakeBlob(Enemy e, Color col)
        {
            e.body = Rig.Group(e.g, 0, 0, 0, "body");
            var mat = Mats.LitTransparent(new Color(col.r, col.g, col.b, .9f), .5f); mat.EnableKeyword("_EMISSION"); e.mats.Add(mat);
            var b = M(Rig.Sph(.7f, 16, 12), mat, 0, .55f, 0, e.body); b.localScale = new Vector3(1, .82f, 1);
            M(Rig.Sph(.3f, 10, 8), EMat(e, col * .6f), 0, .45f, -.05f, e.body);
            foreach (int s in new[] { -1, 1 }) { M(Rig.Sph(.13f, 10, 8), Mats.Glow(0xffffff), s * .22f, .72f, .52f, e.body); M(Rig.Sph(.065f, 8, 6), Mats.Glow(0x111111), s * .22f, .72f, .63f, e.body); }
            e.h = 1.1f; e.r = .7f;
        }
        static void MakeGrub(Enemy e, int skinHex, string kind)
        {
            e.body = Rig.Group(e.g, 0, 0, 0, "body"); var skin = EV.Hex(skinHex);
            var sk = EMat(e, skin); var dark = EMat(e, skin * .6f); var belly = EMat(e, Color.Lerp(skin, EV.Hex(0xf0d0a0), .45f)); var cloth = EMat(e, EV.Hex(kind == "brute" ? 0x3d3a36 : 0x6b4a2c)); var bone = EMat(e, EV.Hex(0xeee2c4)); var eye = Mats.Glow(0xffd23a);
            M(Rig.Sph(.6f, 14, 10), sk, 0, .98f, 0, e.body).localScale = new Vector3(1.05f, 1.1f, .9f);
            M(Rig.Sph(.42f, 12, 8), belly, 0, .9f, .2f, e.body).localScale = new Vector3(1, 1.1f, .7f);
            M(Rig.Cyl(.62f, .7f, .32f, 12), cloth, 0, .48f, 0, e.body);
            e.head = Rig.Group(e.body, 0, 1.78f, .05f, "head");
            M(Rig.Sph(.44f, 14, 10), sk, 0, 0, 0, e.head);
            M(Rig.Sph(.22f, 10, 8), dark, 0, -.1f, .38f, e.head).localScale = new Vector3(1.2f, .8f, 1);
            foreach (int s in new[] { -1, 1 })
            {
                M(Rig.Sph(.075f, 8, 6), eye, s * .17f, .08f, .37f, e.head);
                Rig.Rot(M(Rig.Cone(.1f, .42f, 7), bone, s * .24f, .38f, -.02f, e.head), 0, 0, -s * .45f);
                Rig.Rot(M(Rig.Cone(.12f, .4f, 6), sk, s * .44f, .05f, -.02f, e.head), 0, 0, -s * 1.75f);
                M(Rig.Cone(.045f, .14f, 5), bone, s * .1f, -.22f, .5f, e.head);
            }
            e.arms = new Transform[2];
            for (int i = 0; i < 2; i++) { int s = i == 0 ? -1 : 1; var a = Rig.Group(e.body, s * .66f, 1.3f, 0, "arm"); M(Rig.Cyl(.15f, .12f, .75f, 9), sk, 0, -.36f, 0, a); M(Rig.Sph(.15f, 9, 7), sk, 0, -.76f, 0, a); e.arms[i] = a; }
            e.legs = new Transform[2];
            for (int i = 0; i < 2; i++) { int s = i == 0 ? -1 : 1; var l = Rig.Group(e.body, s * .3f, .45f, 0, "leg"); M(Rig.Cyl(.16f, .13f, .46f, 9), dark, 0, -.22f, 0, l); M(Rig.Box(.28f, .12f, .38f), dark, 0, -.44f, .07f, l); e.legs[i] = l; }
            var w = Rig.Group(e.arms[0], 0, -.78f, 0, "weapon");
            if (kind == "archer") M(MeshKit.Cached("ebow", () => MeshKit.TubeBezier(new Vector3(0, -.7f, 0), new Vector3(0, 0, .35f), new Vector3(0, .7f, 0), 10, .04f, 5)), EMat(e, EV.Hex(0x6a4426)), 0, 0, 0, w);
            else if (kind == "brute") { M(Rig.Cyl(.1f, .1f, 1.1f, 7), EMat(e, EV.Hex(0x5a3a22)), 0, .2f, 0, w); M(MeshKit.Cached("dod.5", () => MeshKit.Dodecahedron(.5f)), EMat(e, EV.Hex(0x777068)), 0, .9f, 0, w); }
            else { M(Rig.Cyl(.07f, .17f, 1.2f, 8), EMat(e, EV.Hex(0x7a5232)), 0, .5f, 0, w); for (int i = 0; i < 3; i++) Rig.Rot(M(Rig.Cone(.05f, .16f, 4), bone, Mathf.Cos(i * 2.1f) * .15f, .8f + i * .1f, Mathf.Sin(i * 2.1f) * .15f, w), 0, 0, Mathf.Cos(i * 2.1f) * -1.4f); }
            Rig.Rot(w, Mathf.PI / 2, 0, 0);
            e.h = 2.2f; e.r = .8f;
        }
        static void MakeWisp(Enemy e)
        {
            e.body = Rig.Group(e.g, 0, 0, 0, "body");
            e.coreMat = Mats.Glow(EV.Hex(0xd9a8ff), true); e.shell = Mats.Transparent(EV.Hex(0x8a4dff, .35f));
            M(Rig.Sph(.28f, 12, 10), e.coreMat, 0, 0, 0, e.body).GetComponent<Renderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            M(Rig.Sph(.6f, 14, 10), e.shell, 0, 0, 0, e.body).GetComponent<Renderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            var tail = M(Rig.Cone(.4f, 1.1f, 10), e.shell, 0, -.6f, 0, e.body); Rig.Rot(tail, Mathf.PI, 0, 0); tail.GetComponent<Renderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            foreach (int s in new[] { -1, 1 }) M(Rig.Sph(.06f, 6, 5), Mats.Glow(0x1a0830), s * .1f, .05f, .26f, e.body);
            e.h = 1.2f; e.r = .6f;
        }

        public static Enemy SpawnEnemy(string type, float x, float z, bool trial = false, Camp camp = null)
        {
            var reg = World.RegionAt(x, z).id;
            var e = new Enemy { type = type, T = ETYPE[type], x = x, z = z, y = World.GroundH(x, z), yaw = EV.Rand(0, EV.TAU), st = EV.Rand(0, 3), home = new Vector2(x, z), phase = EV.Rand(0, 9), trial = trial, camp = camp };
            e.hp = e.maxHp = e.T.hp;
            e.g = Rig.Group(WorldView.JSRoot, x, e.y, z, "enemy_" + type);
            if (type == "blob") MakeBlob(e, EV.Hex(reg == "lake" || reg == "coast" ? 0x4fb3e8 : reg == "peaks" ? 0xe8eef2 : reg == "hills" ? 0xf0a64a : reg == "thorn" ? 0x9b6ad8 : 0x6fd38e));
            else if (type == "wisp") MakeWisp(e);
            else if (type == "brute") { MakeGrub(e, 0x8e8c86, "brute"); e.baseScale = 1.6f; e.g.localScale = Vector3.one * 1.6f; e.h = 3.5f; e.r = 1.3f; }
            else MakeGrub(e, reg == "thorn" ? 0x7a56a0 : reg == "peaks" ? 0x5c7fa8 : 0xb4533c, type == "archer" ? "archer" : "grub");
            if (trial) { e.spawnT = .6f; Fx.Burst(x, e.y + .2f, z, 0x6a5a4a, 16, 4, .16f); }
            ENEMIES.Add(e);
            return e;
        }

        // ---------- logic ----------
        static bool CanSee(Enemy e, float d)
        {
            if (P.dead || G.cine || P.state == "ladder") return false;
            if (EV.Hypot(P.pos.x - World.VILLAGE.x, P.pos.z - World.VILLAGE.y) < 75 && !e.trial) return false;
            return d < e.T.sight * (G.IsNight ? .8f : 1) * e.alertBoost;
        }
        public static bool MoveE(Enemy e, float dx, float dz, float sp, float dt)
        {
            float l = EV.Hypot(dx, dz); if (l < 1e-6f) l = 1; float nx = e.x + dx / l * sp * dt, nz = e.z + dz / l * sp * dt;
            if (!e.T.fly && World.GroundH(nx, nz) < .3f) return false;
            World.Collide(ref nx, ref nz, e.r * .7f, e.y);
            e.x = nx; e.z = nz; return true;
        }
        public static void HitEnemy(Enemy e, float dmg, float nx, float nz, string kind)
        {
            if (!e.alive) return;
            if (e.boss) { HitBoss(e, dmg, nx, nz, kind); return; }
            float kb = (kind == "arrow" ? 4 : 9) / (e.type == "brute" ? 3f : 1f);
            e.hp -= dmg; e.flash = .18f; e.vx = nx * kb; e.vz = nz * kb;
            if (e.type != "brute" || e.state != "attack") { e.stun = e.type == "brute" ? .2f : .38f; if (e.state == "windup" || e.state == "attack") { e.state = "recover"; e.st = 0; } }
            if (e.state == "idle" || e.state == "return") { e.state = "chase"; e.st = 0; }
            Sfx.Hit(); G.hitstop = Mathf.Max(G.hitstop, kind == "sword" ? .055f : .02f); CAM.shake = Mathf.Max(CAM.shake, .18f);
            Fx.HitSpark(e.x - nx * e.r * .5f, e.y + e.h * .55f, e.z - nz * e.r * .5f, kind == "sword" ? 0xffffff : 0xffe0a0, 1.8f);
            Fx.Burst(e.x, e.y + e.h * .55f, e.z, 0xffffff, 6, 6, .07f); Fx.Burst(e.x, e.y + e.h * .55f, e.z, e.type == "blob" ? 0x8ff0b0 : 0xffb070, 5, 4, .1f);
            if (G.challenge != null && G.challenge.kind == "dummy") { }
            if (e.hp <= 0) KillEnemy(e);
        }
        public static void KillEnemy(Enemy e, bool silent = false)
        {
            e.alive = false; e.dieT = .45f; e.state = "dead"; e.alertOn = false;
            if (P.lockE == e) Hero.SetLock(null);
            if (silent) { e.g.gameObject.SetActive(false); e.dieT = 0; return; }
            Sfx.Die(); G.stats["kills"]++;
            Fx.Burst(e.x, e.y + e.h * .5f, e.z, 0x2a1f30, 18, 4, .28f, -1.5f, 1.6f); Fx.Burst(e.x, e.y + e.h * .5f, e.z, 0xb07cff, 10, 5, .1f);
            int n = EV.RandI(e.T.g0, e.T.g1);
            while (n > 0) { int v = n >= 20 && EV.Rnd() < .5f ? 20 : n >= 5 && EV.Rnd() < .5f ? 5 : 1; n -= v; DropPickup(e.x, e.y + 1, e.z, "gem", v); }
            if (P.hp < P.maxHp && EV.Rnd() < .3f) DropPickup(e.x, e.y + 1, e.z, "heart", 4);
            if (e.type == "archer" || EV.Rnd() < .15f) DropPickup(e.x, e.y + 1, e.z, "arrow", EV.RandI(3, 6));
            e.respawnT = e.trial || e.boss || e.type == "wisp" ? -1 : 300;
            if (e.camp != null) CheckCamp(e.camp);
            Items.OnEnemyKilled(e);
            Game.OnEnemyKilled(e);
        }
        static void ReviveEnemy(Enemy e) { e.alive = true; e.hp = e.maxHp; e.state = "idle"; e.x = e.home.x; e.z = e.home.y; e.g.gameObject.SetActive(true); e.g.localScale = Vector3.one * e.baseScale; e.body.localRotation = Quaternion.identity; }
        public static float viewNear = 100;
        public static void Update(float dt)
        {
            for (int i = ENEMIES.Count - 1; i >= 0; i--)
            {
                var e = ENEMIES[i];
                if (e.boss) { UpdateBoss(e, dt); continue; }
                if (!e.alive)
                {
                    if (e.dieT > 0) { e.dieT -= dt; float k = Mathf.Max(0, e.dieT / .45f); e.g.localScale = Vector3.one * e.baseScale * (k * .7f + .3f); Rig.Rot(e.body, (1 - k) * -1.2f, 0, 0); if (e.dieT <= 0) e.g.gameObject.SetActive(false); }
                    else if (e.respawnT > 0) { e.respawnT -= dt; if (e.respawnT <= 0) { if (EV.Hypot(P.pos.x - e.home.x, P.pos.z - e.home.y) > 70) ReviveEnemy(e); else e.respawnT = 20; } }
                    else if (e.respawnT < 0 && e.dieT <= 0) { Object.Destroy(e.g.gameObject); ENEMIES.RemoveAt(i); }
                    continue;
                }
                float dx = P.pos.x - e.x, dz = P.pos.z - e.z, d = EV.Hypot(dx, dz);
                bool near = d < viewNear; e.visible = near; e.g.gameObject.SetActive(near);
                if (!near && !e.trial) { e.alertOn = false; continue; }
                UpdEnemy(e, dt, dx, dz, d);
                e.y = e.T.fly ? EV.Lerp(e.y, World.GetFloor(e.x, e.z) + 1.5f + Mathf.Sin(G.time0 * 2 + e.phase) * .35f, EV.Damp(4, dt)) : World.GroundH(e.x, e.z);
                e.pos = new Vector3(e.x, e.y + e.h * .5f, e.z);
                e.g.localPosition = new Vector3(e.x, e.y, e.z); e.g.localRotation = EV.Yaw(e.yaw);
                if (e.flash > 0) e.flash -= dt;
                float fi = e.flash > 0 ? .9f : (e.state == "windup" ? (Mathf.Sin(G.time0 * 30) > 0 ? .45f : .1f) : 0);
                var ec = e.state == "windup" && e.flash <= 0 ? EV.Hex(0xff5a2a) : Color.white;
                foreach (var m in e.mats) Mats.SetEmission(m, ec, fi);
                if (e.coreMat != null) Mats.SetColor(e.coreMat, EV.Hex(e.flash > 0 ? 0xffffff : e.state == "windup" ? 0xff8ad8 : 0xd9a8ff));
            }
            // separation
            for (int i = 0; i < ENEMIES.Count; i++)
            {
                var a = ENEMIES[i]; if (!a.alive || !a.visible) continue;
                for (int j = i + 1; j < ENEMIES.Count; j++)
                {
                    var b = ENEMIES[j]; if (!b.alive || !b.visible) continue;
                    float dx = b.x - a.x, dz = b.z - a.z, d = EV.Hypot(dx, dz), m = (a.r + b.r) * .8f;
                    if (d < m && d > .01f) { float k = (m - d) / d * .5f; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
                }
            }
        }
        static void UpdEnemy(Enemy e, float dt, float dx, float dz, float d)
        {
            var T = e.T; e.st += dt; e.phase += dt;
            if (e.spawnT > 0) { e.spawnT -= dt; e.yaw += EV.AngDiff(e.yaw, Mathf.Atan2(dx, dz)) * .1f; e.g.localScale = Vector3.one * e.baseScale * (1 - Mathf.Clamp01(e.spawnT / .6f) * .8f); return; }
            if (e.stun > 0) { e.stun -= dt; MoveE(e, e.vx, e.vz, EV.Hypot(e.vx, e.vz), dt); e.vx *= .88f; e.vz *= .88f; AnimEnemy(e, dt, "stun", 0); return; }
            if (Mathf.Abs(e.vx) + Mathf.Abs(e.vz) > .1f) { MoveE(e, e.vx, e.vz, EV.Hypot(e.vx, e.vz), dt); e.vx *= .85f; e.vz *= .85f; }
            void Face(float spd) { e.yaw += EV.AngDiff(e.yaw, Mathf.Atan2(dx, dz)) * EV.Damp(spd, dt); }
            float leash = EV.Hypot(e.x - e.home.x, e.z - e.home.y);
            float moving = 0;
            switch (e.state)
            {
                case "idle":
                    {
                        if (e.wander == null || e.st > e.wanderT) { e.st = 0; float a = EV.Rand(0, EV.TAU), r = EV.Rand(0, e.camp != null ? 7 : 10); e.wander = new Vector3(e.home.x + Mathf.Cos(a) * r, 0, e.home.y + Mathf.Sin(a) * r); e.wanderT = EV.Rand(2, 5); }
                        float wx = e.wander.Value.x - e.x, wz = e.wander.Value.z - e.z;
                        if (EV.Hypot(wx, wz) > 1 && e.st < e.wanderT * .6f) { MoveE(e, wx, wz, T.speed * .35f, dt); e.yaw += EV.AngDiff(e.yaw, Mathf.Atan2(wx, wz)) * .1f; moving = .35f; }
                        if (CanSee(e, d)) { e.state = "alert"; e.st = 0; e.alertOn = true; if (d < 40) Sfx.Alert(); }
                        break;
                    }
                case "alert": Face(10); if (e.st > .55f) { e.state = "chase"; e.st = 0; e.alertOn = false; } break;
                case "chase":
                    {
                        if ((leash > 45 && d > 10 && !e.trial) || P.dead || (!CanSee(e, d * .6f) && d > T.sight * 1.6f)) { e.state = "return"; e.st = 0; break; }
                        Face(8);
                        if (T.ranged)
                        {
                            if (d < 7) { MoveE(e, -dx, -dz, T.speed * .8f, dt); moving = .8f; }
                            else if (d > 20) { MoveE(e, dx, dz, T.speed, dt); moving = 1; }
                            if (d < T.atkR && e.st > 1.2f) { e.state = "windup"; e.st = 0; }
                        }
                        else
                        {
                            if (d > T.atkR * .85f) { MoveE(e, dx, dz, T.speed * (T.fly ? 1 : (d > 8 ? 1 : .8f)), dt); moving = 1; }
                            if (d < T.atkR && e.st > .25f) { e.state = "windup"; e.st = 0; }
                        }
                        break;
                    }
                case "windup":
                    Face(T.ranged ? 10 : 5);
                    if (e.st > T.tw)
                    {
                        e.state = "attack"; e.st = 0; e.didHit = false;
                        if (T.ranged)
                        {
                            var from = new Vector3(e.x, e.y + 1.7f, e.z); var tgt = new Vector3(P.pos.x + P.vel.x * .35f, P.pos.y + 1.1f, P.pos.z + P.vel.z * .35f);
                            var v = tgt - from; float dist = v.magnitude; v = v.normalized * 34; v.y += dist * .14f; FireArrow(from, v, "enemy", T.dmg, e); Sfx.Bow();
                        }
                        else { float l = d > 0 ? d : 1; e.vx = dx / l * (e.type == "blob" ? 8 : 6); e.vz = dz / l * (e.type == "blob" ? 8 : 6); if (e.type == "brute") { e.vx *= .4f; e.vz *= .4f; } }
                    }
                    break;
                case "attack":
                    {
                        if (!T.ranged && !e.didHit && e.st > .05f && e.st < .25f)
                        {
                            float reach = T.atkR + .5f;
                            if (P.roll > 0 && G.time0 - P.rollT0 < .32f && d < reach + 1.2f) { e.didHit = true; Items.PerfectDodge(e); }
                            else if (d < reach && Mathf.Abs(EV.AngDiff(e.yaw, Mathf.Atan2(dx, dz))) < 1.2f && Mathf.Abs(P.pos.y - e.y) < 2.5f)
                            {
                                e.didHit = true; var r = Hero.HurtHero(T.dmg, e.x, e.z);
                                if (r == "parry") { e.stun = 1.4f; e.state = "recover"; e.st = 0; e.flash = .2f; e.vx = -dx / d * 7; e.vz = -dz / d * 7; }
                            }
                            if (e.type == "brute" && e.st > .12f && !e.slam) { e.slam = true; CAM.shake = Mathf.Max(CAM.shake, .35f); Sfx.Boom(); Fx.Burst(e.x + Mathf.Sin(e.yaw) * 2.5f, e.y + .2f, e.z + Mathf.Cos(e.yaw) * 2.5f, 0xc8b89a, 14, 5, .18f); }
                        }
                        if (e.st > .35f) { e.state = "recover"; e.st = 0; e.slam = false; }
                        break;
                    }
                case "recover": if (e.st > (T.ranged ? 1.2f : e.type == "brute" ? 1.1f : .7f)) { e.state = "chase"; e.st = 0; } break;
                case "return":
                    {
                        float hx = e.home.x - e.x, hz = e.home.y - e.z; if (EV.Hypot(hx, hz) < 2) { e.state = "idle"; e.st = 0; e.hp = e.maxHp; break; }
                        MoveE(e, hx, hz, T.speed * .8f, dt); e.yaw += EV.AngDiff(e.yaw, Mathf.Atan2(hx, hz)) * .15f; moving = .8f;
                        if (CanSee(e, d) && e.st > 2) { e.state = "chase"; e.st = 0; }
                        break;
                    }
            }
            AnimEnemy(e, dt, e.state, moving);
        }
        static void AnimEnemy(Enemy e, float dt, string st, float moving)
        {
            float t = e.phase;
            if (e.type == "blob")
            {
                float hop = moving > 0 ? Mathf.Abs(Mathf.Sin(t * 7)) : Mathf.Abs(Mathf.Sin(t * 2)) * .15f;
                e.body.localPosition = new Vector3(0, hop * .6f, 0); e.body.localScale = new Vector3(1 + (1 - hop) * .12f, 1 - (1 - hop) * .12f + (st == "windup" ? -.2f : 0), 1 + (1 - hop) * .12f);
                if (st == "attack") { e.body.localPosition = new Vector3(0, .5f, 0); e.body.localScale = new Vector3(.9f, 1.2f, .9f); }
                return;
            }
            if (e.type == "wisp") { Rig.Rot(e.body, 0, 0, Mathf.Sin(t * 3) * .2f); Rig.Scale(e.body, st == "windup" ? 1.25f : 1 + Mathf.Sin(t * 6) * .05f); Mats.SetColor(e.shell, EV.Hex(0x8a4dff, .3f + Mathf.Sin(t * 5) * .08f)); return; }
            var aR = e.arms[0]; var aL = e.arms[1]; float s = Mathf.Sin(t * 9 * Mathf.Max(.4f, moving));
            Rig.Rot(e.legs[0], s * .7f * moving, 0, 0); Rig.Rot(e.legs[1], -s * .7f * moving, 0, 0); e.body.localPosition = new Vector3(0, Mathf.Abs(s) * .08f * moving, 0);
            Rig.RotYXZ(aL, -s * .5f * moving, 0, .2f);
            Rig.Rot(e.body, 0, 0, 0); Rig.Rot(e.head, 0, 0, 0);
            if (e.type == "archer")
            {
                if (st == "windup") { Rig.RotYXZ(aR, -1.5f, .2f, 0); Rig.RotYXZ(aL, -1.5f, -.3f, 0); }
                else Rig.RotYXZ(aR, -.3f + s * .3f * moving, 0, -.2f);
            }
            else if (st == "windup") { Rig.RotYXZ(aR, -2.7f, -.3f, 0); Rig.Rot(e.body, -.15f, 0, 0); }
            else if (st == "attack") { Rig.RotYXZ(aR, -.4f, 0, 0); Rig.Rot(e.body, .3f, 0, 0); }
            else if (st == "stun") { Rig.RotYXZ(aR, .3f, 0, -.6f); Rig.RotYXZ(aL, .3f, 0, .6f); Rig.Rot(e.body, -.25f, 0, 0); Rig.Rot(e.head, -.3f, 0, 0); }
            else if (st == "alert") { Rig.RotYXZ(aR, -1.2f, 0, -.4f); Rig.Rot(e.head, -.15f, 0, 0); }
            else Rig.RotYXZ(aR, -.6f + s * .4f * moving, 0, -.2f);
        }
        static void CheckCamp(Camp c)
        {
            if (c.cleared) return;
            if (c.enemies.TrueForAll(e => !e.alive)) { c.cleared = true; Hud.Toast("Camp cleared"); Sfx.Chest(); if (c.chest != null && !c.chest.opened) c.chest.locked = false; }
        }

        // ---------- projectiles ----------
        static Mesh arrowMesh; static Material arrowMat, boltMat;
        static Mesh ArrowMesh() => arrowMesh != null ? arrowMesh : arrowMesh = Geo.Merge(
            MeshKit.Cyl(.025f, .025f, .9f, 5).Transformed(MeshKit.TRS(0, 0, 0, Mathf.PI / 2)),
            MeshKit.Cone(.06f, .16f, 5).Transformed(MeshKit.TRS(0, 0, .5f, Mathf.PI / 2)),
            MeshKit.Box(.14f, .01f, .16f).Translated(0, 0, -.4f)).ToMesh("arrow");
        public static void FireArrow(Vector3 from, Vector3 vel, string owner, float dmg, Enemy src = null)
        {
            if (arrowMat == null) arrowMat = Mats.Lit(0xd8c49a);
            var mesh = Rig.Part(WorldView.JSRoot, ArrowMesh(), arrowMat, from.x, from.y, from.z);
            PROJ.Add(new Proj { mesh = mesh, pos = from, prev = from, vel = vel, owner = owner, dmg = dmg, kind = "arrow", life = 5, grav = owner == "hero" ? 6 : 12, src = src });
        }
        public static void FireBolt(Vector3 from, Vector3 vel, float dmg, Enemy src)
        {
            if (boltMat == null) boltMat = Mats.Glow(0xffa040);
            var mesh = Rig.Part(WorldView.JSRoot, Rig.Sph(.38f, 10, 8), boltMat, from.x, from.y, from.z, false);
            PROJ.Add(new Proj { mesh = mesh, pos = from, prev = from, vel = vel, owner = "enemy", dmg = dmg, kind = "bolt", life = 6, grav = 0, src = src, reflectable = true, home = 1.2f });
        }
        public static void ReflectProj(Proj pr)
        {
            pr.owner = "hero"; Sfx.Parry(); G.hitstop = .08f; var s = pr.src;
            var tgt = s != null ? new Vector3(s.x, s.y + s.h * .6f, s.z) : pr.pos - pr.vel;
            pr.vel = (tgt - pr.pos).normalized * 26; pr.dmg = 6; pr.reflected = true; Fx.Burst(pr.pos.x, pr.pos.y, pr.pos.z, 0xfff2b0, 14, 6, .1f);
        }
        static float SegDist3(Vector3 a, Vector3 b, Vector3 c)
        {
            var ab = b - a; float L = ab.sqrMagnitude; float t = L > 0 ? Vector3.Dot(c - a, ab) / L : 0; t = Mathf.Clamp01(t);
            return Vector3.Distance(a + ab * t, c);
        }
        public static void UpdateProjectiles(float dt)
        {
            for (int i = PROJ.Count - 1; i >= 0; i--)
            {
                var p = PROJ[i]; p.life -= dt;
                if (p.stuck) { if (p.life < 0) { Object.Destroy(p.mesh.gameObject); PROJ.RemoveAt(i); } continue; }
                if (p.home > 0 && p.owner == "enemy") { var t = (new Vector3(P.pos.x, P.pos.y + 1.1f, P.pos.z) - p.pos).normalized * p.vel.magnitude; p.vel = Vector3.Lerp(p.vel, t, EV.Damp(p.home, dt)); }
                p.prev = p.pos; p.vel.y -= p.grav * dt; p.pos += p.vel * dt; p.mesh.localPosition = p.pos;
                if (p.kind == "arrow") { if (p.vel.sqrMagnitude > 1e-4f) p.mesh.localRotation = Quaternion.LookRotation(p.vel, Vector3.up); }
                else { Rig.Scale(p.mesh, 1 + Mathf.Sin(G.time0 * 20) * .15f); if (EV.Rnd() < .5f) Fx.Spawn(p.pos.x, p.pos.y, p.pos.z, EV.Rand(-1, 1), EV.Rand(-1, 1), EV.Rand(-1, 1), .4f, .14f, EV.Hex(0xff8a30), 0); }
                bool dead = p.life < 0;
                if (p.owner == "hero")
                {
                    foreach (var e in ENEMIES.ToArray())
                    {
                        if (!e.alive) continue; float dy = p.pos.y - (e.y + e.h * .5f);
                        if (SegDist3(new Vector3(p.prev.x, e.y + e.h * .5f, p.prev.z), new Vector3(p.pos.x, e.y + e.h * .5f, p.pos.z), new Vector3(e.x, e.y + e.h * .5f, e.z)) < e.r + .35f && Mathf.Abs(dy) < e.h * .6f + .3f)
                        { float l = EV.Hypot(p.vel.x, p.vel.z); if (l < 1e-4f) l = 1; HitEnemy(e, p.dmg, p.vel.x / l, p.vel.z / l, p.reflected ? "reflect" : "arrow"); dead = true; break; }
                    }
                    if (!dead) foreach (var h in HITTABLES.ToArray()) { if (h.dead) continue; if (SegDist3(p.prev, p.pos, new Vector3(h.x, h.y, h.z)) < h.r + .3f) { h.onHit(p.dmg, "arrow"); dead = true; break; } }
                }
                else if (!P.dead && Vector3.Distance(p.pos, new Vector3(P.pos.x, P.pos.y + 1, P.pos.z)) < .85f)
                {
                    var r = Hero.HurtHero(p.dmg, p.pos.x - p.vel.x, p.pos.z - p.vel.z);
                    if (r == "parry" && p.reflectable) { ReflectProj(p); continue; }
                    if (r == "block" && p.reflectable && P.shield) { ReflectProj(p); continue; }
                    if (r != null) dead = true;
                }
                float gy = World.GroundH(p.pos.x, p.pos.z);
                if (!dead && p.pos.y < gy) { if (p.kind == "arrow") { p.stuck = true; p.life = 4; Sfx.Thunk(); continue; } dead = true; Fx.Burst(p.pos.x, gy + .2f, p.pos.z, 0xff8a30, 10, 4, .12f); }
                if (!dead && p.pos.y < World.SEA && gy < World.SEA) dead = true;
                if (dead) { Object.Destroy(p.mesh.gameObject); PROJ.RemoveAt(i); }
            }
        }

        // ---------- pickups ----------
        static Mesh gemMesh, heartMesh; static readonly Dictionary<int, Material> gemMats = new Dictionary<int, Material>(); static Material heartMat;
        public static void DropPickup(float x, float y, float z, string kind, int val)
        {
            Transform mesh;
            if (kind == "gem")
            {
                if (gemMesh == null) gemMesh = MeshKit.Octahedron(.22f).Scaled(1, 1.5f, 1).ToMesh("gem");
                if (!gemMats.TryGetValue(val, out var gm)) { int c = val == 20 ? 0xff5a6a : val == 5 ? 0x5aa8ff : 0x4fe08a, em = val == 20 ? 0x8a1a2a : val == 5 ? 0x1a3a8a : 0x1a6a3a; gm = Mats.LitEmissive(EV.Hex(c), EV.Hex(em), .8f); Mats.SetSmooth(gm, .7f); gemMats[val] = gm; }
                mesh = Rig.Part(WorldView.JSRoot, gemMesh, gm, x, y, z);
            }
            else if (kind == "heart")
            {
                if (heartMesh == null) heartMesh = Geo.Merge(MeshKit.Sphere(.15f, 10, 8).Translated(-.11f, .05f, 0), MeshKit.Sphere(.15f, 10, 8).Translated(.11f, .05f, 0), MeshKit.Cone(.21f, .3f, 10).Transformed(MeshKit.TRS(0, -.14f, 0, 0, 0, Mathf.PI))).ToMesh("heart");
                if (heartMat == null) { heartMat = Mats.LitEmissive(EV.Hex(0xe8424a), EV.Hex(0x801010), .6f); Mats.SetSmooth(heartMat, .5f); }
                mesh = Rig.Part(WorldView.JSRoot, heartMesh, heartMat, x, y, z);
            }
            else
            {
                if (arrowMat == null) arrowMat = Mats.Lit(0xd8c49a);
                mesh = Rig.Group(WorldView.JSRoot, x, y, z, "arrows");
                for (int i = 0; i < 3; i++) { var a = Rig.Part(mesh, ArrowMesh(), arrowMat, 0, 0, 0); a.localRotation = EV.Yaw(i * .3f - .3f); Rig.Scale(a, .8f); }
            }
            PICKS.Add(new Pick { kind = kind, val = val, mesh = mesh, pos = new Vector3(x, y, z), vel = new Vector3(EV.Rand(-3, 3), EV.Rand(5, 8), EV.Rand(-3, 3)) });
        }
        public static void UpdatePickups(float dt)
        {
            for (int i = PICKS.Count - 1; i >= 0; i--)
            {
                var p = PICKS[i]; p.t += dt;
                float hx = P.pos.x - p.pos.x, hy = P.pos.y + .8f - p.pos.y, hz = P.pos.z - p.pos.z, d = EV.Hypot(hx, hy, hz);
                if (p.t > .45f && d < 3.4f && !P.dead) { p.vel = new Vector3(hx, hy, hz).normalized * 14; p.pos += p.vel * dt; }
                else
                {
                    p.vel.y -= 22 * dt; p.pos += p.vel * dt; float g = World.GetFloor(p.pos.x, p.pos.z, p.pos.y) + .35f;
                    if (p.pos.y < g) { p.pos.y = g; p.vel *= .4f; p.vel.y = Mathf.Abs(p.vel.y) > 1 ? -p.vel.y * .4f : 0; }
                }
                p.mesh.localPosition = p.pos + Vector3.up * Mathf.Sin(p.t * 3) * .08f; p.mesh.localRotation = EV.Yaw(p.t * 3);
                p.mesh.gameObject.SetActive(p.t < 55 || Mathf.FloorToInt(p.t * 8) % 2 == 0);
                if (d < 1 && p.t > .3f && !P.dead)
                {
                    if (p.kind == "gem") { G.gems += p.val; Sfx.Gem(); Hud.BumpGems(); }
                    else if (p.kind == "heart") { P.hp = Mathf.Min(P.maxHp, P.hp + p.val); Sfx.Heart(); }
                    else { G.arrows = Mathf.Min(G.maxArrows, G.arrows + p.val); Sfx.Gem(); Hud.Toast($"+{p.val} arrows"); }
                    Fx.Burst(p.pos.x, p.pos.y, p.pos.z, p.kind == "heart" ? 0xff8090 : 0xbfffd0, 6, 3, .06f);
                    Object.Destroy(p.mesh.gameObject); PICKS.RemoveAt(i); continue;
                }
                if (p.t > 60) { Object.Destroy(p.mesh.gameObject); PICKS.RemoveAt(i); }
            }
        }

        // ---------- crates ----------
        public static Hittable AddCrate(float x, float z)
        {
            float y = World.GroundH(x, z), s = EV.Rand(.9f, 1.15f);
            var mesh = Rig.Part(WorldView.JSRoot, Rig.Box(s, s, s), Mats.Lit(0x9a6a3e), x, y + s / 2, z); mesh.localRotation = EV.Yaw(EV.Rand(0, 3));
            foreach (int k in new[] { -1, 1 }) Rig.Part(mesh, Rig.Box(s * 1.02f, .1f, s * 1.02f), Mats.Lit(0x5a3a22), 0, k * s * .33f, 0);
            var col = World.AddCol(x, z, s * .6f, y + s);
            var h = new Hittable { x = x, y = y + s / 2, z = z, r = s * .7f, g = mesh };
            h.onHit = (dmg, kind) =>
            {
                if (h.dead) return; h.dead = true; col.off = true; Object.Destroy(mesh.gameObject); Sfx.Crate(); Fx.Burst(x, y + .5f, z, 0x9a6a3e, 14, 5, .14f);
                float r = EV.Rnd(); if (r < .45f) DropPickup(x, y + .6f, z, "gem", EV.Rnd() < .2f ? 5 : 1); else if (r < .75f) DropPickup(x, y + .6f, z, "arrow", EV.RandI(2, 5)); else if (r < .85f) DropPickup(x, y + .6f, z, "heart", 4);
            };
            HITTABLES.Add(h); return h;
        }

        // ---------- boss: the Hollow Warden ----------
        static void MakeWarden(Enemy e)
        {
            e.body = Rig.Group(e.g, 0, 0, 0, "body");
            var arm = EMat(e, EV.Hex(0x37323f)); var arm2 = EMat(e, EV.Hex(0x4b4555)); var glow = Mats.Glow(0xff8a3a); var cape = Mats.Lit(0x6a1f24);
            e.legs = new Transform[2];
            for (int i = 0; i < 2; i++) { int s = i == 0 ? -1 : 1; var l = Rig.Group(e.body, s * .5f, 1.5f, 0); M(Rig.Cyl(.32f, .26f, 1.5f, 8), arm2, 0, -.75f, 0, l); M(Rig.Box(.6f, .3f, .9f), arm, 0, -1.45f, .15f, l); e.legs[i] = l; }
            var torso = Rig.Group(e.body, 0, 1.6f, 0, "torso"); e.sword = null;
            M(Rig.Cyl(.95f, .7f, 1.7f, 8), arm, 0, .85f, 0, torso);
            for (int i = 0; i < 4; i++) Rig.Rot(M(Rig.Box(.06f, .5f + i * .1f, .05f), glow, -.4f + i * .27f, .9f + Mathf.Sin(i) * .2f, .86f - Mathf.Abs(i - 1.5f) * .05f, torso), 0, 0, (i - 1.5f) * .4f);
            e.core = M(Rig.Sph(.24f, 12, 10), glow, 0, 1.1f, .82f, torso);
            foreach (int s in new[] { -1, 1 }) M(Rig.Sph(.55f, 12, 10), arm2, s * 1.05f, 1.55f, 0, torso).localScale = new Vector3(1, .75f, 1);
            e.head = Rig.Group(torso, 0, 2.05f, .05f, "head");
            M(Rig.Cyl(.42f, .5f, .8f, 8), arm2, 0, 0, 0, e.head);
            M(Rig.Box(.6f, .08f, .1f), glow, 0, .05f, .45f, e.head);
            foreach (int s in new[] { -1, 1 }) Rig.Rot(M(Rig.Cone(.12f, 1, 6), arm, s * .45f, .5f, 0, e.head), 0, 0, -s * .6f);
            Rig.Rot(Rig.Part(torso, "cape", () => MeshKit.DoubleSided(MeshKit.Plane(1.8f, 2.4f)), cape, 0, .5f, -.75f), .12f, 0, 0);
            e.arms = new Transform[2];
            for (int i = 0; i < 2; i++) { int s = i == 0 ? -1 : 1; var a = Rig.Group(torso, s * 1.1f, 1.4f, 0, "arm"); M(Rig.Cyl(.26f, .22f, 1.3f, 8), arm2, 0, -.65f, 0, a); M(Rig.Sph(.28f, 9, 7), arm, 0, -1.35f, 0, a); e.arms[i] = a; }
            var sword = Rig.Group(e.arms[0], 0, -1.4f, 0, "sword");
            M(Rig.Box(.16f, .7f, .16f), arm, 0, 0, 0, sword); M(Rig.Box(.9f, .14f, .2f), arm2, 0, .4f, 0, sword);
            M(Rig.Box(.34f, 3.6f, .1f), EMat(e, EV.Hex(0x2a2630)), 0, 2.25f, 0, sword); M(Rig.Box(.05f, 3.4f, .12f), glow, .17f, 2.2f, 0, sword); M(Rig.Box(.05f, 3.4f, .12f), glow, -.17f, 2.2f, 0, sword);
            Rig.Rot(sword, Mathf.PI / 2, 0, 0);
            torsoT = torso;
            e.baseScale = 1.35f; e.g.localScale = Vector3.one * 1.35f; e.h = 6; e.r = 1.7f;
        }
        static Transform torsoT;
        public static Enemy SpawnBoss()
        {
            var e = new Enemy { type = "warden", boss = true, T = new EType { fly = false }, x = World.ARENA_X, z = World.ARENA_Z - 14, y = World.ARENA_Y, hp = 60, maxHp = 60, state = "intro", home = new Vector2(World.ARENA_X, World.ARENA_Z) };
            e.g = Rig.Group(WorldView.JSRoot, e.x, e.y, e.z, "Warden");
            MakeWarden(e);
            ENEMIES.Add(e); BOSS = e;
            return e;
        }
        static void HitBoss(Enemy e, float dmg, float nx, float nz, string kind)
        {
            if (e.state == "intro" || e.state == "dying") return;
            float mult = e.state == "stunned" ? 2 : 1;
            e.hp -= dmg * mult; e.flash = .15f; e.poise += kind == "reflect" ? 10 : 1;
            Sfx.Hit(); G.hitstop = Mathf.Max(G.hitstop, .06f); CAM.shake = Mathf.Max(CAM.shake, .22f); Fx.HitSpark(e.x - nx * 1.5f, e.y + 3.4f, e.z - nz * 1.5f, 0xffd0a0, 3);
            Fx.Burst(e.x, e.y + 3.5f, e.z, 0xffc080, 10, 7, .1f);
            if (e.poise >= 8 && e.state != "stunned") { e.state = "stunned"; e.st = 0; e.poise = 0; Hud.Toast("The Warden staggers!"); }
            if (e.hp <= 0) { e.hp = 0; e.state = "dying"; e.st = 0; if (P.lockE == e) Hero.SetLock(null); Sfx.Boom(); G.arenaLock = false; }
        }
        static void UpdateBoss(Enemy e, float dt)
        {
            if (!e.alive) return;
            float dx = P.pos.x - e.x, dz = P.pos.z - e.z, d = EV.Hypot(dx, dz);
            e.st += dt; e.phase += dt; if (e.flash > 0) e.flash -= dt;
            foreach (var m in e.mats) Mats.SetEmission(m, e.flash > 0 ? Color.white : EV.Hex(0xff5a2a), e.flash > 0 ? .8f : e.state.StartsWith("wind") ? (Mathf.Sin(G.time0 * 24) > 0 ? .35f : .05f) : 0);
            Rig.Scale(e.core, e.state == "stunned" ? 1.8f + Mathf.Sin(G.time0 * 12) * .3f : 1);
            void Face(float k) { e.yaw += EV.AngDiff(e.yaw, Mathf.Atan2(dx, dz)) * EV.Damp(k, dt); }
            var aR = e.arms[0]; var aL = e.arms[1]; bool phase2 = e.hp < e.maxHp * .5f; var torso = e.head.parent;
            float walk = 0;
            Rig.RotYXZ(aL, -.2f, 0, .3f); Rig.Rot(torso, 0, 0, 0); e.body.localPosition = Vector3.zero;
            switch (e.state)
            {
                case "intro": Rig.RotYXZ(aR, -.4f, 0, -.1f); Rig.Rot(e.head, .4f - Mathf.Min(1, e.st / 2) * .4f, 0, 0); if (e.st > 3) { e.state = "walk"; e.st = 0; } break;
                case "walk":
                    {
                        Face(3); Rig.RotYXZ(aR, -.5f, 0, -.2f);
                        if (d > 4.5f) { MoveE(e, dx, dz, phase2 ? 4.2f : 3.4f, dt); walk = 1; }
                        if (phase2 && !e.summoned) { e.summoned = true; e.state = "roar"; e.st = 0; break; }
                        if (e.st > 1.1f)
                        {
                            float r = EV.Rnd();
                            if (d < 6.5f) { e.state = r < .6f ? "windSweep" : "windSlam"; e.st = 0; }
                            else if (phase2 && r < .45f) { e.state = "windBolt"; e.st = 0; }
                            else if (d < 14 && r < .3f) { e.state = "windSlam"; e.st = 0; }
                        }
                        break;
                    }
                case "roar":
                    Rig.RotYXZ(aR, -2.6f, 0, -.6f); Rig.RotYXZ(aL, -2.6f, 0, .6f); Rig.Rot(e.head, -.4f, 0, 0);
                    if (e.st < .1f && e.st + dt >= .0f && !e.didHit) { e.didHit = true; Sfx.Boom(); CAM.shake = .6f; }
                    if (e.st > 1.6f) { e.didHit = false; for (int i = 0; i < 3; i++) { float a = i / 3f * EV.TAU; var w = SpawnEnemy("wisp", World.ARENA_X + Mathf.Cos(a) * 15, World.ARENA_Z + Mathf.Sin(a) * 15, true); w.state = "chase"; } e.state = "walk"; e.st = 0; Rig.Rot(e.head, 0, 0, 0); }
                    break;
                case "windSweep": Face(5); Rig.RotYXZ(aR, -1.4f, -1.6f, 0); Rig.Rot(torso, 0, -.6f, 0); if (e.st > .75f) { e.state = "sweep"; e.st = 0; e.didHit = false; Sfx.Swing(); } break;
                case "sweep":
                    {
                        float k = Mathf.Min(1, e.st / .25f); Rig.RotYXZ(aR, -1.4f, EV.Lerp(-1.6f, 1.6f, k), 0); Rig.Rot(torso, 0, EV.Lerp(-.6f, .7f, k), 0);
                        if (!e.didHit && e.st > .06f && e.st < .25f && d < 8.6f && P.roll > 0 && G.time0 - P.rollT0 < .32f) { e.didHit = true; Items.PerfectDodge(e); }
                        if (!e.didHit && e.st > .06f && e.st < .25f && d < 7.6f && Mathf.Abs(EV.AngDiff(e.yaw, Mathf.Atan2(dx, dz))) < 1.8f && P.pos.y - e.y < 3)
                        { e.didHit = true; var r = Hero.HurtHero(6, e.x, e.z, false, 14); if (r == "parry") { e.state = "stunned"; e.st = 0; } }
                        if (e.st > 1.0f) { e.state = "walk"; e.st = 0; }
                        break;
                    }
                case "windSlam": Face(3); Rig.RotYXZ(aR, -3, 0, -.1f); e.body.localPosition = new Vector3(0, Mathf.Min(1, e.st) * .4f, 0); if (e.st > .9f) { e.state = "slam"; e.st = 0; e.didHit = false; } break;
                case "slam":
                    Rig.RotYXZ(aR, -.6f, 0, 0); Rig.Rot(torso, .35f, 0, 0);
                    if (e.wave == null && e.st > .05f)
                    {
                        e.wave = new Vector4(1, e.x + Mathf.Sin(e.yaw) * 3, e.z + Mathf.Cos(e.yaw) * 3, 0); e.waveHit = false; Sfx.Boom(); CAM.shake = .55f;
                        Fx.Burst(e.wave.Value.y, e.y + .3f, e.wave.Value.z, 0xffa040, 26, 9, .16f); if (d < 5) Hero.HurtHero(6, e.x, e.z, false, 12);
                    }
                    if (e.st > 1.0f) { e.state = EV.Rnd() < .5f ? "stunned" : "walk"; e.st = 0; }
                    break;
                case "windBolt":
                    Face(6); Rig.RotYXZ(aL, -1.6f, 0, 0);
                    if (e.st > .8f)
                    {
                        var from = new Vector3(e.x + Mathf.Sin(e.yaw) * 2, e.y + 4.5f, e.z + Mathf.Cos(e.yaw) * 2);
                        for (int i = -1; i <= 1; i++) { float a = e.yaw + i * .35f; FireBolt(from, new Vector3(Mathf.Sin(a) * 13, -1, Mathf.Cos(a) * 13), 4, e); }
                        Sfx.Spin(); e.state = "recover"; e.st = 0;
                    }
                    break;
                case "recover": Rig.RotYXZ(aL, -1, 0, 0); if (e.st > 1.1f) { e.state = "walk"; e.st = 0; } break;
                case "stunned": Rig.RotYXZ(aR, .2f, 0, -.4f); Rig.RotYXZ(aL, .2f, 0, .4f); Rig.Rot(torso, .5f, 0, 0); e.body.localPosition = new Vector3(0, -.5f, 0); Rig.Rot(e.head, .5f, 0, 0); if (e.st > 2.4f) { e.state = "walk"; e.st = 0; Rig.Rot(e.head, 0, 0, 0); } break;
                case "dying":
                    Rig.Rot(torso, Mathf.Min(.9f, e.st * .4f), 0, 0); e.body.localPosition = new Vector3(0, -e.st * .3f, 0);
                    if (EV.Rnd() < .5f) Fx.Burst(e.x + EV.Rand(-2, 2), e.y + EV.Rand(1, 5), e.z + EV.Rand(-2, 2), EV.Rnd() < .5f ? 0xffa040 : 0xfff0c0, 3, 5, .15f);
                    if (e.st > 3.2f) { e.alive = false; e.g.gameObject.SetActive(false); Fx.Burst(e.x, e.y + 3, e.z, 0xfff0c0, 60, 14, .2f); Sfx.Get(); Game.OnBossDefeated(); }
                    break;
            }
            float s = Mathf.Sin(e.phase * 6);
            Rig.Rot(e.legs[0], s * .5f * walk, 0, 0); Rig.Rot(e.legs[1], -s * .5f * walk, 0, 0);
            if (e.wave != null)
            {
                var w = e.wave.Value; w.x += 15 * dt; e.wave = w;
                Fx.Wave(true, w.y, World.GetFloor(w.y, w.z) + .3f, w.z, w.x);
                float pd = EV.Hypot(P.pos.x - w.y, P.pos.z - w.z);
                if (!e.waveHit && Mathf.Abs(pd - w.x) < .9f && P.pos.y - World.GetFloor(P.pos.x, P.pos.z) < .5f) { e.waveHit = true; Hero.HurtHero(4, w.y, w.z, true, 8); }
                if (w.x > 26) { e.wave = null; Fx.Wave(false); }
            }
            e.y = World.GroundH(e.x, e.z); e.pos = new Vector3(e.x, e.y + 3, e.z); e.g.localPosition = new Vector3(e.x, e.y, e.z); e.g.localRotation = EV.Yaw(e.yaw);
            float pdx = P.pos.x - e.x, pdz = P.pos.z - e.z, ppd = EV.Hypot(pdx, pdz);
            if (ppd < 2.2f && ppd > .01f && e.state != "dying") { P.pos.x = e.x + pdx / ppd * 2.2f; P.pos.z = e.z + pdz / ppd * 2.2f; }
        }
    }
}
