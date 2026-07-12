import { describe, expect, it, vi } from "vite-plus/test";

import { openBrowserOpenTargetUrl, resolveBrowserOpenTargetUrl } from "../../browser/openTargetUrl";

describe("resolveBrowserOpenTargetUrl", () => {
  it("substitutes workspace placeholders in a configured browser URL template", () => {
    expect(
      resolveBrowserOpenTargetUrl("https://code.example.com/?folder={workspacePathEncoded}", {
        workspacePath: "/srv/projects/t3 code",
      }),
    ).toBe("https://code.example.com/?folder=%2Fsrv%2Fprojects%2Ft3%20code");

    expect(
      resolveBrowserOpenTargetUrl("https://code.example.com/workspace/{workspaceBasename}", {
        workspacePath: "/srv/projects/t3 code",
      }),
    ).toBe("https://code.example.com/workspace/t3%20code");
  });

  it("substitutes target and relative path placeholders", () => {
    expect(
      resolveBrowserOpenTargetUrl(
        "https://code.example.com/open?folder={workspacePathEncoded}&file={relativePathEncoded}",
        {
          workspacePath: "/srv/projects/t3code",
          targetPath: "/srv/projects/t3code/src/index.ts",
          relativePath: "src/index.ts",
        },
      ),
    ).toBe("https://code.example.com/open?folder=%2Fsrv%2Fprojects%2Ft3code&file=src%2Findex.ts");

    expect(
      resolveBrowserOpenTargetUrl("https://code.example.com/file/{targetBasename}", {
        workspacePath: "/srv/projects/t3code",
        targetPath: "/srv/projects/t3code/src/index.ts",
      }),
    ).toBe("https://code.example.com/file/index.ts");
  });

  it("rejects unsupported placeholders and invalid URLs", () => {
    expect(() =>
      resolveBrowserOpenTargetUrl("https://code.example.com/?folder={typo}", {
        workspacePath: "/srv/projects/t3code",
      }),
    ).toThrow();

    expect(() =>
      resolveBrowserOpenTargetUrl("/workspace/{workspaceBasename}", {
        workspacePath: "/srv/projects/t3code",
      }),
    ).toThrow();
  });

  it("opens the configured browser target in a new browser tab", () => {
    const open = vi.fn(() => ({}));

    const result = openBrowserOpenTargetUrl({
      open,
      template: "https://code.example.com/?folder={workspacePathEncoded}",
      context: { workspacePath: "/srv/projects/t3code" },
    });

    expect(result).toEqual({
      ok: true,
      url: "https://code.example.com/?folder=%2Fsrv%2Fprojects%2Ft3code",
    });
    expect(open).toHaveBeenCalledWith(
      "https://code.example.com/?folder=%2Fsrv%2Fprojects%2Ft3code",
      "_blank",
      "noopener,noreferrer",
    );
  });
});
