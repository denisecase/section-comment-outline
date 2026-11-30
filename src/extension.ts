import * as vscode from "vscode";
import { SectionSymbolProvider } from "./sectionSymbolProvider";

export function activate(context: vscode.ExtensionContext): void {
  const provider = new SectionSymbolProvider();
  let registration: vscode.Disposable | undefined;

  const register = (): void => {
    registration?.dispose();

    const config = vscode.workspace.getConfiguration("commentSectionOutline");
    const languages = config.get<string[]>("languages", []);
    const patterns = config.get<string[]>("filePatterns", []);

    const selector: vscode.DocumentSelector = [
      ...languages.map((language) => ({ scheme: "file", language })),
      ...patterns.map((pattern) => ({ scheme: "file", pattern })),
    ];

    registration = vscode.languages.registerDocumentSymbolProvider(
      selector,
      provider,
    );
  };

  register();

  context.subscriptions.push(
    {
      dispose: (): void => {
        registration?.dispose();
      },
    },
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration("commentSectionOutline")) {
        register();
      }
    }),
  );
}

export function deactivate(): void {}
