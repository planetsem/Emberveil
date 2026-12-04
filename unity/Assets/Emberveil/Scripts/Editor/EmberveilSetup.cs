// EDITOR SETUP: menu "Emberveil > Setup Project". Creates the material templates in Resources/EVMats (so the
// shaders are included in player builds), the scene Assets/Emberveil/Emberveil.unity and adds it to Build Settings.
// Runs once by itself the first time the project is opened.
#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;

namespace Emberveil.EditorTools
{
    [InitializeOnLoad]
    public static class EmberveilSetup
    {
        const string SCENE = "Assets/Emberveil/Emberveil.unity", MATS = "Assets/Resources/EVMats";
        static EmberveilSetup() { EditorApplication.delayCall += () => { if (!File.Exists(SCENE)) Setup(); }; }

        [MenuItem("Emberveil/Setup Project")]
        public static void Setup()
        {
            Directory.CreateDirectory(MATS);
            bool urp = GraphicsSettings.renderPipelineAsset != null;
            // these assets also keep the shader variants the game switches on at runtime (instancing, emission,
            // transparency) from being stripped out of player builds
            Mat("LitBuiltin", "Standard", m => { m.SetFloat("_Glossiness", .15f); m.enableInstancing = true; });
            Mat("LitBuiltinEmissive", "Standard", m => { m.EnableKeyword("_EMISSION"); m.SetColor("_EmissionColor", Color.black); });
            Mat("LitBuiltinTransparent", "Standard", m => { m.SetFloat("_Mode", 3); m.SetOverrideTag("RenderType", "Transparent"); m.SetInt("_SrcBlend", (int)BlendMode.One); m.SetInt("_DstBlend", (int)BlendMode.OneMinusSrcAlpha); m.SetInt("_ZWrite", 0); m.EnableKeyword("_ALPHAPREMULTIPLY_ON"); m.renderQueue = 3000; });
            Mat("UnlitBuiltin", "Unlit/Color", null);
            Mat("Sprite", "Sprites/Default", null);
            Mat("Sky", "Skybox/Procedural", null);
            if (urp)
            {
                Mat("Lit", "Universal Render Pipeline/Lit", m => { m.SetFloat("_Smoothness", .15f); m.enableInstancing = true; });
                Mat("LitEmissive", "Universal Render Pipeline/Lit", m => { m.EnableKeyword("_EMISSION"); m.SetColor("_EmissionColor", Color.black); });
                Mat("LitTransparent", "Universal Render Pipeline/Lit", m => { m.SetFloat("_Surface", 1); m.SetFloat("_Blend", 0); m.SetInt("_SrcBlend", (int)BlendMode.SrcAlpha); m.SetInt("_DstBlend", (int)BlendMode.OneMinusSrcAlpha); m.SetInt("_ZWrite", 0); m.EnableKeyword("_SURFACE_TYPE_TRANSPARENT"); m.renderQueue = 3000; });
                Mat("Unlit", "Universal Render Pipeline/Unlit", null);
            }
            AssetDatabase.SaveAssets();

            if (!File.Exists(SCENE))
            {
                var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
                var cam = new GameObject("Main Camera"); cam.tag = "MainCamera"; var c = cam.AddComponent<Camera>(); c.nearClipPlane = .1f; c.farClipPlane = 2500; cam.AddComponent<AudioListener>();
                new GameObject("Emberveil").AddComponent<Boot>();
                EditorSceneManager.SaveScene(scene, SCENE);
            }
            var list = new System.Collections.Generic.List<EditorBuildSettingsScene>(EditorBuildSettings.scenes);
            if (!list.Exists(s => s.path == SCENE)) { list.Insert(0, new EditorBuildSettingsScene(SCENE, true)); EditorBuildSettings.scenes = list.ToArray(); }
            PlayerSettings.colorSpace = ColorSpace.Linear;
            QualitySettings.shadowDistance = 110;
            EditorSceneManager.OpenScene(SCENE);
            Debug.Log("Emberveil: project set up. Press Play in the Emberveil scene." + (urp ? "" : " (Built-in render pipeline; URP also works: assign a URP asset and run Setup again.)"));
        }
        static void Mat(string name, string shader, System.Action<Material> cfg)
        {
            string path = $"{MATS}/{name}.mat"; var sh = Shader.Find(shader); if (sh == null) { Debug.LogWarning("Emberveil: shader not found: " + shader); return; }
            var m = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (m == null) { m = new Material(sh); AssetDatabase.CreateAsset(m, path); } else m.shader = sh;
            cfg?.Invoke(m); EditorUtility.SetDirty(m);
        }
    }
}
#endif
