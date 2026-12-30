export default {
  stories: ['../assets/js/app/mads-cmv/components/**/*.stories.jsx'],
  framework: '@storybook/react-vite',
  core: { disableTelemetry: true },

  // Storybook starts from vite.config.mjs. Take out what is only for the pages
  // of Django.
  viteFinal: ({ base, plugins, build, ...config }) => {
    const { license, manifest, rolldownOptions, ...otherBuild } = build ?? {};
    const { input, ...otherOptions } = rolldownOptions ?? {};
    return {
      ...config,
      base: './',
      plugins: plugins
        .flat(Infinity)
        .filter((plugin) => plugin?.name !== 'complete-licenses'),
      build: { ...otherBuild, rolldownOptions: otherOptions },
    };
  },
};
