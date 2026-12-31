// jsdom has no Worker. Mock '@grafana/plugin-worker' in a test to send messages back.
export class PluginWorker extends EventTarget {
  onmessage = null;
  onmessageerror = null;
  onerror = null;
  postMessage() {}
  terminate() {}
}
