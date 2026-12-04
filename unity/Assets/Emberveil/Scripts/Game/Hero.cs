// HERO: model, poses, movement, combat, bow, climbing, swimming, gliding, ladder and the camera.
// Port of src/30_hero.js (procedural hero). All positions are in JS space.
using System.Collections.Generic;
using UnityEngine;

namespace Emberveil
{
    /// <summary>Player state (the original "P" object).</summary>
    public static class P
    {
        public static Vector3 pos, vel, rollDir, lastSafe;
        public static float yaw = Mathf.PI, st, hp = 12, maxHp = 12, sta = 100, maxSta = 100, staDelay, atkT, charge, roll, iframe, hurtT, aimT, safeT, fallStart, phase, spin, drawT, stepT, airT, coyote, rollT0;
        public static int atk, atkId, woreId = -1, flurryHits; public static float flurryT; public static Enemy flurryE;
        public static bool onGround, exhausted, atkQ, shield, aim, gliding, climb, swim, drawn, dead, surf, kbHit; public static float surfT, surfWear;
        public static string state = "ground";
        public static Enemy lockE, atkTgt;
        public static Tower ladderT; public static float ladderK;
        public static void Reset()
        {
            pos = new Vector3(World.VILLAGE.x + 2, World.VY + 1, World.VILLAGE.y + 22); vel = Vector3.zero; yaw = Mathf.PI; onGround = false; state = "ground";
            hp = maxHp = 12; sta = maxSta = 100; exhausted = false; atk = 0; atkQ = false; charge = 0; roll = 0; iframe = 0; hurtT = 0; shield = aim = gliding = climb = swim = drawn = dead = surf = false;
            lockE = null; lastSafe = pos; flurryHits = 0;
        }
    }
    public static class CAM
    {
        public static float yaw = Mathf.PI, pitch = .32f, dist = 7.5f, d = 7.5f, shake, aimK, fov = 60;
        public static Vector3 tgt;
        public static System.Action<float> cineCam;
    }
    /// <summary>Held-button state (the original "inp").</summary>
    public static class Inp { public static bool atk, shield, sprint; public static float atkHeld, shieldT, camDX, camDY, wheel; }

    public static class Hero
    {
        public const float GRAV = 30;
        public static Transform hero;
        class Joints { public Transform root, hips, torso, head, armR, foreR, handR, armL, foreL, handL, legR, shinR, legL, shinL, sword, shield, bow, glider, back, scarfTail, blade; }
        static readonly Joints J = new Joints();
        static Material steel;
        public static bool HasGlider;

        // ---------- model ----------
        static Transform M(Mesh m, Material mat, float x, float y, float z, Transform p) => Rig.Part(p, m, mat, x, y, z);
        public static void Build(Transform jsRoot)
        {
            hero = Rig.Group(jsRoot, 0, 0, 0, "Hero");
            Material L(int h) => Mats.Lit(h);
            var skin = L(0xf2c9a2); var tunic = L(0x2f6e7a); var tunic2 = L(0x23545e); var pants = L(0x4c3d35); var boot = L(0x5c3b27);
            var hair = L(0x5b3420); var scarf = L(0xc8433a); var leather = L(0x7a4e2e); var gold = Mats.Lit(0xd9a441, .5f); var eye = Mats.Glow(0x1b1512);
            steel = Mats.LitEmissive(EV.Hex(0xdfe6ee), EV.Hex(0xff7a2a), 0); Mats.SetSmooth(steel, .55f);
            J.root = Rig.Group(hero); J.hips = Rig.Group(J.root, 0, .92f, 0); J.torso = Rig.Group(J.hips, 0, .02f, 0);
            M(Rig.Cyl(.24f, .3f, .58f, 14), tunic, 0, .3f, 0, J.torso);
            M(Rig.Cyl(.31f, .4f, .34f, 14), tunic2, 0, -.06f, 0, J.torso);
            M(Rig.Cyl(.315f, .315f, .08f, 14), leather, 0, .08f, 0, J.torso);
            M(Rig.Box(.1f, .1f, .04f), gold, 0, .08f, .31f, J.torso);
            Rig.Rot(M(Rig.Torus(.19f, .075f, 8, 16), scarf, 0, .6f, 0, J.torso), Mathf.PI / 2, 0, 0);
            J.scarfTail = Rig.Group(J.torso, .08f, .6f, -.18f); M(Rig.Box(.13f, .5f, .035f), scarf, 0, -.22f, 0, J.scarfTail);
            J.head = Rig.Group(J.torso, 0, .78f, .02f);
            M(Rig.Sph(.26f, 18, 14), skin, 0, 0, 0, J.head);
            var cap = Rig.Part(J.head, "haircap", () => MeshKit.Sphere(.285f, 18, 12, 0, EV.TAU, 0, Mathf.PI * .56f), hair, 0, .02f, -.02f); Rig.Rot(cap, -.25f, 0, 0);
            for (int i = 0; i < 5; i++) { var c = M(Rig.Cone(.07f, .2f, 6), hair, -.16f + i * .08f, .17f, .2f, J.head); Rig.Rot(c, 1.9f, 0, (i - 2) * .2f); }
            for (int i = 0; i < 3; i++) { var c = M(Rig.Cone(.09f, .3f, 6), hair, -.1f + i * .1f, .05f, -.26f, J.head); Rig.Rot(c, -2.3f, 0, 0); }
            foreach (int s in new[] { -1, 1 }) { M(Rig.Sph(.035f, 8, 6), eye, s * .09f, .01f, .235f, J.head); Rig.Rot(M(Rig.Cone(.05f, .14f, 6), skin, s * .26f, 0, -.02f, J.head), 0, 0, -s * 1.4f); }
            (Transform sh, Transform fo, Transform hand) Arm(int side)
            {
                var sh = Rig.Group(J.torso, side * .34f, .5f, 0);
                M(Rig.Sph(.1f, 10, 8), tunic, 0, 0, 0, sh); M(Rig.Cyl(.08f, .07f, .32f, 10), tunic, 0, -.16f, 0, sh);
                var fo = Rig.Group(sh, 0, -.32f, 0);
                M(Rig.Cyl(.068f, .058f, .27f, 10), skin, 0, -.13f, 0, fo); M(Rig.Cyl(.075f, .075f, .1f, 10), leather, 0, -.18f, 0, fo); M(Rig.Sph(.075f, 10, 8), skin, 0, -.3f, 0, fo);
                return (sh, fo, Rig.Group(fo, 0, -.3f, 0));
            }
            var R = Arm(-1); var Lf = Arm(1); J.armR = R.sh; J.foreR = R.fo; J.handR = R.hand; J.armL = Lf.sh; J.foreL = Lf.fo; J.handL = Lf.hand;
            (Transform hp, Transform sh) Leg(int side)
            {
                var hp = Rig.Group(J.hips, side * .14f, -.02f, 0);
                M(Rig.Cyl(.11f, .09f, .42f, 10), pants, 0, -.21f, 0, hp);
                var sh = Rig.Group(hp, 0, -.42f, 0);
                M(Rig.Cyl(.09f, .075f, .4f, 10), boot, 0, -.2f, 0, sh); M(Rig.Box(.15f, .1f, .27f), boot, 0, -.42f, .05f, sh);
                return (hp, sh);
            }
            var LR = Leg(-1); var LL = Leg(1); J.legR = LR.hp; J.shinR = LR.sh; J.legL = LL.hp; J.shinL = LL.sh;
            J.glider = Props.Glider(); J.glider.SetParent(J.root, false); J.glider.localPosition = new Vector3(0, 2.15f, .05f); J.glider.gameObject.SetActive(false);
            J.back = Rig.Group(J.torso, 0, .32f, -.27f);
            RefreshEquipVisuals();
            for (int i = 0; i < JN.Length; i++) cur[i] = POSE[i];
        }

        static string swordId = "", shieldId = "", bowId = "";
        public static void RefreshEquipVisuals()
        {
            if (hero == null) return;
            var w = Items.Equipped("weapons"); var s = Items.Equipped("shields"); var b = Items.Equipped("bows");
            string wi = w != null ? w.id : null, si = s != null ? s.id : null, bi = b != null ? b.id : null;
            if (wi != swordId || J.sword == null)
            {
                if (J.sword) Object.Destroy(J.sword.gameObject);
                J.sword = wi != null ? Props.Weapon(wi, steel) : Rig.Group(WorldView.JSRoot, 0, 0, 0, "noweapon"); swordId = wi;
                J.blade = J.sword.Find("blade") ?? J.sword;
            }
            if (si != shieldId || J.shield == null)
            {
                if (J.shield) Object.Destroy(J.shield.gameObject);
                J.shield = si != null ? Props.Shield(si) : Rig.Group(WorldView.JSRoot, 0, 0, 0, "noshield"); shieldId = si;
            }
            if (bi != bowId || J.bow == null)
            {
                if (J.bow) Object.Destroy(J.bow.gameObject);
                J.bow = bi != null ? Props.Bow(bi) : Rig.Group(WorldView.JSRoot, 0, 0, 0, "nobow"); bowId = bi;
            }
            Equip(P.drawn); HoldBow(P.aim);
            J.shield.gameObject.SetActive(!Items.HeavyWeapon() || P.surf);
        }
        static void Attach(Transform t, Transform parent, Vector3 p, Vector3 r) { t.SetParent(parent, false); t.localPosition = p; Rig.Rot(t, r.x, r.y, r.z); t.localScale = Vector3.one; }
        public static void Equip(bool drawn)
        {
            P.drawn = drawn;
            if (drawn) { Attach(J.sword, J.handR, Vector3.zero, Vector3.zero); if (!P.surf) Attach(J.shield, J.foreL, new Vector3(.1f, -.16f, 0), Vector3.zero); }
            else { Attach(J.sword, J.back, new Vector3(-.12f, .05f, -.02f), new Vector3(0, 0, 2.5f)); if (!P.surf) Attach(J.shield, J.back, new Vector3(.05f, -.05f, -.03f), new Vector3(0, Mathf.PI / 2, 0)); }
        }
        static void HoldBow(bool on)
        {
            if (on) Attach(J.bow, J.handL, new Vector3(0, -.02f, .02f), new Vector3(Mathf.PI / 2, 0, 0));
            else Attach(J.bow, J.back, new Vector3(.08f, .05f, -.05f), new Vector3(0, Mathf.PI / 2, -.5f));
        }
        public static void SurfVisual(bool on)
        {
            if (on) { J.shield.gameObject.SetActive(true); Attach(J.shield, J.root, new Vector3(0, .05f, 0), new Vector3(0, 0, Mathf.PI / 2)); J.shield.localScale = Vector3.one * 1.6f; }
            else { Equip(P.drawn); J.shield.gameObject.SetActive(!Items.HeavyWeapon()); J.root.localPosition = Vector3.zero; }
        }

        // ---------- poses ----------
        static readonly string[] JN = { "hipsY", "hipsX", "hipsZ", "torsoX", "torsoY", "torsoZ", "headX", "headY", "armRX", "armRY", "armRZ", "foreRX", "armLX", "armLY", "armLZ", "foreLX", "legRX", "legRZ", "shinRX", "legLX", "legLZ", "shinLX", "blade", "rootX", "rootY" };
        static readonly Dictionary<string, int> JI = new Dictionary<string, int>();
        const int hipsY = 0, hipsX = 1, hipsZ = 2, torsoX = 3, torsoY = 4, torsoZ = 5, headX = 6, headY = 7, armRX = 8, armRY = 9, armRZ = 10, foreRX = 11, armLX = 12, armLY = 13, armLZ = 14, foreLX = 15, legRX = 16, legRZ = 17, shinRX = 18, legLX = 19, legLZ = 20, shinLX = 21, blade = 22, rootX = 23, rootY = 24;
        static readonly float[] POSE = new float[25], cur = new float[25];
        static Hero() { for (int i = 0; i < JN.Length; i++) JI[JN[i]] = i; SetBase(); }
        static void SetBase() { for (int i = 0; i < POSE.Length; i++) POSE[i] = 0; POSE[hipsY] = .92f; POSE[blade] = 2.3f; POSE[armRZ] = -.12f; POSE[armLZ] = .12f; }
        static void ApplyPose(float dt, float rate = 14)
        {
            float k = EV.Damp(rate, dt);
            for (int i = 0; i < cur.Length; i++) cur[i] += (POSE[i] - cur[i]) * (i == rootX || i == rootY ? 1 : k);
            J.hips.localPosition = new Vector3(0, cur[hipsY], 0); Rig.Rot(J.hips, cur[hipsX], 0, cur[hipsZ]);
            Rig.RotYXZ(J.torso, cur[torsoX], cur[torsoY], cur[torsoZ]); Rig.RotYXZ(J.head, cur[headX], cur[headY], 0);
            Rig.RotYXZ(J.armR, cur[armRX], cur[armRY], cur[armRZ]); Rig.Rot(J.foreR, cur[foreRX], 0, 0);
            Rig.RotYXZ(J.armL, cur[armLX], cur[armLY], cur[armLZ]); Rig.Rot(J.foreL, cur[foreLX], 0, 0);
            Rig.Rot(J.legR, cur[legRX], 0, cur[legRZ]); Rig.Rot(J.shinR, cur[shinRX], 0, 0);
            Rig.Rot(J.legL, cur[legLX], 0, cur[legLZ]); Rig.Rot(J.shinL, cur[shinLX], 0, 0);
            Rig.Rot(J.root, cur[rootX], cur[rootY], 0);
            if (J.sword.parent == J.handR) Rig.Rot(J.sword, cur[blade] - cur[armRX] - cur[foreRX], 0, 0);
        }

        // ---------- attacks ----------
        public class Atk { public float dur, a0, a1, dmg, arc, range; public Dictionary<string, float> k0, k1; public bool spin; }
        static Dictionary<string, float> K(params object[] kv) { var d = new Dictionary<string, float>(); for (int i = 0; i < kv.Length; i += 2) d[(string)kv[i]] = System.Convert.ToSingle(kv[i + 1]); return d; }
        static readonly Atk[] ATK = {
            new Atk{ dur=.36f, a0=.09f, a1=.2f, dmg=1, arc=2.1f, range=2.7f, k0=K("armRX",-1.35,"armRY",-1.5,"torsoY",-.55,"blade",1.6), k1=K("armRX",-1.35,"armRY",1.2,"torsoY",.6,"blade",1.6) },
            new Atk{ dur=.36f, a0=.09f, a1=.2f, dmg=1, arc=2.1f, range=2.7f, k0=K("armRX",-1.6,"armRY",1.1,"torsoY",.6,"blade",1.75), k1=K("armRX",-1.2,"armRY",-1.4,"torsoY",-.6,"blade",1.45) },
            new Atk{ dur=.48f, a0=.16f, a1=.28f, dmg=2, arc=1.5f, range=3.0f, k0=K("armRX",-3.0,"armRY",-.2,"torsoX",-.25,"blade",.2), k1=K("armRX",-.7,"armRY",0,"torsoX",.35,"blade",1.9) },
        };
        static readonly Atk[] ATKH = {
            new Atk{ dur=.62f, a0=.26f, a1=.4f, dmg=1.4f, arc=2.6f, range=3.3f, k0=K("armRX",-2.4,"armRY",-1.2,"torsoY",-.7,"blade",1), k1=K("armRX",-1.1,"armRY",1.2,"torsoY",.7,"blade",1.7) },
            new Atk{ dur=.62f, a0=.26f, a1=.4f, dmg=1.4f, arc=2.2f, range=3.3f, k0=K("armRX",-3,"armRY",0,"blade",.2), k1=K("armRX",-.6,"armRY",0,"blade",1.9) },
            new Atk{ dur=.75f, a0=.2f, a1=.55f, dmg=1.8f, arc=EV.TAU, range=3.4f, k0=K("armRX",-1.4,"armRY",-1.5,"blade",1.6), k1=K("armRX",-1.4,"armRY",1.5,"blade",1.6) },
        };
        static readonly Atk[] ATKF = System.Array.ConvertAll(ATK, a => new Atk { dur = a.dur * .75f, a0 = a.a0 * .75f, a1 = a.a1 * .75f, dmg = a.dmg, arc = a.arc, range = a.range, k0 = a.k0, k1 = a.k1 });
        static Atk[] AtkTable() { var d = G.inv != null ? Items.EqDef("weapons") : null; return d != null && d.heavy ? ATKH : d != null && d.fast ? ATKF : ATK; }

        public static bool CanAct() => G.started && !G.paused && !G.dialog && !P.dead && !G.cine && P.state != "ladder";
        static Enemy SoftTarget(float yaw)
        {
            Enemy best = null; float bs = 1e9f;
            foreach (var e in Enemies.ENEMIES)
            {
                if (!e.alive) continue; float dx = e.x - P.pos.x, dz = e.z - P.pos.z, d = EV.Hypot(dx, dz); if (d > 5.2f || Mathf.Abs(e.y - P.pos.y) > 2.5f) continue;
                float da = Mathf.Abs(EV.AngDiff(yaw, Mathf.Atan2(dx, dz))); if (da > 1.15f) continue; float sc = d + da * 2.2f; if (sc < bs) { bs = sc; best = e; }
            }
            return best;
        }
        static void AimAttack()
        {
            if (P.lockE != null && P.lockE.alive) { P.yaw = Mathf.Atan2(P.lockE.x - P.pos.x, P.lockE.z - P.pos.z); P.atkTgt = P.lockE; return; }
            var mv = MoveInput(); float want = mv.sqrMagnitude > .01f ? Mathf.Atan2(mv.x, mv.z) : P.yaw;
            var t = SoftTarget(want); P.atkTgt = t; P.yaw = t != null ? Mathf.Atan2(t.x - P.pos.x, t.z - P.pos.z) : want;
        }
        public static void StartAttack()
        {
            if (!CanAct() || P.swim || P.climb || P.roll > 0) return;
            if (P.gliding) P.gliding = false;
            if (P.aim) return;
            if (G.flurry > 0) { Items.DoFlurry(); return; }
            if (P.surf) return;
            if (!P.drawn) Equip(true);
            P.drawT = 6;
            if (P.atk > 0) { if (P.atk < 3) P.atkQ = true; return; }
            P.atk = 1; P.atkT = 0; P.atkId++; Sfx.Swing();
            AimAttack();
        }
        public static void DoRoll()
        {
            if (!CanAct() || !P.onGround || P.roll > 0 || P.swim || P.climb || P.exhausted || P.sta < 10) return;
            UseSta(14); P.roll = .46f; P.iframe = .42f; P.atk = 0; P.charge = 0; P.rollT0 = G.time0;
            var mv = MoveInput(); if (mv.sqrMagnitude < .01f) mv = new Vector3(Mathf.Sin(P.yaw), 0, Mathf.Cos(P.yaw)); mv.Normalize();
            P.rollDir = mv; P.yaw = Mathf.Atan2(mv.x, mv.z); Sfx.Roll();
        }
        public static void DoJump()
        {
            if (!CanAct() || P.aim) return;
            if (P.climb) { if (P.sta > 15 && !P.exhausted) { UseSta(18); P.vel.y = 8; P.climb = false; P.onGround = false; Sfx.Jump(); } return; }
            if (P.surf) { Items.EndSurf(); P.vel.y = 8; P.onGround = false; Sfx.Jump(); return; }
            if (Inp.shield && P.onGround && G.inv != null && Items.CanBlock() && EV.Hypot(P.vel.x, P.vel.z) > 1.5f && Items.StartSurf()) return;
            if ((P.onGround || P.coyote > 0) && !P.swim) { P.vel.y = 10.2f; P.onGround = false; P.coyote = 0; P.airT = 0; Sfx.Jump(); return; }
            if (P.swim) return;
            if (!P.onGround && HasGlider) { if (P.gliding) P.gliding = false; else if (P.sta > 1 && !P.exhausted && P.airT > .12f) { P.gliding = true; Sfx.Glide(); P.atk = 0; } }
        }
        public static void UseSta(float n) { P.sta = Mathf.Max(0, P.sta - n); P.staDelay = .7f; if (P.sta <= 0 && !P.exhausted) P.exhausted = true; }
        public static Vector3 MoveInput()
        {
            float f = 0, s = 0;
            if (GameInput.Held(KeyCode.W)) f += 1; if (GameInput.Held(KeyCode.S)) f -= 1; if (GameInput.Held(KeyCode.D)) s += 1; if (GameInput.Held(KeyCode.A)) s -= 1;
            if (!CanAct()) return Vector3.zero;
            float y = CAM.yaw, fx = -Mathf.Sin(y), fz = -Mathf.Cos(y), rx = Mathf.Cos(y), rz = -Mathf.Sin(y);
            var v = new Vector3(fx * f + rx * s, 0, fz * f + rz * s);
            float l = v.magnitude; if (l > 1) v /= l; return v;
        }
        public struct HurtOpts { public bool unblockable; public float kb; }
        /// <summary>Returns "parry", "block", "hit" or null.</summary>
        public static string HurtHero(float q, float sx, float sz, bool unblockable = false, float kb = 0)
        {
            if (P.dead || G.cine || P.state == "ladder") return null;
            if (P.iframe > 0 && !unblockable) return null;
            float dx = P.pos.x - sx, dz = P.pos.z - sz, dl = EV.Hypot(dx, dz); if (dl < 1e-4f) dl = 1;
            bool front = Mathf.Abs(EV.AngDiff(P.yaw, Mathf.Atan2(sx - P.pos.x, sz - P.pos.z))) < 1.25f;
            if (P.shield && front && !unblockable)
            {
                bool perfect = G.time0 - Inp.shieldT < .22f;
                if (perfect) { Sfx.Parry(); G.slow = .5f; Fx.Burst(P.pos.x + Mathf.Sin(P.yaw), P.pos.y + 1.2f, P.pos.z + Mathf.Cos(P.yaw), 0xfff1b0, 18, 6, .12f); Hud.Toast("Perfect guard!"); return "parry"; }
                if (G.inv != null) Items.Wear("shields", 1);
                Sfx.Block(); Fx.HitSpark(P.pos.x + Mathf.Sin(P.yaw) * .7f, P.pos.y + 1.1f, P.pos.z + Mathf.Cos(P.yaw) * .7f, 0xffe08a, 1.4f); UseSta(8); P.vel.x += dx / dl * 5; P.vel.z += dz / dl * 5;
                Fx.Burst(P.pos.x + Mathf.Sin(P.yaw) * .6f, P.pos.y + 1.1f, P.pos.z + Mathf.Cos(P.yaw) * .6f, 0xffe08a, 8, 4, .08f);
                return "block";
            }
            if (G.buff != null && G.buff.type == "tough") q = Mathf.Max(1, q - 2);
            P.kbHit = kb > 0 || q >= 6; P.hp = Mathf.Max(0, P.hp - q); P.iframe = .9f; P.hurtT = P.kbHit ? .6f : .35f; P.atk = 0; P.charge = 0; P.gliding = false;
            float k = kb > 0 ? kb : 9; P.vel.x = dx / dl * k; P.vel.z = dz / dl * k; if (P.onGround) P.vel.y = 4;
            CAM.shake = Mathf.Max(CAM.shake, .45f); G.hitstop = .07f; Sfx.Hurt(); Hud.FlashHurt();
            Fx.Burst(P.pos.x, P.pos.y + 1.1f, P.pos.z, 0xff6050, 10, 5, .1f);
            if (P.hp <= 0) HeroDie();
            return "hit";
        }
        static void HeroDie() { P.dead = true; P.atk = 0; P.gliding = false; Sfx.Die(); G.stats["deaths"]++; Game.After(1.4f, () => Hud.ShowOver()); }

        // ---------- bow ----------
        public static void AimStart()
        {
            if (!CanAct() || P.swim || P.climb || P.roll > 0 || P.surf) return;
            if (G.inv != null && Items.Equipped("bows") == null) { Hud.Toast("No bow equipped"); return; }
            if (G.arrows <= 0) { Hud.Toast("No arrows left"); return; }
            P.aim = true; P.aimT = 0; P.atk = 0; HoldBow(true); Sfx.Draw(); if (P.drawn) Equip(false);
        }
        public static void AimEnd(bool shoot = true)
        {
            if (!P.aim) return; P.aim = false;
            var bd = G.inv != null ? Items.EqDef("bows") : null;
            if (shoot && P.aimT > (bd != null && bd.xbow ? .5f : bd != null && bd.p >= 3 ? .2f : .28f) && G.arrows > 0)
            {
                G.arrows--; Sfx.Bow(); if (G.inv != null) Items.Wear("bows", 1);
                var cam = Game.cam.transform; var dir = EV.ToJS(cam.forward); var cpos = EV.ToJS(cam.position);
                var from = new Vector3(P.pos.x, P.pos.y + 1.45f, P.pos.z) + new Vector3(Mathf.Sin(P.yaw), 0, Mathf.Cos(P.yaw)) * .5f;
                var aimPt = cpos + dir * 70;
                Enemies.FireArrow(from, (aimPt - from).normalized * 62, "hero", bd != null ? bd.p : 2);
            }
            Game.After(.25f, () => { if (!P.aim) HoldBow(false); });
        }

        // ---------- update ----------
        public static void Update(float dt)
        {
            if (P.dead) { SetBase(); POSE[hipsY] = .25f; POSE[rootX] = -1.5f; POSE[torsoX] = .2f; ApplyPose(dt, 5); Place(); return; }
            P.iframe -= dt; P.hurtT -= dt; P.drawT -= dt; P.staDelay -= dt; P.coyote -= dt;
            if (P.drawn && P.drawT < 0 && P.lockE == null && !P.shield && P.atk == 0) Equip(false);
            if (P.state == "ladder") { UpdateLadder(dt); return; }
            if (P.surf) { Items.UpdateSurf(dt); Place(); SurfPose(dt); return; }
            if (P.flurryHits > 0) { Items.UpdateFlurry(dt); Place(); Animate(dt, 0, false); return; }
            var mv = MoveInput(); float mlen = mv.magnitude;
            P.shield = Inp.shield && (G.inv == null || Items.CanBlock()) && CanAct() && !P.aim && !P.swim && !P.climb && P.roll <= 0 && P.atk == 0 && !P.gliding;
            if (P.shield && !P.drawn) Equip(true); if (P.shield) P.drawT = 4;
            bool sprint = (GameInput.Held(KeyCode.LeftShift) || GameInput.Held(KeyCode.RightShift) || Inp.sprint) && mlen > .2f && !P.exhausted && !P.shield && !P.aim && P.atk == 0 && P.charge <= 0;
            if (P.lockE != null && (!P.lockE.alive || Vector3.Distance(P.lockE.pos, P.pos) > 32)) SetLock(null);

            // charge spin
            if (Inp.atk && P.atk == 0 && P.roll <= 0 && !P.aim && CanAct() && !P.swim && !P.climb && Inp.atkHeld > .32f && P.sta > 5 && !P.exhausted) P.charge += dt;
            else if (!Inp.atk && P.charge > 0) { if (P.charge > .45f && P.sta >= 20) SpinAttack(); P.charge = 0; }
            else if (!Inp.atk) P.charge = 0;

            float floor = World.GetFloor(P.pos.x, P.pos.z, P.pos.y), depth = World.SEA - floor;
            bool wasSwim = P.swim;
            P.swim = depth > 1.15f && P.pos.y < World.SEA + .2f;
            if (P.swim && !wasSwim) { Sfx.Splash(); Fx.Burst(P.pos.x, World.SEA, P.pos.z, 0xcfeeff, 14, 4, .1f); P.gliding = false; P.atk = 0; P.charge = 0; if (P.aim) AimEnd(false); }

            float speed = 5.4f;
            if (sprint) speed = 9.2f; if (P.shield) speed = 2.6f; if (P.aim) speed = 2.8f; if (P.exhausted) speed = 3.2f; if (P.charge > 0) speed = 1.6f;
            if (P.swim) speed = sprint ? 5.2f : 3.2f;
            if (G.buff != null && G.buff.type == "swift") speed *= 1.25f; if (G.inv != null && Items.HeavyWeapon() && P.atk > 0) speed *= .6f;
            var target = mv * speed;

            if (P.roll > 0)
            {
                P.roll -= dt; float k = P.roll / .46f; target = P.rollDir * (5 + k * 8); P.vel.x = target.x; P.vel.z = target.z;
            }
            else if (P.atk > 0)
            {
                var a = AtkTable()[P.atk - 1]; P.atkT += dt;
                float fwd = P.atkT < a.a1 ? 3.2f : 0;
                if (fwd > 0 && P.atkTgt != null && P.atkTgt.alive) { float d = EV.Hypot(P.atkTgt.x - P.pos.x, P.atkTgt.z - P.pos.z); fwd = EV.Clamp((d - 1.45f) / Mathf.Max(.08f, a.a1 - P.atkT), 0, 10); P.yaw = Mathf.Atan2(P.atkTgt.x - P.pos.x, P.atkTgt.z - P.pos.z); }
                P.vel.x = EV.Lerp(P.vel.x, Mathf.Sin(P.yaw) * fwd, EV.Damp(14, dt)); P.vel.z = EV.Lerp(P.vel.z, Mathf.Cos(P.yaw) * fwd, EV.Damp(14, dt));
                if (P.atkT >= a.a0 && P.atkT <= a.a1) SwordHits(a);
                if (P.atkT >= a.dur) { if (P.atkQ && P.atk < 3) { P.atk++; P.atkT = 0; P.atkQ = false; P.atkId++; Sfx.Swing(); AimAttack(); } else { P.atk = 0; P.atkQ = false; } }
            }
            else if (P.spin > 0)
            {
                P.spin -= dt; P.vel.x *= .9f; P.vel.z *= .9f;
                if (P.spin > .1f) SwordHits(new Atk { dmg = 2, arc = EV.TAU, range = G.inv != null && Items.HeavyWeapon() ? 4 : 3.3f, spin = true });
            }
            else
            {
                float acc = P.onGround || P.swim ? 13 : (P.gliding ? 2.2f : 3.2f);
                if (P.gliding) { var fw = new Vector3(Mathf.Sin(P.yaw), 0, Mathf.Cos(P.yaw)); var dir = mlen > .1f ? mv.normalized : fw; target = dir * (mlen > .1f ? 9.5f : 6.5f); }
                P.vel.x = EV.Lerp(P.vel.x, target.x, EV.Damp(acc, dt)); P.vel.z = EV.Lerp(P.vel.z, target.z, EV.Damp(acc, dt));
                float? want = null;
                if (P.aim) want = CAM.yaw + Mathf.PI;
                else if (P.lockE != null && P.lockE.alive && !P.gliding) want = Mathf.Atan2(P.lockE.x - P.pos.x, P.lockE.z - P.pos.z);
                else if (mlen > .1f) want = Mathf.Atan2(mv.x, mv.z);
                if (want.HasValue) P.yaw += EV.AngDiff(P.yaw, want.Value) * EV.Damp(P.gliding ? 4 : 14, dt);
            }

            // stamina
            float drain = 0;
            if (sprint && P.onGround && !P.swim) drain = 18; if (P.swim) drain = sprint ? 20 : (mlen > .1f ? 2.5f : 0); if (P.gliding) drain = 6.5f; if (P.charge > 0) drain = 10;
            if (P.climb) drain = mlen > .1f ? 11 : 3;
            if (drain > 0) UseSta(drain * dt);
            else if (P.staDelay <= 0 && P.onGround) { P.sta = Mathf.Min(P.maxSta, P.sta + (P.exhausted ? 26 : 38) * dt); if (P.exhausted && P.sta >= P.maxSta * .999f) P.exhausted = false; }
            if (P.gliding && (P.sta <= 0 || P.exhausted)) P.gliding = false;
            if (P.swim && P.sta <= 0) { Drown(); return; }

            // vertical
            if (P.swim) { P.vel.y = 0; P.pos.y = EV.Lerp(P.pos.y, World.SEA - .95f + Mathf.Sin(G.time0 * 2.4f) * .05f, EV.Damp(8, dt)); P.onGround = false; P.climb = false; P.gliding = false; }
            else if (P.climb) P.vel.y = 0;
            else
            {
                P.vel.y -= GRAV * dt * (P.gliding ? 0 : 1);
                if (P.gliding) P.vel.y = EV.Lerp(P.vel.y, -2.6f, EV.Damp(6, dt));
                if (P.vel.y < -42) P.vel.y = -42;
            }

            // horizontal move with slope / climb
            float nx = P.pos.x + P.vel.x * dt, nz = P.pos.z + P.vel.z * dt;
            bool climbing = false;
            if ((P.onGround || P.climb) && !P.swim && mlen > .1f && P.roll <= 0 && P.atk == 0)
            {
                var ahead = new Vector3(mv.x, 0, mv.z).normalized;
                float f0 = World.GetFloor(P.pos.x, P.pos.z, P.pos.y), f1 = World.GetFloor(P.pos.x + ahead.x * .7f, P.pos.z + ahead.z * .7f, P.pos.y + .5f);
                float rise = (f1 - f0) / .7f;
                if (rise > 1.2f)
                {
                    if (!P.exhausted && P.sta > 0)
                    {
                        climbing = true; P.climb = true; P.vel = Vector3.zero; const float cs = 2.3f;
                        P.pos.x += ahead.x * cs * dt * .55f; P.pos.z += ahead.z * cs * dt * .55f; P.pos.y = Mathf.Max(P.pos.y, World.GetFloor(P.pos.x, P.pos.z, P.pos.y + 1));
                        P.yaw += EV.AngDiff(P.yaw, Mathf.Atan2(ahead.x, ahead.z)) * .2f;
                    }
                    else { P.vel.x *= .2f; P.vel.z *= .2f; }
                }
            }
            if (!climbing)
            {
                if (P.climb) { P.climb = false; if (mlen > .1f && !P.exhausted) P.vel.y = 3; }
                P.pos.x = nx; P.pos.z = nz;
            }
            P.pos.y += P.vel.y * dt;
            World.Collide(ref P.pos, .42f, P.pos.y);
            if (G.barrierUp) { float dx = P.pos.x - World.ARENA_X, dz = P.pos.z - World.ARENA_Z, d = EV.Hypot(dx, dz); if (d < 32.5f) { P.pos.x = World.ARENA_X + dx / d * 32.5f; P.pos.z = World.ARENA_Z + dz / d * 32.5f; } }
            if (G.arenaLock) { float dx = P.pos.x - World.ARENA_X, dz = P.pos.z - World.ARENA_Z, d = EV.Hypot(dx, dz); if (d > 27) { P.pos.x = World.ARENA_X + dx / d * 27; P.pos.z = World.ARENA_Z + dz / d * 27; } }
            float lim = World.HALF - 30; { float d = EV.Hypot(P.pos.x, P.pos.z); if (d > lim) { P.pos.x *= lim / d; P.pos.z *= lim / d; } }

            float fl = World.GetFloor(P.pos.x, P.pos.z, P.pos.y);
            if (!P.swim && !P.climb)
            {
                if (P.pos.y <= fl + .02f || (P.onGround && P.pos.y - fl < .55f && P.vel.y <= 0))
                {
                    if (!P.onGround)
                    {
                        float fall = P.fallStart - fl; P.gliding = false;
                        if (P.vel.y < -24 && fall > 9) { int q = EV.Round((fall - 9) / 2.2f); if (q > 0) HurtHero(q, P.pos.x, P.pos.z, true, .1f); }
                        Sfx.Land(); if (fall > 2) Fx.Burst(P.pos.x, fl + .1f, P.pos.z, 0xd8c8a8, 6, 2.5f, .1f);
                    }
                    P.pos.y = fl; P.vel.y = 0; P.onGround = true; P.coyote = .12f; P.airT = 0;
                }
                else { if (P.onGround) P.fallStart = P.pos.y; P.onGround = false; P.airT += dt; if (P.vel.y > 0 || P.gliding) P.fallStart = P.pos.y; }
            }
            if (P.climb) P.onGround = false;
            if (P.pos.y < fl - .5f && !P.swim) P.pos.y = fl;
            P.safeT -= dt; if (P.onGround && !P.swim && P.safeT < 0 && fl > 1) { P.lastSafe = P.pos; P.safeT = 1; }
            if (P.pos.y < -30) Drown();

            Place();
            Animate(dt, mlen, sprint);
            // trail
            float bl = Props.BladeLen(swordId);
            Vector3 b0 = WorldView.JSRoot.InverseTransformPoint(J.sword.TransformPoint(new Vector3(0, .2f, 0))), b1 = WorldView.JSRoot.InverseTransformPoint(J.sword.TransformPoint(new Vector3(0, .12f + bl, 0)));
            Fx.TrailPush(b0, b1, (P.atk > 0 && P.atkT < AtkTable()[P.atk - 1].a1 + .06f) || P.spin > 0 || P.flurryHits > 0);
            Mats.SetEmission(steel, EV.Hex(0xff7a2a), P.charge > .45f ? .8f + Mathf.Sin(G.time0 * 30) * .3f : P.charge > 0 ? .3f : 0);
            // footsteps
            if (P.onGround && mlen > .2f && P.atk == 0)
            {
                P.stepT -= dt * (sprint ? 1.6f : 1);
                if (P.stepT < 0)
                {
                    Sfx.Step(); P.stepT = .32f; bool wet = World.GetFloor(P.pos.x, P.pos.z) < World.SEA + .25f; int t = World.TypeAt(P.pos.x, P.pos.z);
                    if (wet) { Sfx.Splash(); Fx.Burst(P.pos.x, World.SEA + .05f, P.pos.z, 0xd8f0ff, 6, 2.5f, .07f); }
                    else if (sprint || t == 1 || t == 2) Fx.Burst(P.pos.x - Mathf.Sin(P.yaw) * .3f, P.pos.y + .1f, P.pos.z - Mathf.Cos(P.yaw) * .3f, t == 2 ? 0xe8d8a8 : 0xc8b490, sprint ? 3 : 2, 1.2f, .14f, -.5f, 1.3f);
                }
            }
            if (P.roll > .3f && EV.Rnd() < .5f) Fx.Burst(P.pos.x, P.pos.y + .1f, P.pos.z, 0xc8b490, 1, 1.5f, .16f, -.3f);
        }
        static void Place() { hero.localPosition = P.pos; hero.localRotation = EV.Yaw(P.yaw); }

        static void Drown()
        {
            Sfx.Splash(); HurtHero(4, P.pos.x, P.pos.z, true, .1f);
            if (!P.dead) { P.pos = P.lastSafe; P.vel = Vector3.zero; P.sta = P.maxSta; P.exhausted = false; P.swim = false; Hud.Toast("Swept back to shore"); }
        }
        static void SpinAttack() { UseSta(22); P.spin = .5f; P.atkId++; Sfx.Spin(); P.iframe = .2f; Fx.SpinFx(); }
        static void SwordHits(Atk a)
        {
            float fx = Mathf.Sin(P.yaw), fz = Mathf.Cos(P.yaw);
            float pw = G.inv != null ? Items.WeaponPower() : 1;
            foreach (var e in Enemies.ENEMIES.ToArray())
            {
                if (!e.alive || e.hitBy == P.atkId) continue;
                float dx = e.x - P.pos.x, dz = e.z - P.pos.z, d = EV.Hypot(dx, dz);
                if (d > a.range + e.r || Mathf.Abs(e.y + e.h * .5f - (P.pos.y + 1)) > e.h + 1.2f) continue;
                if (!a.spin && Mathf.Abs(EV.AngDiff(P.yaw, Mathf.Atan2(dx, dz))) > a.arc / 2 + .3f) continue;
                e.hitBy = P.atkId; Enemies.HitEnemy(e, a.dmg * pw, dx / (d > 0 ? d : 1), dz / (d > 0 ? d : 1), "sword");
                if (G.inv != null && P.woreId != P.atkId) { P.woreId = P.atkId; Items.Wear("weapons", 1); }
            }
            foreach (var h in Enemies.HITTABLES.ToArray())
            {
                if (h.dead || h.hitBy == P.atkId) continue; float dx = h.x - P.pos.x, dz = h.z - P.pos.z, d = EV.Hypot(dx, dz);
                if (d > a.range + h.r || Mathf.Abs(h.y - (P.pos.y + 1)) > 2.2f) continue;
                if (!a.spin && Mathf.Abs(EV.AngDiff(P.yaw, Mathf.Atan2(dx, dz))) > a.arc / 2 + .3f) continue;
                h.hitBy = P.atkId; h.onHit(a.dmg * pw, "sword");
                if (G.inv != null && P.woreId != P.atkId) { P.woreId = P.atkId; Items.Wear("weapons", 1); }
            }
            var guard = new Vector3(P.pos.x + fx, P.pos.y + 1.2f, P.pos.z + fz);
            foreach (var pr in Enemies.PROJ) if (pr.owner == "enemy" && pr.reflectable && Vector3.Distance(pr.pos, guard) < 1.8f) Enemies.ReflectProj(pr);
            if (P.onGround)
            {
                int c = WorldView.CutGrass(P.pos.x + fx * 1.2f, P.pos.z + fz * 1.2f, a.range, P.yaw, a.arc, G.time0);
                if (c > 2 && EV.Rnd() < .04f * c) Enemies.DropPickup(P.pos.x + fx * 1.8f, P.pos.y + .5f, P.pos.z + fz * 1.8f, EV.Rnd() < .7f ? "gem" : "heart", 1);
            }
        }

        // ---------- ladder (towers) ----------
        public static void StartLadder(Tower t)
        {
            P.state = "ladder"; P.ladderT = t; P.ladderK = 0; P.gliding = false; P.atk = 0; if (P.aim) AimEnd(false); Equip(false);
            P.yaw = Mathf.PI; P.vel = Vector3.zero;
        }
        static void UpdateLadder(float dt)
        {
            var t = P.ladderT; P.ladderK += dt / Mathf.Max(3, (t.top - t.y0) / 9);
            float k = Mathf.Min(1, P.ladderK);
            if (k < .92f) { P.pos = new Vector3(t.x, EV.Lerp(t.y0 + .3f, t.top - 1, k / .92f), t.z + 3.75f); P.yaw = Mathf.PI; }
            else { float kk = (k - .92f) / .08f; P.pos = new Vector3(t.x, EV.Lerp(t.top - 1, t.top, kk), t.z + EV.Lerp(3.75f, 2.2f, kk)); }
            Place();
            SetBase(); float w = P.ladderK * 22;
            POSE[armRX] = -2.6f + Mathf.Sin(w) * .35f; POSE[armLX] = -2.6f - Mathf.Sin(w) * .35f; POSE[armRZ] = -.15f; POSE[armLZ] = .15f; POSE[foreRX] = -.5f; POSE[foreLX] = -.5f;
            POSE[legRX] = -.6f + Mathf.Sin(w) * .5f; POSE[legLX] = -.6f - Mathf.Sin(w) * .5f; POSE[shinRX] = .9f; POSE[shinLX] = .9f; POSE[torsoX] = .12f;
            ApplyPose(dt);
            if (k >= 1) { P.state = "ground"; P.onGround = true; P.vel = Vector3.zero; P.pos.y = t.top; P.fallStart = t.top; t.onTop?.Invoke(); }
        }

        // ---------- one-shot gestures (pick up, eat, dance, open) ----------
        static string oneShot; static float oneShotT, oneShotDur;
        public static void OneShot(string name, float dur) { oneShot = name; oneShotT = 0; oneShotDur = dur; }
        static void SurfPose(float dt)
        {
            SetBase(); POSE[hipsY] = .78f; POSE[legRX] = -.5f; POSE[legLX] = .4f; POSE[shinRX] = .6f; POSE[shinLX] = .3f; POSE[armRZ] = -.9f; POSE[armLZ] = .9f; POSE[torsoY] = -.5f;
            ApplyPose(dt); J.root.localPosition = new Vector3(0, .12f, 0);
        }

        static void Animate(float dt, float mlen, bool sprint)
        {
            SetBase();
            float hs = EV.Hypot(P.vel.x, P.vel.z);
            J.glider.gameObject.SetActive(P.gliding);
            if (P.swim)
            {
                P.phase += dt * (3 + hs);
                POSE[hipsY] = .55f; POSE[hipsX] = 1.15f; POSE[torsoX] = -.25f; POSE[headX] = -.9f;
                POSE[armRX] = -2.2f + Mathf.Sin(P.phase) * 1.3f; POSE[armLX] = -2.2f - Mathf.Sin(P.phase) * 1.3f; POSE[armRZ] = -.5f; POSE[armLZ] = .5f;
                POSE[legRX] = Mathf.Sin(P.phase * 1.6f) * .5f; POSE[legLX] = -Mathf.Sin(P.phase * 1.6f) * .5f;
            }
            else if (P.climb)
            {
                P.phase += dt * (mlen > .1f ? 7 : 1);
                POSE[torsoX] = .35f; POSE[armRX] = -2.6f + Mathf.Sin(P.phase) * .5f; POSE[armLX] = -2.6f - Mathf.Sin(P.phase) * .5f; POSE[foreRX] = -.6f; POSE[foreLX] = -.6f;
                POSE[legRX] = -.7f + Mathf.Sin(P.phase) * .5f; POSE[legLX] = -.7f - Mathf.Sin(P.phase) * .5f; POSE[shinRX] = 1; POSE[shinLX] = 1;
            }
            else if (P.gliding)
            {
                POSE[armRX] = -2.95f; POSE[armLX] = -2.95f; POSE[armRZ] = .15f; POSE[armLZ] = -.15f; POSE[legRX] = .35f + Mathf.Sin(G.time0 * 5) * .15f; POSE[legLX] = .25f - Mathf.Sin(G.time0 * 5) * .15f; POSE[shinRX] = .5f; POSE[shinLX] = .6f; POSE[torsoX] = .1f;
                Rig.Rot(J.glider, 0, 0, Mathf.Sin(G.time0 * 2) * .05f);
            }
            else if (P.roll > 0)
            {
                float k = 1 - P.roll / .46f;
                POSE[rootX] = k * EV.TAU; POSE[hipsY] = .55f + Mathf.Abs(Mathf.Sin(k * Mathf.PI)) * -.15f; POSE[torsoX] = .9f; POSE[legRX] = -1.6f; POSE[legLX] = -1.6f; POSE[shinRX] = 2; POSE[shinLX] = 2; POSE[armRX] = -1; POSE[armLX] = -1; POSE[headX] = .5f;
            }
            else if (!P.onGround)
            {
                POSE[legRX] = -.6f; POSE[shinRX] = .9f; POSE[legLX] = .2f; POSE[shinLX] = .4f; POSE[armRX] = -.6f; POSE[armLX] = -.6f; POSE[armRZ] = -.6f; POSE[armLZ] = .6f;
                if (P.vel.y < -6) { POSE[armRZ] = -1.2f; POSE[armLZ] = 1.2f; POSE[legLX] = -.3f; }
            }
            else
            {
                float k = EV.Clamp(hs / 9, 0, 1); P.phase += dt * (4 + hs * 1.55f);
                float s = Mathf.Sin(P.phase), c = Mathf.Cos(P.phase);
                if (hs > .4f)
                {
                    POSE[legRX] = s * (.5f + k * .55f); POSE[legLX] = -s * (.5f + k * .55f); POSE[shinRX] = Mathf.Max(0, -c) * (.6f + k * .7f) + .1f; POSE[shinLX] = Mathf.Max(0, c) * (.6f + k * .7f) + .1f;
                    POSE[armRX] = -s * (.4f + k * .6f); POSE[armLX] = s * (.4f + k * .6f); POSE[foreRX] = -.4f - k * .6f; POSE[foreLX] = -.4f - k * .6f;
                    POSE[hipsY] = .92f - Mathf.Abs(c) * .06f * (1 + k); POSE[torsoX] = .08f + k * .22f; POSE[torsoY] = s * .12f; POSE[hipsZ] = c * .04f;
                }
                else
                {
                    float b = Mathf.Sin(G.time0 * 2.2f); POSE[torsoX] = b * .02f; POSE[hipsY] = .92f + b * .006f; POSE[armRZ] = -.15f - b * .02f; POSE[armLZ] = .15f + b * .02f; POSE[foreRX] = -.15f; POSE[foreLX] = -.15f;
                    if (oneShot != null) OneShotPose();
                }
            }
            if (P.drawn)
            {
                POSE[blade] = 2.1f;
                if (P.atk > 0)
                {
                    var a = AtkTable()[P.atk - 1]; float t = P.atkT;
                    float ph = t < a.a0 ? 0 : t < a.a1 ? (t - a.a0) / (a.a1 - a.a0) : 1;
                    var keys = new HashSet<string>(a.k0.Keys); keys.UnionWith(a.k1.Keys);
                    foreach (var kk in keys) { a.k0.TryGetValue(kk, out var v0); a.k1.TryGetValue(kk, out var v1); POSE[JI[kk]] = t < a.a0 ? v0 : EV.Lerp(v0, v1, Mathf.Pow(ph, .6f)); }
                    POSE[legRX] = -.4f; POSE[legLX] = .3f; POSE[shinRX] = .3f; POSE[hipsY] = .86f; POSE[armLX] = -.4f; POSE[armLZ] = .5f;
                }
                else if (P.spin > 0) { float k = 1 - P.spin / .5f; POSE[rootY] = -k * EV.TAU * 1.05f; POSE[armRX] = -1.45f; POSE[armRY] = -1.45f; POSE[blade] = 1.55f; POSE[hipsY] = .8f; POSE[legRX] = -.5f; POSE[legLX] = .4f; }
                else if (P.charge > 0) { POSE[armRX] = -.9f; POSE[armRY] = -1.7f; POSE[blade] = 1.6f; POSE[torsoY] = -.6f; POSE[hipsY] = .8f; POSE[legRX] = -.5f; POSE[legLX] = .5f; POSE[shinRX] = .5f; }
                else if (P.shield) { POSE[armLX] = -1.45f; POSE[armLY] = -1.15f; POSE[foreLX] = -.2f; POSE[armRX] = -.5f; POSE[armRZ] = -.4f; POSE[torsoX] = .12f; POSE[hipsY] = .84f; POSE[legRX] = -.35f; POSE[legLX] = .25f; POSE[shinRX] = .45f; }
                else if (!P.swim && !P.climb && !P.gliding) { POSE[armRX] = Mathf.Min(POSE[armRX], -.25f); POSE[foreRX] = -.6f; }
            }
            if (P.aim)
            {
                POSE[armLX] = -1.52f; POSE[armLY] = 0; POSE[foreLX] = 0; POSE[armRX] = -1.5f; POSE[armRY] = -.35f; POSE[foreRX] = -.2f - Mathf.Min(1, P.aimT * 3) * 1.6f; POSE[torsoY] = -.4f; POSE[headY] = .35f;
                POSE[torsoX] = -EV.Clamp(CAM.pitch, -.6f, .9f) * .5f;
            }
            if (P.hurtT > 0) { POSE[torsoX] = -.35f; POSE[headX] = -.3f; }
            Rig.Rot(J.scarfTail, .3f + Mathf.Min(1.2f, hs * .1f + Mathf.Max(0, -P.vel.y) * .04f) + Mathf.Sin(G.time0 * 9) * .08f, 0, 0);
            ApplyPose(dt, P.atk > 0 || P.spin > 0 ? 30 : 14);
            bool blink = P.iframe > 0 && P.hurtT > -.55f && P.roll <= 0 && P.spin <= 0 && !P.dead;
            J.root.gameObject.SetActive(!blink || Mathf.FloorToInt(G.time0 * 18) % 2 == 0);
        }
        static void OneShotPose()
        {
            oneShotT += Time.deltaTime; if (oneShotT > oneShotDur) { oneShot = null; return; }
            float k = Mathf.Sin(Mathf.Clamp01(oneShotT / oneShotDur) * Mathf.PI);
            switch (oneShot)
            {
                case "PickUp": case "Interact": POSE[hipsY] = .92f - .3f * k; POSE[torsoX] = .7f * k; POSE[armRX] = -1.1f * k; POSE[legRX] = -.6f * k; POSE[shinRX] = .9f * k; POSE[legLX] = -.6f * k; POSE[shinLX] = .9f * k; break;
                case "Eat": POSE[armRX] = -2.2f * k; POSE[foreRX] = -1.6f * k; POSE[headX] = .2f * k; break;
                case "Dance": { float w = oneShotT * 9; POSE[armRX] = -2.6f + Mathf.Sin(w) * .4f; POSE[armLX] = -2.6f - Mathf.Sin(w) * .4f; POSE[rootY] = oneShotT * 3; POSE[hipsZ] = Mathf.Sin(w) * .1f; POSE[legRX] = Mathf.Sin(w) * .4f; } break;
            }
        }

        // ---------- lock-on ----------
        public static void SetLock(Enemy e) => P.lockE = e;
        public static void ToggleLock()
        {
            if (P.lockE != null) { SetLock(null); return; }
            Enemy best = null; float bs = 1e9f; var fw = EV.ToJS(Game.cam.transform.forward);
            foreach (var e in Enemies.ENEMIES)
            {
                if (!e.alive || !e.visible) continue; float d = EV.Hypot(e.x - P.pos.x, e.z - P.pos.z); if (d > 26) continue;
                float ang = Mathf.Abs(EV.AngDiff(Mathf.Atan2(fw.x, fw.z), Mathf.Atan2(e.x - P.pos.x, e.z - P.pos.z))); float sc = d + ang * 12; if (sc < bs) { bs = sc; best = e; }
            }
            if (best != null) { SetLock(best); Sfx.UI(); }
        }

        // ---------- camera ----------
        public static float sens = 1; public static bool invertY;
        public static void UpdateCamera(float dt, Camera camera)
        {
            float s = .0024f * sens;
            CAM.yaw -= Inp.camDX * s; CAM.pitch += Inp.camDY * s * (invertY ? -1 : 1) * .9f; Inp.camDX = Inp.camDY = 0;
            if (GameInput.Held(KeyCode.LeftArrow)) CAM.yaw += dt * 2.2f; if (GameInput.Held(KeyCode.RightArrow)) CAM.yaw -= dt * 2.2f;
            if (GameInput.Held(KeyCode.UpArrow)) CAM.pitch -= dt * 1.4f; if (GameInput.Held(KeyCode.DownArrow)) CAM.pitch += dt * 1.4f;
            CAM.pitch = EV.Clamp(CAM.pitch, -.55f, 1.25f);
            if (Inp.wheel != 0) { CAM.d = EV.Clamp(CAM.d + Inp.wheel * .8f, 3.5f, 13); Inp.wheel = 0; }
            if (G.cine && CAM.cineCam != null) { CAM.cineCam(dt); return; }
            if (P.lockE != null && P.lockE.alive && !P.aim)
            {
                float want = Mathf.Atan2(P.pos.x - P.lockE.x, P.pos.z - P.lockE.z);
                CAM.yaw += EV.AngDiff(CAM.yaw, want) * EV.Damp(5, dt); CAM.pitch = EV.Lerp(CAM.pitch, .3f, EV.Damp(3, dt));
            }
            CAM.aimK = EV.Lerp(CAM.aimK, P.aim ? 1 : 0, EV.Damp(12, dt));
            float dist = EV.Lerp(CAM.d + (P.gliding ? 2 : 0), 2.4f, CAM.aimK);
            var tgt = new Vector3(P.pos.x, P.pos.y + 1.55f - (P.swim ? .4f : 0), P.pos.z);
            float rx = Mathf.Cos(CAM.yaw), rz = -Mathf.Sin(CAM.yaw);
            tgt.x += rx * .75f * CAM.aimK; tgt.z += rz * .75f * CAM.aimK; tgt.y += .15f * CAM.aimK;
            float kxz = EV.Damp(P.state == "ladder" ? 8 : 14, dt), ky = EV.Damp(P.state == "ladder" ? 6 : P.onGround ? 9 : 5, dt);
            CAM.tgt.x += (tgt.x - CAM.tgt.x) * kxz; CAM.tgt.z += (tgt.z - CAM.tgt.z) * kxz; CAM.tgt.y += (tgt.y - CAM.tgt.y) * ky;
            var off = new Vector3(Mathf.Sin(CAM.yaw) * Mathf.Cos(CAM.pitch), Mathf.Sin(CAM.pitch), Mathf.Cos(CAM.yaw) * Mathf.Cos(CAM.pitch));
            float dd = dist;
            for (int i = 1; i <= 10; i++) { float k = i / 10f; var p = CAM.tgt + off * dist * k; if (World.GroundH(p.x, p.z) + .45f > p.y) { dd = Mathf.Max(1.2f, dist * (k - .1f)); break; } }
            CAM.dist = dd < CAM.dist ? dd : EV.Lerp(CAM.dist, dd, EV.Damp(4, dt));
            var cp = CAM.tgt + off * CAM.dist;
            float gy = World.GroundH(cp.x, cp.z) + .4f; if (cp.y < gy) cp.y = gy;
            if (CAM.shake > 0) { CAM.shake = Mathf.Max(0, CAM.shake - dt * 1.8f); float sh = CAM.shake * CAM.shake * .5f; cp.x += EV.Rand(-sh, sh); cp.y += EV.Rand(-sh, sh); }
            SetCam(camera, cp, CAM.tgt);
            float fov = EV.Lerp(60, 44, CAM.aimK) + (EV.Hypot(P.vel.x, P.vel.z) > 8.5f ? 4 : 0);
            CAM.fov = EV.Lerp(CAM.fov, fov, EV.Damp(6, dt)); camera.fieldOfView = CAM.fov;
        }
        public static void SetCam(Camera camera, Vector3 posJS, Vector3 lookJS)
        {
            camera.transform.position = EV.ToWorld(posJS);
            var dir = EV.ToWorld(lookJS) - camera.transform.position;
            if (dir.sqrMagnitude > 1e-6f) camera.transform.rotation = Quaternion.LookRotation(dir, Vector3.up);
        }
    }
}
