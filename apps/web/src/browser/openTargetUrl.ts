const PLACEHOLDER_PATTERN = /\{([^{}]+)\}/g;

type BrowserOpen = (url: string, target?: string, features?: string) => unknown;

export interface BrowserOpenTargetUrlContext {
  readonly workspacePath: string;
  readonly targetPath?: string | null;
  readonly relativePath?: string | null;
}

export function basename(path: string): string {
  return path.split(/[\\/]/).findLast(Boolean) ?? path;
}

export function resolveBrowserOpenTargetUrl(
  template: string,
  context: BrowserOpenTargetUrlContext,
): string {
  const targetPath = context.targetPath ?? context.workspacePath;
  const replacements: Record<string, string> = {
    workspacePath: encodeURI(context.workspacePath),
    workspacePathEncoded: encodeURIComponent(context.workspacePath),
    workspaceBasename: encodeURIComponent(basename(context.workspacePath)),
    targetPath: encodeURI(targetPath),
    targetPathEncoded: encodeURIComponent(targetPath),
    targetBasename: encodeURIComponent(basename(targetPath)),
    relativePath: encodeURI(context.relativePath ?? ""),
    relativePathEncoded: encodeURIComponent(context.relativePath ?? ""),
  };

  const resolved = template.replace(PLACEHOLDER_PATTERN, (match, placeholder: string) => {
    const replacement = replacements[placeholder];
    if (replacement === undefined) {
      throw new Error(`Unsupported placeholder: ${match}`);
    }
    return replacement;
  });

  return new URL(resolved).toString();
}

export function openBrowserOpenTargetUrl({
  open,
  template,
  context,
}: {
  readonly open: BrowserOpen;
  readonly template: string;
  readonly context: BrowserOpenTargetUrlContext;
}):
  | { readonly ok: true; readonly url: string }
  | {
      readonly ok: false;
      readonly url: string | null;
      readonly reason: "invalid-url" | "popup-blocked";
    } {
  let url: string;
  try {
    url = resolveBrowserOpenTargetUrl(template, context);
  } catch {
    return { ok: false, url: null, reason: "invalid-url" };
  }

  return open(url, "_blank", "noopener,noreferrer")
    ? { ok: true, url }
    : { ok: false, url, reason: "popup-blocked" };
}
