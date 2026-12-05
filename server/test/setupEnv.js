/** Preload hook for Node test runner so logger stays quiet by default during tests. */
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = "test";
}
