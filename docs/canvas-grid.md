# Visible 25px canvas grid

This preview adds one off-by-default switch: **Show 25px Canvas Grid**.
Widget snapping remains the upstream 10px feature, controlled separately.

## Geometry and lifecycle

The editor renderer creates `#editor-border` inside `#cssCanvas` as a CSS
quad with the step's design dimensions, its background color and the camera
transform. Its depth is below the widget renderables. The grid is a child of
this boundary, so the same 25px design-space pattern inherits camera zoom,
pan and centering, including on an empty step. It paints above the boundary's
background and below widgets. The viewport itself is not a design-size surface.

The extension does not change native styles or widget/model values. Its
overlay has no pointer interaction or accessibility-tree content. A child-list
observer handles boundary replacement. A one-second sweep catches SPA route
changes without DOM mutations and extension invalidation. Disabling cancels
scheduled work, disconnects the observer and removes the overlay. Each frame
manages its own document. Page restoration re-reads the switch.

If the known boundary is absent or is not the overlay's containing block,
the grid is not drawn. There is no guessed viewport-scale fallback. The
renderer relationship was checked against publicly served frontend code;
live verification on the user's installed Tulip release remains required.

## Install and manual acceptance

1. Extract the preview ZIP into its own folder. In `chrome://extensions`,
   use **Load unpacked** and select the folder containing `manifest.json`.
   The card is **Tulbelt 1 by 1**, version **1.3.1 — 25px grid preview**.
   Keep only the intended Tulbelt build enabled during the test, then reload
   the Tulip editor tab so content scripts from an older build are removed.
2. Open a disposable app and enable **Show 25px Canvas Grid**. Keep snapping
   off for this visual-only check.
3. Check grid lines against X/Y coordinates 0, 25, 50 and 100. Check editor
   zoom at 50%, 100% and 200% where available. A 25px design interval should
   occupy 12.5, 25 and 50 screen CSS pixels respectively, before browser zoom.
4. Pan, scroll, resize the editor, and switch between populated and empty
   steps. The pattern should follow the step boundary without duplicates.
5. Select, edit, drag and resize text, a button and a table. The overlay must
   not intercept interaction. Check light and dark backgrounds/mode.
6. Turn the switch off, navigate away and back, and repeat on/off cycles.
   The overlay should disappear completely while the native app is unchanged.

Use upstream's lint/format/package checks. Acceptance is manual in Tulip;
package success alone does not establish live geometry or interaction results.
