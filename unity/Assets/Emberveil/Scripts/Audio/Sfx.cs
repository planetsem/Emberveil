// SOUND: the browser build's synthesised effects, pre-rendered into AudioClips at startup,
// birds/crickets ambience, rain and wind beds, and the streamed soundtrack with crossfades.
using System.Collections.Generic;
using UnityEngine;

namespace Emberveil
{
    public static class Sfx
    {
        const int SR = 44100;
        static AudioSource src, rainSrc, windSrc;
        static readonly Dictionary<string, AudioClip[]> clips = new Dictionary<string, AudioClip[]>();
        public static float sfxVol = .8f, musicVol = .55f;

        // --- offline synth ---
        class Buf { public float[] d; public Buf(float sec) { d = new float[Mathf.CeilToInt(sec * SR) + 1]; } }
        static System.Random R = new System.Random(7);
        static void Tone(Buf b, float f, float dur = .2f, string type = "sine", float v = .2f, float when = 0, float slide = 0)
        {
            int s0 = (int)(when * SR), n = (int)((dur + .05f) * SR); double ph = 0;
            for (int i = 0; i < n && s0 + i < b.d.Length; i++)
            {
                float t = i / (float)SR;
                float fr = slide > 0 ? f * Mathf.Pow(Mathf.Max(20 / f, slide), Mathf.Min(1, t / dur)) : f;
                ph += fr / SR; float p = (float)(ph % 1.0);
                float w = type == "sine" ? Mathf.Sin(p * EV.TAU) : type == "square" ? (p < .5f ? 1 : -1) : type == "sawtooth" ? p * 2 - 1 : (p < .5f ? p * 4 - 1 : 3 - p * 4);
                float env = t < .008f ? t / .008f * v : v * Mathf.Pow(.0005f / v, Mathf.Min(1, (t - .008f) / Mathf.Max(.01f, dur - .008f)));
                if (t > dur) env *= Mathf.Max(0, 1 - (t - dur) / .05f);
                b.d[s0 + i] += w * env;
            }
        }
        // RBJ biquad, frequency sweeping exponentially from fc to fEnd
        static void Noise(Buf b, float dur = .15f, float v = .2f, float fc = 1200, float q = 1, string type = "bandpass", float when = 0, float fEnd = 0)
        {
            int s0 = (int)(when * SR), n = (int)(dur * SR); float x1 = 0, x2 = 0, y1 = 0, y2 = 0;
            for (int i = 0; i < n && s0 + i < b.d.Length; i++)
            {
                float t = i / (float)SR, f = fEnd > 0 ? fc * Mathf.Pow(fEnd / fc, t / dur) : fc;
                float w0 = EV.TAU * Mathf.Min(f, SR * .45f) / SR, cs = Mathf.Cos(w0), al = Mathf.Sin(w0) / (2 * q);
                float b0, b1, b2, a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
                if (type == "lowpass") { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2; }
                else if (type == "highpass") { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; }
                else { b0 = al; b1 = 0; b2 = -al; }
                float x = (float)(R.NextDouble() * 2 - 1);
                float y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y;
                float env = v * Mathf.Pow(.0005f / v, t / dur);
                b.d[s0 + i] += y * env;
            }
        }
        static AudioClip Make(string name, float len, System.Action<Buf> f)
        {
            var b = new Buf(len); f(b);
            float pk = 0; foreach (var s in b.d) pk = Mathf.Max(pk, Mathf.Abs(s)); if (pk > .98f) for (int i = 0; i < b.d.Length; i++) b.d[i] *= .98f / pk;
            var c = AudioClip.Create(name, b.d.Length, 1, SR, false); c.SetData(b.d, 0); return c;
        }
        static void Def(string name, float len, System.Action<Buf> f, int variants = 1)
        {
            var a = new AudioClip[variants]; for (int i = 0; i < variants; i++) a[i] = Make(name + i, len, f); clips[name] = a;
        }
        static float Rf(float a, float b) => a + (float)R.NextDouble() * (b - a);

        public static void Init(GameObject host)
        {
            src = host.AddComponent<AudioSource>(); src.playOnAwake = false; src.spatialBlend = 0;
            Def("swing", .3f, b => Noise(b, .16f, .22f, 900, 1.2f, "bandpass", 0, 3200), 3);
            Def("spin", .5f, b => { Noise(b, .4f, .3f, 500, 1, "bandpass", 0, 4000); Tone(b, 300, .35f, "sawtooth", .05f, 0, 2.2f); });
            Def("hit", .25f, b => { Noise(b, .08f, .45f, 2400, .8f); Tone(b, 140, .12f, "square", .12f, 0, .5f); }, 2);
            Def("hurt", .35f, b => { Tone(b, 220, .25f, "sawtooth", .16f, 0, .45f); Noise(b, .12f, .3f, 600); });
            Def("block", .2f, b => { Tone(b, 900, .12f, "square", .08f); Noise(b, .06f, .3f, 4000, 2); });
            Def("parry", .4f, b => { float[] f = { 1200, 1800, 2400 }; for (int i = 0; i < 3; i++) Tone(b, f[i], .25f, "triangle", .12f, i * .03f); });
            Def("step", .08f, b => Noise(b, .05f, .05f, 500 + Rf(0, 300), 1.5f), 4);
            Def("jump", .12f, b => Noise(b, .08f, .08f, 700));
            Def("land", .14f, b => Noise(b, .1f, .14f, 300));
            Def("roll", .3f, b => Noise(b, .25f, .12f, 400, 1, "lowpass"));
            Def("glide", .35f, b => Noise(b, .3f, .12f, 1500, .7f, "highpass"));
            Def("gem", .32f, b => { Tone(b, 1568, .14f, "triangle", .12f); Tone(b, 2093, .2f, "triangle", .1f, .06f); });
            Def("heart", .32f, b => { Tone(b, 880, .12f, "sine", .14f); Tone(b, 1320, .2f, "sine", .12f, .08f); });
            Def("bow", .15f, b => { Noise(b, .07f, .15f, 3000, 2); Tone(b, 160, .08f, "triangle", .1f, 0, .6f); });
            Def("draw", .4f, b => Tone(b, 120, .3f, "triangle", .04f, 0, 1.6f));
            Def("thunk", .1f, b => Noise(b, .06f, .25f, 700));
            Def("alert", .25f, b => { Tone(b, 660, .09f, "square", .07f); Tone(b, 990, .12f, "square", .07f, .08f); });
            Def("die", .5f, b => { Noise(b, .4f, .25f, 800, 1, "lowpass", 0, 120); Tone(b, 200, .4f, "triangle", .1f, 0, .3f); });
            Def("chest", .7f, b => { float[] f = { 523, 659, 784, 1047 }; for (int i = 0; i < 4; i++) Tone(b, f[i], .35f, "triangle", .13f, i * .09f); });
            Def("get", 2.4f, b => { float[] f = { 392, 523, 659, 784, 1047, 1319 }; for (int i = 0; i < 6; i++) Tone(b, f[i], .6f, "triangle", .12f, i * .1f); foreach (var x in new float[] { 523, 659, 784 }) Tone(b, x, 1.6f, "sine", .06f, .62f); });
            Def("open", .3f, b => Tone(b, 300, .2f, "triangle", .1f, 0, 1.5f));
            Def("talk", .08f, b => Tone(b, 520 + Rf(0, 200), .05f, "triangle", .05f), 4);
            Def("ui", .1f, b => Tone(b, 700, .06f, "triangle", .07f));
            Def("shrine", 2.1f, b => { float[] f = { 262, 330, 392, 523, 392, 523, 659, 784 }; for (int i = 0; i < 8; i++) Tone(b, f[i], .9f, "sine", .08f, i * .14f); });
            Def("reveal", 1.9f, b => { float[] f = { 523, 784, 1047, 1568 }; for (int i = 0; i < 4; i++) Tone(b, f[i], 1.2f, "sine", .08f, i * .18f); });
            Def("boom", .9f, b => { Noise(b, .8f, .5f, 200, .8f, "lowpass", 0, 40); Tone(b, 60, .7f, "sine", .3f, 0, .4f); });
            Def("crystal", .7f, b => { Tone(b, 1760, .5f, "sine", .1f); Tone(b, 2637, .6f, "sine", .06f, .05f); });
            Def("splash", .4f, b => Noise(b, .35f, .2f, 1000, .6f, "lowpass", 0, 300));
            Def("crate", .2f, b => { Noise(b, .15f, .35f, 900, .6f); Tone(b, 180, .1f, "square", .06f, 0, .6f); });
            Def("ring", .5f, b => { Tone(b, 1046, .3f, "sine", .1f); Tone(b, 1568, .4f, "sine", .08f, .07f); });
            Def("break", .4f, b => { Noise(b, .15f, .35f, 900, .6f); Tone(b, 1400, .25f, "square", .06f, 0, .3f); });
            Def("flurry", .7f, b => Tone(b, 500, .6f, "sine", .08f, 0, 2));
            Def("bird", .7f, b => { float f = Rf(2400, 3800); int n = 2 + R.Next(4); for (int i = 0; i < n; i++) Tone(b, f * (1 + (i % 2) * .12f), .09f, "sine", .025f, i * .11f, 1.25f); }, 4);
            Def("cricket", .5f, b => { for (int i = 0; i < 6; i++) Noise(b, .03f, .02f, 4800, 8, "bandpass", i * .07f); }, 2);

            // loops: rain (filtered noise) and wind
            rainSrc = host.AddComponent<AudioSource>(); rainSrc.loop = true; rainSrc.volume = 0;
            rainSrc.clip = Make("rain", 2, b => { float l = 0; for (int i = 0; i < b.d.Length; i++) { l = l * .7f + (float)(R.NextDouble() * 2 - 1) * .3f; b.d[i] = l * .6f; } }); rainSrc.Play();
            windSrc = host.AddComponent<AudioSource>(); windSrc.loop = true; windSrc.volume = 0;
            windSrc.clip = Make("wind", 3, b => { float l = 0; for (int i = 0; i < b.d.Length; i++) { l = l * .985f + (float)(R.NextDouble() * 2 - 1) * .015f; b.d[i] = l * 6; } }); windSrc.Play();

            music = new[] { host.AddComponent<AudioSource>(), host.AddComponent<AudioSource>() };
            foreach (var m in music) { m.loop = true; m.volume = 0; m.playOnAwake = false; }
        }

        public static void Play(string name, float vol = 1)
        {
            if (src == null || !clips.TryGetValue(name, out var a)) return;
            src.PlayOneShot(a[Random.Range(0, a.Length)], sfxVol * vol);
        }
        public static void Swing() => Play("swing"); public static void Spin() => Play("spin"); public static void Hit() => Play("hit"); public static void Hurt() => Play("hurt");
        public static void Block() => Play("block"); public static void Parry() => Play("parry"); public static void Step() => Play("step"); public static void Jump() => Play("jump");
        public static void Land() => Play("land"); public static void Roll() => Play("roll"); public static void Glide() => Play("glide"); public static void Gem() => Play("gem");
        public static void Heart() => Play("heart"); public static void Bow() => Play("bow"); public static void Draw() => Play("draw"); public static void Thunk() => Play("thunk");
        public static void Alert() => Play("alert"); public static void Die() => Play("die"); public static void Chest() => Play("chest"); public static void Get() => Play("get");
        public static void Open() => Play("open"); public static void Talk() => Play("talk"); public static void UI() => Play("ui"); public static void ShrineS() => Play("shrine");
        public static void Reveal() => Play("reveal"); public static void Boom() => Play("boom"); public static void CrystalS() => Play("crystal"); public static void Splash() => Play("splash");
        public static void Crate() => Play("crate"); public static void Ring() => Play("ring");

        static float ambT = 2;
        public static void Ambience(float dt, float dayK, float rain, bool active, float heroY, bool gliding)
        {
            if (rainSrc != null) rainSrc.volume = active ? rain * .35f * sfxVol : 0;
            if (windSrc != null) windSrc.volume = active ? (EV.Clamp((heroY - 25) / 60, 0, 1) * .2f + (gliding ? .15f : 0) + .03f) * sfxVol : 0;
            if (!active) return; ambT -= dt; if (ambT > 0) return;
            if (rain > .5f) { ambT = 3; return; }
            if (dayK > .5f) { Play("bird"); ambT = EV.Rand(2.5f, 7); } else { Play("cricket"); ambT = EV.Rand(.8f, 2.2f); }
        }

        // --- music: Resources/Music/*.mp3, crossfaded ---
        static AudioSource[] music; static string cur; static int curSrc; static readonly Dictionary<string, AudioClip> tracks = new Dictionary<string, AudioClip>();
        static readonly Dictionary<string, float> pos = new Dictionary<string, float>();
        public static void Music(float dt, string want)
        {
            if (music == null) return;
            if (want != cur)
            {
                if (!tracks.TryGetValue(want, out var clip)) { clip = Resources.Load<AudioClip>("Music/" + want); tracks[want] = clip; }
                if (clip != null)
                {
                    if (cur != null && music[curSrc].clip != null) pos[cur] = music[curSrc].time;
                    curSrc = 1 - curSrc; var s = music[curSrc]; s.clip = clip;
                    s.time = want == "combat" || want == "boss" ? 0 : (pos.TryGetValue(want, out var p) ? p % clip.length : 0);
                    s.volume = 0; s.Play(); cur = want;
                }
            }
            bool fast = cur == "combat" || cur == "boss";
            for (int i = 0; i < 2; i++)
            {
                var s = music[i]; bool on = i == curSrc && cur != null; float target = on ? (fast ? .6f : .5f) * musicVol : 0;
                float rate = on ? (fast ? 3 : .7f) : (fast ? 2.5f : .6f);
                s.volume = EV.Lerp(s.volume, target, EV.Damp(rate, dt));
                if (!on && s.volume < .005f && s.isPlaying) s.Stop();
            }
        }
    }
}
