import {readFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';

// Bundled only by isolated component fixtures. Turn off the explicit legacy
// admission before observing any modern or unknown production behavior.
export const fixtureLegacyLayoutSource = `
  import {NativePanelOwner, type PaneLayout} from './features/preview/native-panel-owner';
  class FixtureLegacyLayoutOwner extends NativePanelOwner {
    legacy = true;
    override layout(...args: Parameters<NativePanelOwner['layout']>): PaneLayout {
      return this.legacy ? 'legacy-qualified' : super.layout(...args);
    }
  }
  Object.assign(window, {FixtureLegacyLayoutOwner, FixtureProductionLayoutOwner: NativePanelOwner});
`;

// The registered explorer constructs its owner internally. Wrap that single
// module in the fixture bundle and admit only declared synthetic workspaces.
export function legacyLayoutFixturePlugin(root, workspaces) {
  const sourcePath = resolve(root, 'packages/explorer-ui/src/features/preview/native-panel-owner.ts');
  return {
    name: 'legacy-layout-fixture',
    setup(build) {
      build.onLoad({filter: /native-panel-owner\.ts$/}, async ({path}) => {
        if (resolve(path) !== sourcePath) return;
        const source = await readFile(path, 'utf8');
        const declaration = 'export class NativePanelOwner {';
        if (source.split(declaration).length !== 2) throw Error('NativePanelOwner fixture seam changed');
        const subclass = `
          const fixtureWorkspaces: Context[] = ${JSON.stringify(workspaces)};
          export class NativePanelOwner extends ProductionNativePanelOwner {
            override layout(context?: Context): PaneLayout {
              if (context && document.documentElement.hasAttribute('data-opswolf-test-legacy-layout') &&
                  fixtureWorkspaces.some(workspace => workspace.rootPath === context.rootPath && workspace.threadId === context.threadId)) {
                return 'legacy-qualified';
              }
              return super.layout(context);
            }
          }
        `;
        return {contents: source.replace(declaration, 'class ProductionNativePanelOwner {') + subclass, loader: 'ts', resolveDir: dirname(path)};
      });
    },
  };
}
