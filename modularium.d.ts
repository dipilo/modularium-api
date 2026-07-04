/**
 * Type definitions for the Modularium plugin API.
 *
 * Modularium community plugins are a single JavaScript module that exports an `activate(modularium)`
 * function (and, optionally, an `onunload`/`deactivate` function). The host injects the `modularium`
 * object described here. Import these types in your TypeScript source for autocomplete and checking:
 *
 * ```ts
 * import type { Modularium } from 'modularium';
 * export function activate(modularium: Modularium) { ... }
 * ```
 *
 * See https://github.com/dipilo/modularium-sample-plugin for a full example.
 */

/** A function that reverses whatever registered it. Returned by every `register*`/`add*`/`on`/`contribute`
 * call so you can undo it manually; the host also runs it automatically when your plugin is unloaded. */
export type Disposer = () => void;

/** Lifecycle events the host emits and plugins can subscribe to via `modularium.on`. */
export type PluginEventName = 'app:ready' | 'pack:open' | 'pack:launch' | 'search:results';
export type PluginEventPayload = Record<string, unknown>;

/** A headless action, invokable by id from the host or other plugins. */
export interface JsPluginAction {
  actionId: string;
  title: string;
  description?: string | null;
  handler: (input: unknown) => unknown;
}

/** A button contributed to each pack's action area. The handler receives the pack name. */
export interface PluginPackAction {
  id: string;
  label: string;
  description?: string | null;
  handler: (ctx: { packName: string }) => unknown;
}

/** A Settings tab. `render` receives a container element to populate. */
export interface PluginSettingsTab {
  id: string;
  title: string;
  render: (host: HTMLElement) => void;
}

/** A button in the app's top bar. `icon` is an image URL. */
export interface PluginToolbarButton {
  id: string;
  icon: string;
  title: string;
  onClick: () => void;
}

/** A text item in the bottom status bar. */
export interface PluginStatusBarItem {
  id: string;
  text: string;
  title?: string;
  onClick?: () => void;
}

/** Live handle returned by `ui.addStatusBarItem`, for updating/removing the item over time. */
export interface StatusBarItemHandle {
  setText: (text: string) => void;
  setTitle: (title: string) => void;
  setOnClick: (handler: (() => void) | null) => void;
  remove: () => void;
}

/** A command shown in the command palette (Ctrl/Cmd+Shift+P), optionally bound to a hotkey accelerator
 * like `'Mod+Shift+K'` (Mod = Cmd on macOS, Ctrl elsewhere). */
export interface PluginCommand {
  id: string;
  name: string;
  hotkey?: string;
  run: () => void | Promise<void>;
}

/** The uniform surface every content provider exposes. Advanced: most plugins never implement this. */
export interface ContentProvider {
  readonly id: string;
  readonly displayName: string;
  readonly base: string;
  getProject(ref: string): Promise<unknown>;
  getProjectVersions(ref: string, params?: Record<string, unknown>): Promise<unknown[]>;
  /** Escape hatch to the concrete provider instance. */
  readonly raw: unknown;
}

export type ContentSearchType = 'mod' | 'plugin' | 'resourcepack' | 'shader' | 'datapack' | 'modpack';

/** Registration for a search/install source (Modrinth/CurseForge/Hangar are registered this way). */
export interface ContentProviderRegistration {
  id: string;
  displayName: string;
  create: () => ContentProvider;
  /** Content types this provider serves. Omit for "all types". */
  contentTypes?: ContentSearchType[];
}

/** The object handed to each plugin's `activate` function (and available as the `modularium` global). */
export interface Modularium {
  /** The running Modularium version. */
  version: string;

  /** Register a headless action, invokable by id from the host or other plugins. */
  registerAction: (action: JsPluginAction) => Disposer;
  /** Add a command to the command palette (Ctrl/Cmd+Shift+P), optionally with a hotkey accelerator. */
  addCommand: (command: PluginCommand) => Disposer;
  /** Namespaced console logging (prefixed with your plugin id). */
  log: (...args: unknown[]) => void;
  /** Register custom teardown run when the plugin is disabled/unloaded. You can also export a top-level
   * `onunload`/`deactivate` function instead. */
  onunload: (cleanup: () => void) => void;

  packs: {
    /** Installed pack names. */
    list: () => Promise<string[]>;
    /** A pack's parsed JSON (or `null`). */
    read: (packName: string) => Promise<unknown>;
  };

  http: {
    /** HTTP GET as text through the host (host-allowlisted). */
    fetchText: (url: string) => Promise<string>;
  };

  /** Plugin-scoped, namespaced key/value strings (localStorage-backed). */
  settings: {
    get: (key: string) => string | null;
    set: (key: string, value: string) => void;
    remove: (key: string) => void;
  };

  /** Structured JSON persistence (like Obsidian's loadData/saveData), stored at `plugins/<id>/data.json`. */
  data: {
    /** Resolves to `null` when nothing has been saved yet. */
    load: () => Promise<unknown>;
    save: (value: unknown) => Promise<void>;
  };

  /** A `setInterval` that is cleared automatically when the plugin unloads. */
  registerInterval: (callback: () => void, ms: number) => Disposer;
  /** An `addEventListener` that is removed automatically when the plugin unloads. */
  registerDomEvent: (
    target: EventTarget,
    type: string,
    handler: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ) => Disposer;

  ui: {
    /** Show a transient notification. */
    toast: (message: string) => void;
    /** Add a button to each pack's action area. */
    addPackAction: (action: PluginPackAction) => Disposer;
    /** Add a Settings tab (appears under the Community plugins header). */
    addSettingsTab: (tab: PluginSettingsTab) => Disposer;
    /** Add a top-bar button. */
    addToolbarButton: (button: PluginToolbarButton) => Disposer;
    /** Add an updatable text item to the bottom status bar. */
    addStatusBarItem: (item: PluginStatusBarItem) => StatusBarItemHandle;
    /** A shared bottom-right image overlay the host manages. */
    overlay: {
      showImage: (url: string) => void;
      hide: () => void;
      isOpen: () => boolean;
    };
  };

  /** Subscribe to a host lifecycle event. */
  on: (event: PluginEventName, handler: (payload: PluginEventPayload) => void) => Disposer;
  /** Contribute a value to a named extension point another feature reads (e.g. `'critter'`). */
  contribute: (pointId: string, value: unknown) => Disposer;
  /** Read everything contributed (by any plugin) to an extension point. */
  getContributions: (pointId: string) => unknown[];

  providers: {
    /** Register a content (search/install) source. */
    register: (registration: ContentProviderRegistration) => Disposer;
  };
}

/** The shape a plugin module exports. */
export interface ModulariumPluginModule {
  activate?: (modularium: Modularium) => void | Promise<void>;
  onunload?: () => void | Promise<void>;
  deactivate?: () => void | Promise<void>;
}

declare global {
  /** The API object the host injects into every plugin. Also passed as the argument to `activate`. */
  // eslint-disable-next-line no-var
  var modularium: Modularium;
}
