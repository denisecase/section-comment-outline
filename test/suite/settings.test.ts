// ============================================================
// test/suite/settings.test.ts
// ============================================================
// Updated: 2026-11-30
//
// REQ: Extension settings SHOULD have integration tests.
// WHY: Verify that configuration changes affect registered Outline symbols.
// REQ: Restore original configuration after testing.

import * as assert from "assert";
import * as path from "path";
import * as vscode from "vscode";

import { check } from "./check";

// === Test helpers ===

const fixtureRoot = path.resolve(__dirname, "../../../test/fixtures");
const section = "commentSectionOutline";
const target = vscode.ConfigurationTarget.Global;

async function getSectionNames(filename: string): Promise<string[]> {
  const uri = vscode.Uri.file(path.join(fixtureRoot, filename));

  await vscode.workspace.openTextDocument(uri);

  const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
    "vscode.executeDocumentSymbolProvider",
    uri,
  );

  return (symbols ?? [])
    .filter((symbol) => symbol.detail === "Comment section")
    .map((symbol) => symbol.name);
}

// === Settings tests ===

export async function runSettingsTests(): Promise<void> {
  const extension = vscode.extensions.getExtension(
    "DeniseCase.comment-section-outline",
  );

  assert.ok(extension);
  await extension.activate();

  const config = vscode.workspace.getConfiguration(section);

  const originalEnabled = config.inspect<boolean>("enabled")?.globalValue;
  const originalLanguages = config.inspect<string[]>("languages")?.globalValue;
  const originalFilePatterns =
    config.inspect<string[]>("filePatterns")?.globalValue;

  try {
    await config.update("enabled", true, target);
    await config.update("languages", ["powershell"], target);
    await config.update("filePatterns", [], target);

    await check("enabled setting permits section symbols", async () => {
      assert.deepStrictEqual(await getSectionNames("powershell.ps1"), [
        "Setup",
        "Validate",
        "Complete",
      ]);
    });

    await check("disabled setting suppresses section symbols", async () => {
      await config.update("enabled", false, target);

      assert.deepStrictEqual(await getSectionNames("powershell.ps1"), []);
    });

    await check("re-enabling restores section symbols", async () => {
      await config.update("enabled", true, target);

      assert.deepStrictEqual(await getSectionNames("powershell.ps1"), [
        "Setup",
        "Validate",
        "Complete",
      ]);
    });

    await check("excluded language suppresses section symbols", async () => {
      await config.update("languages", ["python"], target);

      assert.deepStrictEqual(await getSectionNames("powershell.ps1"), []);
    });

    await check("matching file pattern permits section symbols", async () => {
      await config.update("filePatterns", ["**/gitattributes.txt"], target);

      assert.deepStrictEqual(await getSectionNames("gitattributes.txt"), [
        "Core defaults",
        "Named root and metadata files",
        "Programming languages and scripts",
        "Logs and generated runtime output",
      ]);
    });

    await check("nonmatching file pattern suppresses symbols", async () => {
      await config.update("filePatterns", ["**/nonexistent.txt"], target);

      assert.deepStrictEqual(await getSectionNames("gitattributes.txt"), []);
    });
  } finally {
    // Restore original settings even when a test fails.
    await config.update("enabled", originalEnabled, target);
    await config.update("languages", originalLanguages, target);
    await config.update("filePatterns", originalFilePatterns, target);
  }
}
