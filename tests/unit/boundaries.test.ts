import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const lint = async (code: string, filePath: string): Promise<(string | null)[]> => {
  const eslint = new ESLint();
  const results = await eslint.lintText(code, { filePath });
  const first = results[0];
  if (!first) {
    throw new Error('ESLint no devolvió resultados');
  }
  return first.messages.map((message) => message.ruleId);
};

describe('límites de arquitectura', () => {
  it('el dominio no puede importar adaptadores', async () => {
    const rules = await lint(
      "import { BrowserClock } from '../adapters/clock/browser-clock';\nexport const clock = BrowserClock;\n",
      'src/core/forbidden-import.ts',
    );

    expect(rules).toContain('boundaries/dependencies');
  });

  it('la aplicación no puede importar composición', async () => {
    const rules = await lint(
      "import { createContainer } from '../composition/container';\nexport const boot = createContainer;\n",
      'src/application/forbidden-import.ts',
    );

    expect(rules).toContain('boundaries/dependencies');
  });
});
