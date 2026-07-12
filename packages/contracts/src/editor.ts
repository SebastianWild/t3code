import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { TrimmedNonEmptyString } from "./baseSchemas.ts";

export const EditorLaunchStyle = Schema.Literals(["direct-path", "goto", "line-column"]);
export type EditorLaunchStyle = typeof EditorLaunchStyle.Type;

const OPEN_TARGET_SLUG_MAX_CHARS = 64;
const OPEN_TARGET_SLUG_PATTERN = /^[a-zA-Z][a-zA-Z0-9_-]*$/;
const OPEN_TARGET_TEMPLATE_PLACEHOLDER_PATTERN = /\{([^{}]+)\}/g;
const OPEN_TARGET_TEMPLATE_ALLOWED_PLACEHOLDERS = new Set([
  "workspacePath",
  "workspacePathEncoded",
  "workspaceBasename",
  "targetPath",
  "targetPathEncoded",
  "targetBasename",
  "relativePath",
  "relativePathEncoded",
]);

const SAMPLE_TEMPLATE_VALUES: Record<string, string> = {
  workspacePath: encodeURI("/home/user/projects/t3code"),
  workspacePathEncoded: encodeURIComponent("/home/user/projects/t3code"),
  workspaceBasename: encodeURIComponent("t3code"),
  targetPath: encodeURI("/home/user/projects/t3code/src/index.ts"),
  targetPathEncoded: encodeURIComponent("/home/user/projects/t3code/src/index.ts"),
  targetBasename: encodeURIComponent("index.ts"),
  relativePath: encodeURI("src/index.ts"),
  relativePathEncoded: encodeURIComponent("src/index.ts"),
};

const isValidBrowserOpenTargetUrlTemplate = (template: string): boolean => {
  const unknownPlaceholders = [...template.matchAll(OPEN_TARGET_TEMPLATE_PLACEHOLDER_PATTERN)].some(
    ([, placeholder]) =>
      placeholder === undefined || !OPEN_TARGET_TEMPLATE_ALLOWED_PLACEHOLDERS.has(placeholder),
  );
  if (unknownPlaceholders) {
    return false;
  }

  const resolved = template.replace(
    OPEN_TARGET_TEMPLATE_PLACEHOLDER_PATTERN,
    (_match, placeholder: string) => SAMPLE_TEMPLATE_VALUES[placeholder] ?? "",
  );

  return URL.canParse(resolved);
};

export const BrowserOpenTargetId = TrimmedNonEmptyString.check(
  Schema.isMaxLength(OPEN_TARGET_SLUG_MAX_CHARS),
  Schema.isPattern(OPEN_TARGET_SLUG_PATTERN),
).pipe(Schema.brand("BrowserOpenTargetId"));
export type BrowserOpenTargetId = typeof BrowserOpenTargetId.Type;

export const BrowserOpenTargetUrlTemplate = TrimmedNonEmptyString.pipe(
  Schema.refine((value): value is string => isValidBrowserOpenTargetUrlTemplate(value), {
    message: "must be an absolute URL template with only supported placeholders",
  }),
);
export type BrowserOpenTargetUrlTemplate = typeof BrowserOpenTargetUrlTemplate.Type;

export const BrowserOpenTarget = Schema.Struct({
  id: BrowserOpenTargetId,
  label: TrimmedNonEmptyString,
  urlTemplate: BrowserOpenTargetUrlTemplate,
  enabled: Schema.Boolean.pipe(Schema.withDecodingDefault(Effect.succeed(true))),
});
export type BrowserOpenTarget = typeof BrowserOpenTarget.Type;

export const BrowserOpenTargets = Schema.Array(BrowserOpenTarget).check(
  Schema.makeFilter((targets) => {
    const seen = new Set<string>();
    for (const target of targets) {
      if (seen.has(target.id)) {
        return { path: [], issue: `duplicate browser open target id: ${target.id}` };
      }
      seen.add(target.id);
    }
    return undefined;
  }),
);
export type BrowserOpenTargets = typeof BrowserOpenTargets.Type;

export const BrowserOpenTargetSnapshot = Schema.Struct({
  kind: Schema.Literal("browser-url"),
  id: BrowserOpenTargetId,
  label: TrimmedNonEmptyString,
  urlTemplate: BrowserOpenTargetUrlTemplate,
  source: Schema.Literals(["settings", "environment"]),
  readonly: Schema.optionalKey(Schema.Boolean),
});
export type BrowserOpenTargetSnapshot = typeof BrowserOpenTargetSnapshot.Type;

type CommandEditorDefinition = {
  readonly kind: "command";
  readonly id: string;
  readonly label: string;
  readonly commands: readonly [string, ...string[]];
  readonly baseArgs?: readonly string[];
  readonly launchStyle: EditorLaunchStyle;
};

type FileManagerEditorDefinition = {
  readonly kind: "file-manager";
  readonly id: "file-manager";
  readonly label: string;
  readonly launchStyle: EditorLaunchStyle;
};

type EditorDefinition = CommandEditorDefinition | FileManagerEditorDefinition;

export const EDITORS = [
  { kind: "command", id: "cursor", label: "Cursor", commands: ["cursor"], launchStyle: "goto" },
  { kind: "command", id: "trae", label: "Trae", commands: ["trae"], launchStyle: "goto" },
  {
    kind: "command",
    id: "kiro",
    label: "Kiro",
    commands: ["kiro"],
    baseArgs: ["ide"],
    launchStyle: "goto",
  },
  { kind: "command", id: "vscode", label: "VS Code", commands: ["code"], launchStyle: "goto" },
  {
    kind: "command",
    id: "vscode-insiders",
    label: "VS Code Insiders",
    commands: ["code-insiders"],
    launchStyle: "goto",
  },
  { kind: "command", id: "vscodium", label: "VSCodium", commands: ["codium"], launchStyle: "goto" },
  {
    kind: "command",
    id: "zed",
    label: "Zed",
    commands: ["zed", "zeditor"],
    launchStyle: "direct-path",
  },
  {
    kind: "command",
    id: "antigravity",
    label: "Antigravity",
    commands: ["agy"],
    launchStyle: "goto",
  },
  {
    kind: "command",
    id: "idea",
    label: "IntelliJ IDEA",
    commands: ["idea"],
    launchStyle: "line-column",
  },
  { kind: "command", id: "aqua", label: "Aqua", commands: ["aqua"], launchStyle: "line-column" },
  {
    kind: "command",
    id: "clion",
    label: "CLion",
    commands: ["clion"],
    launchStyle: "line-column",
  },
  {
    kind: "command",
    id: "datagrip",
    label: "DataGrip",
    commands: ["datagrip"],
    launchStyle: "line-column",
  },
  {
    kind: "command",
    id: "dataspell",
    label: "DataSpell",
    commands: ["dataspell"],
    launchStyle: "line-column",
  },
  {
    kind: "command",
    id: "goland",
    label: "GoLand",
    commands: ["goland"],
    launchStyle: "line-column",
  },
  {
    kind: "command",
    id: "phpstorm",
    label: "PhpStorm",
    commands: ["phpstorm"],
    launchStyle: "line-column",
  },
  {
    kind: "command",
    id: "pycharm",
    label: "PyCharm",
    commands: ["pycharm"],
    launchStyle: "line-column",
  },
  {
    kind: "command",
    id: "rider",
    label: "Rider",
    commands: ["rider"],
    launchStyle: "line-column",
  },
  {
    kind: "command",
    id: "rubymine",
    label: "RubyMine",
    commands: ["rubymine"],
    launchStyle: "line-column",
  },
  {
    kind: "command",
    id: "rustrover",
    label: "RustRover",
    commands: ["rustrover"],
    launchStyle: "line-column",
  },
  {
    kind: "command",
    id: "webstorm",
    label: "WebStorm",
    commands: ["webstorm"],
    launchStyle: "line-column",
  },
  { kind: "file-manager", id: "file-manager", label: "File Manager", launchStyle: "direct-path" },
] as const satisfies ReadonlyArray<EditorDefinition>;

export const EditorId = Schema.Literals(EDITORS.map((e) => e.id));
export type EditorId = typeof EditorId.Type;

export const LaunchEditorInput = Schema.Struct({
  cwd: TrimmedNonEmptyString,
  editor: EditorId,
});
export type LaunchEditorInput = typeof LaunchEditorInput.Type;

export class ExternalLauncherUnknownEditorError extends Schema.TaggedErrorClass<ExternalLauncherUnknownEditorError>()(
  "ExternalLauncherUnknownEditorError",
  {
    editor: Schema.String,
  },
) {
  override get message(): string {
    return `Unknown editor: ${this.editor}`;
  }
}

export class ExternalLauncherUnsupportedEditorError extends Schema.TaggedErrorClass<ExternalLauncherUnsupportedEditorError>()(
  "ExternalLauncherUnsupportedEditorError",
  {
    editor: EditorId,
  },
) {
  override get message(): string {
    return `Unsupported editor: ${this.editor}`;
  }
}

export class ExternalLauncherCommandNotFoundError extends Schema.TaggedErrorClass<ExternalLauncherCommandNotFoundError>()(
  "ExternalLauncherCommandNotFoundError",
  {
    editor: EditorId,
    command: Schema.String,
  },
) {
  override get message(): string {
    return `Editor command not found: ${this.command}`;
  }
}

const ExternalLauncherSpawnFields = {
  command: Schema.String,
  args: Schema.Array(Schema.String),
  cause: Schema.Defect(),
};

export class ExternalLauncherBrowserSpawnError extends Schema.TaggedErrorClass<ExternalLauncherBrowserSpawnError>()(
  "ExternalLauncherBrowserSpawnError",
  {
    ...ExternalLauncherSpawnFields,
    target: Schema.String,
  },
) {
  override get message(): string {
    return `Failed to launch browser target '${this.target}' with '${[this.command, ...this.args].join(" ")}'`;
  }
}

export class ExternalLauncherEditorSpawnError extends Schema.TaggedErrorClass<ExternalLauncherEditorSpawnError>()(
  "ExternalLauncherEditorSpawnError",
  {
    ...ExternalLauncherSpawnFields,
    editor: EditorId,
    target: Schema.String,
  },
) {
  override get message(): string {
    return `Failed to launch '${this.target}' in ${this.editor} with '${[this.command, ...this.args].join(" ")}'`;
  }
}

export const ExternalLauncherError = Schema.Union([
  ExternalLauncherUnknownEditorError,
  ExternalLauncherUnsupportedEditorError,
  ExternalLauncherCommandNotFoundError,
  ExternalLauncherBrowserSpawnError,
  ExternalLauncherEditorSpawnError,
]);
export type ExternalLauncherError = typeof ExternalLauncherError.Type;

export const isExternalLauncherError = Schema.is(ExternalLauncherError);
