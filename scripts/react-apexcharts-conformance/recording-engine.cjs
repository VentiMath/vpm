// Deliberately draw nothing: the benchmark measures React and the adapter.
// Keep observable chart state so a lost update cannot look like a speedup.
module.exports = class RecordingEngine {
  constructor(element, config) {
    this.element = element;
    this.w = { config };
    this.opts = config;
  }
  render() {
    this.element.engine = this;
    return Promise.resolve();
  }
  updateOptions(config) {
    this.w.config = { ...this.w.config, ...config };
    this.opts = this.w.config;
    return Promise.resolve();
  }
  updateSeries(series) {
    this.w.config.series = series;
    return Promise.resolve();
  }
  destroy() {
    delete this.element.engine;
  }
};
