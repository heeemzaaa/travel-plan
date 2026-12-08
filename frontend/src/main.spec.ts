const bootstrapApplication = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));

vi.mock('@angular/platform-browser', () => ({ bootstrapApplication }));

describe('application bootstrap', () => {
  it('boots the root app with the configured providers', async () => {
    await import('./main');
    const [{ App }, { appConfig }] = await Promise.all([import('./app/app'), import('./app/app.config')]);

    expect(bootstrapApplication).toHaveBeenCalledWith(App, appConfig);
    expect(appConfig.providers).toHaveLength(3);
  });
});
