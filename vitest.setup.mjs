// What jsdom lacks. Nothing in it has a size, so nothing is resized either.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
