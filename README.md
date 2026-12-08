# Jotly v1.9.5
Open. Jot. Done.
Enable GitHub Pages from main / root. Publish the previously supplied Firestore rules in Firebase. Upload approved icon-192.png, icon-512.png and favicon.ico to the root; SVG is a temporary fallback. Firebase web configuration is public client configuration, not a server credential. Test email and Google sign-in, note creation, autosave, offline reload and account isolation before relying on the app. Persistent cache remains on the device; use a trusted device. Draft recovery is limited to changes flushed to Firestore's local cache.

v1.1: Categories, inline tags, favorites, pinning, instant search and sorting. Existing notes remain compatible. Deleting a category leaves its notes accessible as uncategorized. No rules changes required.

v1.2: Rich HTML editor with sanitized stored markup, plain text search, formatting, checklist toggles, word count and detected web/email links. Browser editing commands provide undo/redo where supported. All app-generated prompts, confirmations and notifications must use in-app dialogs or three-second toasts; provider/browser authentication and OS dialogs remain outside app control. No rules changes.

v1.3: Muted note/category palettes, list/grid, compact previews, system/light/dark themes and per-account synced appearance/sort preferences. Existing documents default to neutral colors. No rules changes.

v1.4: Note action bottom sheets, long press and horizontal swipe to open actions, accessible ellipsis buttons, multi-select and bulk category moves, duplication and quick checklist creation. Selection spans filters until canceled. Bulk moves are chunked into batches of 400; multiple batches are not globally atomic. No rules changes.

v1.5: Six built-in templates, private synced personal templates, template search, rename/delete and independent note creation. Save a note or current editor content as a template. Checklist completion resets when reused. To change template contents, create a note from it and save a new template. Existing rules already allow the templates collection.

v1.6: Soft deletion, archive, restore, explicit permanent deletion, latest ten revision display, note-only JSON backup/import as copies, plain text export, local draft recovery. Revision history requires network; revisions are not automatically pruned. Draft is device-local and not encrypted. Account deletion and conflict resolution deferred. No rules changes.

v1.7: Individual note sharing from editor or contextual actions, plain/formatted clipboard, native text share where supported, TXT and Markdown downloads, in-app print preview and browser print/PDF. No public links or new permissions. Native share, clipboard and printing depend on browser support. Markdown approximates rich formatting. No rules changes.

v1.8: Explicit auto-title flag for new edits, multi-note local draft recovery, token-guarded draft clearing after sync, search normalization and debounce, 60-note incremental rendering, compact previews, failed-save feedback and Markdown escape fix. Existing titles without autoTitle remain manual. Firestore still loads the entire note collection. No rules changes.

v1.9: Welcome dialog with device-local opt-out, About Jotly, expanded install guidance, accessible dialog labels and live status, focus indicators, reduced motion, dialog-local toasts, empty draft cleanup and scoped offline cache with optional SDK precaching. Static JS syntax and literal DOM ID checks passed. Live acceptance tests still required: auth, offline cold start, reconnect, draft recovery, deletion, revision restore, exports, iOS/Android installation, cross-account isolation and Firestore emulator rules. Account deletion and advanced conflict resolution remain deferred. No rules changes.

v1.9.1: Required manual title, quick jot opens editor, existing titles preserved, SVG controls, flat translucent drawer, outside dismissal, separate Done footers, larger square checklist indicators, subtle focus and pending preference protection. Device testing pending.

v1.9.2: Radio appearance, custom dropdowns, color swatches, expandable FAB, seamless drawer, checklist continuation, taller scrollable editor, floating undo/redo, top light toast. Tags and revision UI hidden; new revision creation stopped; existing data retained. Live testing pending.

v1.9.3: Status dots, writing-first editor, focus new notes only, compact home tools, select icon, improved label spacing. iOS keyboard behavior requires device testing.

v1.9.4: Remove Quick Jot; FAB search, toggleable custom category chips, favorites-first sorting, colored refresh icon, edge swipe back with accessible keyboard fallback, share beside delete, toolbar spacing and borderless drawer focus. Live iOS gesture testing pending.

v1.9.5: Long-press note actions, no card ellipsis, compact three-column action sheet, outside tap dismissal, keyboard context-menu shortcut. Device testing pending.

v1.9.5.1: Refresh waits for service worker activation, bypasses HTTP cache for shell requests and uses a cache-busting navigation. Existing Firestore and local data retained. Live installed-PWA verification pending.