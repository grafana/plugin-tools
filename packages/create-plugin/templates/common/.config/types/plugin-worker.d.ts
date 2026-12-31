declare module '@grafana/plugin-worker' {
  /**
   * Starts a web worker from a plugin, also when the plugin is served from a CDN.
   *
   * @experimental May change or be removed in any create-plugin release.
   */
  export class PluginWorker extends Worker {
    constructor(url: URL, options?: Omit<WorkerOptions, 'type'>);
  }
}
