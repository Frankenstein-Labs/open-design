import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as spaShellRoute from '../../app/[[...slug]]/page';

const WEB_ROOT = dirname(fileURLToPath(new URL('../../..', import.meta.url)));

async function loadNextConfig() {
  vi.resetModules();
  return (await import('../../next.config')).default;
}

afterEach(() => {
  delete process.env.OD_WEB_DIST_DIR;
  delete process.env.OD_WEB_OUTPUT_MODE;
  delete process.env.VERCEL;
  vi.resetModules();
});

describe('SPA shell export route', () => {
  it('stays compatible with static export builds', async () => {
    const nextConfig = await loadNextConfig();
    expect(nextConfig.output).toBe('export');
    expect(nextConfig.distDir).toBeUndefined();
    expect('dynamicParams' in spaShellRoute).toBe(false);
    expect(spaShellRoute.generateStaticParams()).toEqual([{ slug: [] }]);
  });

  it('keeps an explicit dist dir override even when static export is selected', async () => {
    const configuredDistDir = resolve(WEB_ROOT, '.tmp', 'vitest-next');
    process.env.OD_WEB_DIST_DIR = configuredDistDir;

    const nextConfig = await loadNextConfig();

    expect(nextConfig.output).toBe('export');
    expect(nextConfig.distDir).toContain('vitest-next');
  });

  it('treats an empty dist dir override as unset for static export builds', async () => {
    process.env.OD_WEB_DIST_DIR = '';

    const nextConfig = await loadNextConfig();

    expect(nextConfig.output).toBe('export');
    expect(nextConfig.distDir).toBeUndefined();
  });

  it('keeps the out/ export on Vercel even when the environment asks for a server runtime', async () => {
    process.env.VERCEL = '1';
    process.env.OD_WEB_OUTPUT_MODE = 'server';
    process.env.OD_WEB_DIST_DIR = resolve(WEB_ROOT, '.tmp', 'vitest-vercel-next');

    const nextConfig = await loadNextConfig();

    expect(nextConfig.output).toBe('export');
    expect(nextConfig.distDir).toBeUndefined();
  });

  it('still honors a server runtime outside Vercel', async () => {
    process.env.OD_WEB_OUTPUT_MODE = 'standalone';

    const nextConfig = await loadNextConfig();

    expect(nextConfig.output).toBe('standalone');
  });
});
