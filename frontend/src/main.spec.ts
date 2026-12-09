const bootstrapApplication = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));

vi.mock('@angular/platform-browser', () => ({ bootstrapApplication }));

describe('application bootstrap', () => {
  // The first (cold) run has to compile the whole Angular app, which can take
  // longer than Vitest's default 5 seconds. Give this test more time.
  it('boots the root app with the configured providers', { timeout: 30000 }, async () => {
    await import('./main');
    const [{ App }, { appConfig }] = await Promise.all([import('./app/app'), import('./app/app.config')]);

    expect(bootstrapApplication).toHaveBeenCalledWith(App, appConfig);
    expect(appConfig.providers).toHaveLength(3);
  });
});
