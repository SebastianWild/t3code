import {
  EDITORS,
  EditorId,
  type BrowserOpenTargetSnapshot,
  type EnvironmentId,
  type ResolvedKeybindingsConfig,
} from "@t3tools/contracts";
import * as Schema from "effect/Schema";
import { memo, useCallback, useEffect, useMemo } from "react";
import { isOpenFavoriteEditorShortcut, shortcutLabelForCommand } from "../../keybindings";
import { ChevronDownIcon, ExternalLinkIcon, FolderClosedIcon } from "lucide-react";
import { Button } from "../ui/button";
import { Group, GroupSeparator } from "../ui/group";
import { Menu, MenuItem, MenuPopup, MenuShortcut, MenuTrigger } from "../ui/menu";
import {
  AntigravityIcon,
  CursorIcon,
  Icon,
  KiroIcon,
  TraeIcon,
  VisualStudioCode,
  VisualStudioCodeInsiders,
  VSCodium,
  Zed,
} from "../Icons";
import {
  AquaIcon,
  CLionIcon,
  DataGripIcon,
  DataSpellIcon,
  GoLandIcon,
  IntelliJIdeaIcon,
  PhpStormIcon,
  PyCharmIcon,
  RiderIcon,
  RubyMineIcon,
  RustRoverIcon,
  WebStormIcon,
} from "../JetBrainsIcons";
import { openBrowserOpenTargetUrl } from "~/browser/openTargetUrl";
import { getLocalStorageItem, useLocalStorage } from "~/hooks/useLocalStorage";
import { isMacPlatform, isWindowsPlatform } from "~/lib/utils";
import { shellEnvironment } from "~/state/shell";
import { useAtomCommand } from "~/state/use-atom-command";
import { toastManager } from "../ui/toast";

const LAST_EDITOR_KEY = "t3code:last-editor";
const LAST_OPEN_TARGET_KEY = "t3code:last-open-target";

type OpenTargetOption =
  | {
      readonly kind: "editor";
      readonly id: `editor:${EditorId}`;
      readonly editor: EditorId;
      readonly label: string;
      readonly Icon: Icon;
    }
  | {
      readonly kind: "browser-url";
      readonly id: `browser-url:${string}`;
      readonly target: BrowserOpenTargetSnapshot;
      readonly label: string;
      readonly Icon: Icon;
    };

const editorTargetId = (editor: EditorId): `editor:${EditorId}` => `editor:${editor}`;
const browserTargetId = (id: string): `browser-url:${string}` => `browser-url:${id}`;

const browserTargetIcon = (target: BrowserOpenTargetSnapshot): Icon =>
  target.id === "vscode-web" || target.label.toLowerCase().includes("vs code")
    ? VisualStudioCode
    : ExternalLinkIcon;

const resolveOpenTargetOptions = (
  platform: string,
  availableEditors: ReadonlyArray<EditorId>,
  browserOpenTargets: ReadonlyArray<BrowserOpenTargetSnapshot>,
): ReadonlyArray<OpenTargetOption> => {
  const baseEditorOptions: ReadonlyArray<{
    readonly label: string;
    readonly Icon: Icon;
    readonly value: EditorId;
  }> = [
    { label: "Cursor", Icon: CursorIcon, value: "cursor" },
    { label: "Trae", Icon: TraeIcon, value: "trae" },
    { label: "Kiro", Icon: KiroIcon, value: "kiro" },
    { label: "VS Code", Icon: VisualStudioCode, value: "vscode" },
    { label: "VS Code Insiders", Icon: VisualStudioCodeInsiders, value: "vscode-insiders" },
    { label: "VSCodium", Icon: VSCodium, value: "vscodium" },
    { label: "Zed", Icon: Zed, value: "zed" },
    { label: "Antigravity", Icon: AntigravityIcon, value: "antigravity" },
    { label: "IntelliJ IDEA", Icon: IntelliJIdeaIcon, value: "idea" },
    { label: "Aqua", Icon: AquaIcon, value: "aqua" },
    { label: "CLion", Icon: CLionIcon, value: "clion" },
    { label: "DataGrip", Icon: DataGripIcon, value: "datagrip" },
    { label: "DataSpell", Icon: DataSpellIcon, value: "dataspell" },
    { label: "GoLand", Icon: GoLandIcon, value: "goland" },
    { label: "PhpStorm", Icon: PhpStormIcon, value: "phpstorm" },
    { label: "PyCharm", Icon: PyCharmIcon, value: "pycharm" },
    { label: "Rider", Icon: RiderIcon, value: "rider" },
    { label: "RubyMine", Icon: RubyMineIcon, value: "rubymine" },
    { label: "RustRover", Icon: RustRoverIcon, value: "rustrover" },
    { label: "WebStorm", Icon: WebStormIcon, value: "webstorm" },
    {
      label: isMacPlatform(platform)
        ? "Finder"
        : isWindowsPlatform(platform)
          ? "Explorer"
          : "Files",
      Icon: FolderClosedIcon,
      value: "file-manager",
    },
  ];
  const availableEditorSet = new Set(availableEditors);
  const editorOptions: OpenTargetOption[] = baseEditorOptions
    .filter((option) => availableEditorSet.has(option.value))
    .map((option) => ({
      kind: "editor",
      id: editorTargetId(option.value),
      editor: option.value,
      label: option.label,
      Icon: option.Icon,
    }));
  const browserOptions: OpenTargetOption[] = browserOpenTargets.map((target) => ({
    kind: "browser-url",
    id: browserTargetId(target.id),
    target,
    label: target.label,
    Icon: browserTargetIcon(target),
  }));
  return [...editorOptions, ...browserOptions];
};

const resolvePreferredOpenTargetId = (
  preferredTargetId: string | null,
  options: ReadonlyArray<OpenTargetOption>,
): string | null => {
  if (preferredTargetId && options.some((option) => option.id === preferredTargetId)) {
    return preferredTargetId;
  }

  const legacyEditor = getLocalStorageItem(LAST_EDITOR_KEY, EditorId);
  if (legacyEditor) {
    const legacyId = editorTargetId(legacyEditor);
    if (options.some((option) => option.id === legacyId)) {
      return legacyId;
    }
  }

  const firstAvailableEditor = EDITORS.find((editor) =>
    options.some((option) => option.kind === "editor" && option.editor === editor.id),
  );
  if (firstAvailableEditor) {
    return editorTargetId(firstAvailableEditor.id);
  }

  return options[0]?.id ?? null;
};

export const OpenInPicker = memo(function OpenInPicker({
  environmentId,
  keybindings,
  availableEditors,
  browserOpenTargets,
  openInCwd,
  openInWorkspacePath,
  openInRelativePath,
  compact = false,
  enableShortcut = true,
}: {
  environmentId: EnvironmentId;
  keybindings: ResolvedKeybindingsConfig;
  availableEditors: ReadonlyArray<EditorId>;
  browserOpenTargets: ReadonlyArray<BrowserOpenTargetSnapshot>;
  openInCwd: string | null;
  openInWorkspacePath?: string | null;
  openInRelativePath?: string | null;
  compact?: boolean;
  enableShortcut?: boolean;
}) {
  const openInEditorMutation = useAtomCommand(shellEnvironment.openInEditor, "open in editor");
  const [preferredOpenTargetId, setPreferredOpenTargetId] = useLocalStorage(
    LAST_OPEN_TARGET_KEY,
    null,
    Schema.String,
  );
  const options = useMemo(
    () => resolveOpenTargetOptions(navigator.platform, availableEditors, browserOpenTargets),
    [availableEditors, browserOpenTargets],
  );
  const effectivePreferredOpenTargetId = useMemo(
    () => resolvePreferredOpenTargetId(preferredOpenTargetId, options),
    [options, preferredOpenTargetId],
  );
  const primaryOption =
    options.find((option) => option.id === effectivePreferredOpenTargetId) ?? null;

  const openTarget = useCallback(
    (targetId: string | null) => {
      if (!openInCwd) return;
      const optionId = targetId ?? effectivePreferredOpenTargetId;
      const option = options.find((candidate) => candidate.id === optionId);
      if (!option) return;

      if (option.kind === "browser-url") {
        const result = openBrowserOpenTargetUrl({
          open: window.open.bind(window),
          template: option.target.urlTemplate,
          context: {
            workspacePath: openInWorkspacePath ?? openInCwd,
            targetPath: openInCwd,
            relativePath: openInRelativePath ?? null,
          },
        });
        if (!result.ok) {
          toastManager.add({
            type: "error",
            title: `Unable to open ${option.label}`,
            description:
              result.reason === "popup-blocked" && result.url
                ? `Browser blocked the popup. Open ${result.url} manually.`
                : "The configured URL template is invalid.",
          });
          return;
        }
        setPreferredOpenTargetId(option.id);
        return result;
      }

      const result = openInEditorMutation({
        environmentId,
        input: {
          cwd: openInCwd,
          editor: option.editor,
        },
      });
      setPreferredOpenTargetId(option.id);
      return result;
    },
    [
      effectivePreferredOpenTargetId,
      environmentId,
      openInCwd,
      openInEditorMutation,
      openInRelativePath,
      openInWorkspacePath,
      options,
      setPreferredOpenTargetId,
    ],
  );

  const openFavoriteEditorShortcutLabel = useMemo(
    () => shortcutLabelForCommand(keybindings, "editor.openFavorite"),
    [keybindings],
  );

  useEffect(() => {
    if (!enableShortcut) return;
    const handler = (e: globalThis.KeyboardEvent) => {
      if (!isOpenFavoriteEditorShortcut(e, keybindings)) return;
      if (!openInCwd) return;
      if (!effectivePreferredOpenTargetId) return;

      e.preventDefault();
      void openTarget(effectivePreferredOpenTargetId);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [effectivePreferredOpenTargetId, enableShortcut, keybindings, openInCwd, openTarget]);

  return (
    <Group aria-label="Open in editor">
      <Button
        aria-label={compact ? "Open file in preferred editor" : undefined}
        size="xs"
        variant="outline"
        disabled={!effectivePreferredOpenTargetId || !openInCwd}
        onClick={() => openTarget(effectivePreferredOpenTargetId)}
      >
        {primaryOption?.Icon && <primaryOption.Icon aria-hidden="true" className="size-3.5" />}
        <span
          className={
            compact
              ? "sr-only"
              : "sr-only @3xl/header-actions:not-sr-only @3xl/header-actions:ml-0.5"
          }
        >
          Open
        </span>
      </Button>
      <GroupSeparator {...(!compact ? { className: "hidden @3xl/header-actions:block" } : {})} />
      <Menu>
        <MenuTrigger
          render={
            <Button
              aria-label={compact ? "Choose editor" : "Copy options"}
              size="icon-xs"
              variant="outline"
            />
          }
        >
          <ChevronDownIcon aria-hidden="true" className="size-4" />
        </MenuTrigger>
        <MenuPopup align="end">
          {options.length === 0 && <MenuItem disabled>No open targets configured</MenuItem>}
          {options.map(({ label, Icon, id }) => (
            <MenuItem key={id} onClick={() => openTarget(id)}>
              <Icon aria-hidden="true" className="text-muted-foreground" />
              {label}
              {id === effectivePreferredOpenTargetId && openFavoriteEditorShortcutLabel && (
                <MenuShortcut>{openFavoriteEditorShortcutLabel}</MenuShortcut>
              )}
            </MenuItem>
          ))}
        </MenuPopup>
      </Menu>
    </Group>
  );
});
