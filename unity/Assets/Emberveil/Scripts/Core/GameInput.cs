// Keyboard/mouse wrapper that works with either the legacy Input Manager or the Input System package,
// whichever the project has active (Project Settings > Player > Active Input Handling).
using UnityEngine;
#if ENABLE_INPUT_SYSTEM && !ENABLE_LEGACY_INPUT_MANAGER
using UnityEngine.InputSystem;
#endif

namespace Emberveil
{
    public static class GameInput
    {
#if ENABLE_INPUT_SYSTEM && !ENABLE_LEGACY_INPUT_MANAGER
        static Key Map(KeyCode k)
        {
            if (k >= KeyCode.A && k <= KeyCode.Z) return Key.A + (k - KeyCode.A);
            if (k >= KeyCode.Alpha0 && k <= KeyCode.Alpha9) return k == KeyCode.Alpha0 ? Key.Digit0 : Key.Digit1 + (k - KeyCode.Alpha1);
            if (k >= KeyCode.Keypad1 && k <= KeyCode.Keypad9) return Key.Numpad1 + (k - KeyCode.Keypad1);
            switch (k)
            {
                case KeyCode.Space: return Key.Space;
                case KeyCode.Escape: return Key.Escape;
                case KeyCode.Tab: return Key.Tab;
                case KeyCode.Return: return Key.Enter;
                case KeyCode.LeftShift: return Key.LeftShift;
                case KeyCode.RightShift: return Key.RightShift;
                case KeyCode.LeftArrow: return Key.LeftArrow;
                case KeyCode.RightArrow: return Key.RightArrow;
                case KeyCode.UpArrow: return Key.UpArrow;
                case KeyCode.DownArrow: return Key.DownArrow;
                case KeyCode.F1: return Key.F1;
                case KeyCode.F3: return Key.F3;
                case KeyCode.PageUp: return Key.PageUp;
                case KeyCode.PageDown: return Key.PageDown;
                case KeyCode.Delete: return Key.Delete;
                case KeyCode.KeypadEnter: return Key.NumpadEnter;
            }
            return Key.None;
        }
        static UnityEngine.InputSystem.Controls.KeyControl KC(KeyCode k) { var kb = Keyboard.current; var key = Map(k); return kb == null || key == Key.None ? null : kb[key]; }
        public static bool Held(KeyCode k) { var c = KC(k); return c != null && c.isPressed; }
        public static bool Down(KeyCode k) { var c = KC(k); return c != null && c.wasPressedThisFrame; }
        public static bool Up(KeyCode k) { var c = KC(k); return c != null && c.wasReleasedThisFrame; }
        static UnityEngine.InputSystem.Controls.ButtonControl MB(int b) { var m = Mouse.current; if (m == null) return null; return b == 0 ? m.leftButton : b == 1 ? m.rightButton : m.middleButton; }
        public static bool MouseHeld(int b) { var c = MB(b); return c != null && c.isPressed; }
        public static bool MouseDown(int b) { var c = MB(b); return c != null && c.wasPressedThisFrame; }
        public static bool MouseUp(int b) { var c = MB(b); return c != null && c.wasReleasedThisFrame; }
        public static Vector2 MouseDelta => Mouse.current != null ? Mouse.current.delta.ReadValue() : Vector2.zero;
        public static float Wheel => Mouse.current != null ? Mouse.current.scroll.ReadValue().y / 120f : 0f;
        public static Vector2 MousePos => Mouse.current != null ? Mouse.current.position.ReadValue() : Vector2.zero;
#else
        public static bool Held(KeyCode k) => Input.GetKey(k);
        public static bool Down(KeyCode k) => Input.GetKeyDown(k);
        public static bool Up(KeyCode k) => Input.GetKeyUp(k);
        public static bool MouseHeld(int b) => Input.GetMouseButton(b);
        public static bool MouseDown(int b) => Input.GetMouseButtonDown(b);
        public static bool MouseUp(int b) => Input.GetMouseButtonUp(b);
        public static Vector2 MouseDelta => new Vector2(Input.GetAxisRaw("Mouse X"), Input.GetAxisRaw("Mouse Y")) * 10f; // default axis sensitivity is 0.1 per pixel
        public static float Wheel => Input.mouseScrollDelta.y;
        public static Vector2 MousePos => Input.mousePosition;
#endif
        public static bool Locked => Cursor.lockState == CursorLockMode.Locked;
        public static void Lock(bool on)
        {
            Cursor.lockState = on ? CursorLockMode.Locked : CursorLockMode.None;
            Cursor.visible = !on;
        }
    }
}
