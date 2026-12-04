// BOOT: starts the game in any scene. If the scene has no Game object yet, one is created after the scene loads,
// so pressing Play in an empty scene (or the one made by Emberveil > Setup Project) is enough.
using UnityEngine;

namespace Emberveil
{
    public class Boot : MonoBehaviour
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void AutoStart()
        {
            if (Object.FindObjectOfType<Game>() != null || Object.FindObjectOfType<Boot>() != null) return;
            new GameObject("Emberveil").AddComponent<Boot>();
        }
        void Start()
        {
            Application.targetFrameRate = 60; QualitySettings.vSyncCount = 1;
            // the world builds its own sun; switch off the default scene light so it does not light everything twice
            foreach (var l in Object.FindObjectsOfType<Light>()) if (l.type == LightType.Directional) l.gameObject.SetActive(false);
            Game.ResetState();
            var g = GetComponent<Game>(); if (g == null) g = gameObject.AddComponent<Game>();
            g.Boot();
        }
    }
}
