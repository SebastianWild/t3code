import { describe, expect, it } from "vite-plus/test";
import * as Schema from "effect/Schema";

import { BrowserOpenTarget, EditorId, LaunchEditorInput } from "./editor.ts";

const decodeEditorId = Schema.decodeUnknownSync(EditorId);
const decodeLaunchEditorInput = Schema.decodeUnknownSync(LaunchEditorInput);
const decodeBrowserOpenTarget = Schema.decodeUnknownSync(BrowserOpenTarget);

describe("EditorId", () => {
  it("does not accept browser URL targets as local editor targets", () => {
    expect(() => decodeEditorId("vscode-web")).toThrow();
  });

  it("continues to accept existing local editor targets", () => {
    expect(decodeLaunchEditorInput({ cwd: "/tmp/workspace", editor: "vscode" })).toEqual({
      cwd: "/tmp/workspace",
      editor: "vscode",
    });
  });
});

describe("BrowserOpenTarget", () => {
  it("accepts a valid browser URL target", () => {
    expect(
      decodeBrowserOpenTarget({
        id: "vscode-web",
        label: "VS Code Web",
        urlTemplate: "https://code.example.com/?folder={workspacePathEncoded}",
        enabled: true,
      }),
    ).toEqual({
      id: "vscode-web",
      label: "VS Code Web",
      urlTemplate: "https://code.example.com/?folder={workspacePathEncoded}",
      enabled: true,
    });
  });

  it("defaults browser URL targets to enabled", () => {
    expect(
      decodeBrowserOpenTarget({
        id: "code-server",
        label: "code-server",
        urlTemplate: "https://code.example.com/workspace/{workspaceBasename}",
      }).enabled,
    ).toBe(true);
  });

  it("rejects invalid browser URL target IDs", () => {
    expect(() =>
      decodeBrowserOpenTarget({
        id: "1bad",
        label: "code-server",
        urlTemplate: "https://code.example.com/?folder={workspacePathEncoded}",
      }),
    ).toThrow();
  });

  it("rejects blank browser URL target labels and templates", () => {
    expect(() =>
      decodeBrowserOpenTarget({
        id: "code-server",
        label: "   ",
        urlTemplate: "https://code.example.com/?folder={workspacePathEncoded}",
      }),
    ).toThrow();

    expect(() =>
      decodeBrowserOpenTarget({
        id: "code-server",
        label: "code-server",
        urlTemplate: "   ",
      }),
    ).toThrow();
  });

  it("rejects unsupported placeholders and invalid URL templates", () => {
    expect(() =>
      decodeBrowserOpenTarget({
        id: "code-server",
        label: "code-server",
        urlTemplate: "https://code.example.com/?folder={unknown}",
      }),
    ).toThrow();

    expect(() =>
      decodeBrowserOpenTarget({
        id: "code-server",
        label: "code-server",
        urlTemplate: "/workspace/{workspaceBasename}",
      }),
    ).toThrow();
  });
});
