import { sum } from 'lodash';
import { dateTime } from '@grafana/data';

self.onmessage = async (event: MessageEvent<number>) => {
  const { double } = await import('./lazy');
  self.postMessage({ lazy: double(event.data), lodash: sum([1, 2]), grafanaData: dateTime(0).toISOString() });
};
