import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';

vi.mock('zingchart', () => {
  const zingchart = {
    render: vi.fn(),
    exec: vi.fn(() => 'exec-result'),
    bind: vi.fn(),
    maps: { viewAll: vi.fn(() => 'maps-result') },
    // a method on the zingchart object that is not `maps` and requires the chart id
    utils: { foo: vi.fn() },
  };
  return { default: zingchart };
});

import zingchart from 'zingchart';
import ZingChartVue from '../../src/ZingChart.vue';

const lineData = () => ({ type: 'line', series: [{ values: [6, 4, 3, 4, 6, 6, 4] }] });
const mountChart = (props = {}, options = {}) =>
  mount(ZingChartVue, { props: { data: lineData(), ...props }, attachTo: document.body, ...options });
const renderArg = () => zingchart.render.mock.calls.at(-1)[0];

describe('ZingChartVue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
    window.ZCVUE = undefined;
  });

  describe('usage', () => {
    it('renders a div and calls zingchart.render on mount', () => {
      const wrapper = mountChart();
      expect(wrapper.element.tagName).toBe('DIV');
      expect(zingchart.render).toHaveBeenCalledTimes(1);
    });

    it('passes the data config object to zingchart', () => {
      const data = lineData();
      mountChart({ data });
      expect(renderArg().data).toEqual(data);
    });

    it('supports a graphset config', () => {
      const data = { graphset: [{ type: 'line', series: [{ values: [1] }] }, { type: 'bar', series: [{ values: [2] }] }] };
      mountChart({ data });
      expect(renderArg().data.graphset).toHaveLength(2);
    });
  });

  describe('id', () => {
    it('uses the provided id as the DOM id and render id', () => {
      const wrapper = mountChart({ id: 'my-chart' });
      expect(wrapper.attributes('id')).toBe('my-chart');
      expect(renderArg().id).toBe('my-chart');
    });

    it('autogenerates an incrementing id when none is provided', () => {
      const a = mountChart();
      const b = mountChart();
      expect(a.attributes('id')).toBe('zingchart-vue-0');
      expect(b.attributes('id')).toBe('zingchart-vue-1');
    });
  });

  describe('output', () => {
    it('defaults to svg', () => {
      mountChart();
      expect(renderArg().output).toBe('svg');
    });

    it('accepts canvas', () => {
      mountChart({ output: 'canvas' });
      expect(renderArg().output).toBe('canvas');
    });
  });

  describe('width and height', () => {
    it('defaults to 100% wide and 480 tall', () => {
      const wrapper = mountChart();
      expect(renderArg().width).toBe('100%');
      expect(renderArg().height).toBe(480);
      expect(wrapper.element.style.width).toBe('100%');
    });

    it('accepts custom string values', () => {
      const wrapper = mountChart({ width: '300px', height: '200px' });
      expect(renderArg().width).toBe('300px');
      expect(renderArg().height).toBe('200px');
      expect(wrapper.element.style.width).toBe('300px');
    });

    it('accepts numeric values', () => {
      mountChart({ width: 300, height: 200 });
      expect(renderArg().width).toBe(300);
      expect(renderArg().height).toBe(200);
    });

    it('resizes when width or height change', async () => {
      const wrapper = mountChart({ id: 'c' });
      await wrapper.setProps({ width: '50%', height: '300px' });
      expect(zingchart.exec).toHaveBeenCalledWith('c', 'resize', expect.objectContaining({ width: '50%' }));
      expect(zingchart.exec).toHaveBeenCalledWith('c', 'resize', expect.objectContaining({ height: '300px' }));
      expect(wrapper.element.style.width).toBe('50%');
      expect(wrapper.element.style.height).toBe('300px');
    });
  });

  describe('series', () => {
    it('overrides the series in the data config', () => {
      const series = [{ values: [1, 2, 3] }];
      mountChart({ series });
      expect(renderArg().data.series).toEqual(series);
    });

    it('calls setseriesdata when the series changes', async () => {
      const wrapper = mountChart({ id: 'c', series: [{ values: [1] }] });
      await wrapper.setProps({ series: [{ values: [2] }] });
      expect(zingchart.exec).toHaveBeenCalledWith('c', 'setseriesdata', expect.any(Object));
    });
  });

  describe('theme', () => {
    it('is passed as the render defaults', () => {
      const theme = { palette: { line: [['#fff']] } };
      mountChart({ theme });
      expect(renderArg().defaults).toEqual(theme);
    });

    it('is omitted when not provided', () => {
      mountChart();
      expect(renderArg()).not.toHaveProperty('defaults');
    });
  });

  describe('modules', () => {
    it('passes a string through', () => {
      mountChart({ modules: 'scalableYAxis' });
      expect(renderArg().modules).toBe('scalableYAxis');
    });

    it('joins an array into a comma separated string', () => {
      mountChart({ modules: ['scalableYAxis', 'depth'] });
      expect(renderArg().modules).toBe('scalableYAxis,depth');
    });

    it('is omitted when not provided', () => {
      mountChart();
      expect(renderArg()).not.toHaveProperty('modules');
    });
  });

  describe('data changes', () => {
    it('updates in place with setdata by default', async () => {
      const wrapper = mountChart({ id: 'c' });
      const data = { type: 'bar', series: [{ values: [1, 2] }] };
      await wrapper.setProps({ data });
      expect(zingchart.exec).toHaveBeenCalledWith('c', 'setdata', { data });
      expect(zingchart.render).toHaveBeenCalledTimes(1);
    });

    it('re-renders on data changes when forceRender is set', async () => {
      const wrapper = mountChart({ id: 'c', forceRender: '' });
      const data = { type: 'bar', series: [{ values: [1, 2] }] };
      await wrapper.setProps({ data });
      expect(zingchart.render).toHaveBeenCalledTimes(2);
      expect(renderArg().data).toEqual(data);
      expect(zingchart.exec).not.toHaveBeenCalledWith('c', 'setdata', expect.anything());
    });
  });

  describe('events', () => {
    it('binds zingchart events with camelCase listeners', () => {
      const complete = vi.fn();
      const nodeMouseover = vi.fn();
      const legendMarkerClick = vi.fn();
      mountChart({ id: 'c' }, { attrs: { onComplete: complete, onNodeMouseover: nodeMouseover, onLegendMarkerClick: legendMarkerClick } });
      const bound = zingchart.bind.mock.calls.map(c => [c[0], c[1]]);
      expect(bound).toContainEqual(['c', 'complete']);
      expect(bound).toContainEqual(['c', 'node_mouseover']);
      expect(bound).toContainEqual(['c', 'legend_marker_click']);
    });

    it('invokes the listener with the zingchart result', () => {
      const complete = vi.fn();
      mountChart({ id: 'c' }, { attrs: { onComplete: complete } });
      const handler = zingchart.bind.mock.calls.find(c => c[1] === 'complete')[2];
      handler({ id: 'c' });
      expect(complete).toHaveBeenCalledWith({ id: 'c' });
    });

    it('ignores listeners that are not zingchart events', () => {
      mountChart({ id: 'c' }, { attrs: { onNotARealEvent: vi.fn() } });
      expect(zingchart.bind).not.toHaveBeenCalled();
    });
  });

  describe('methods', () => {
    it('exposes zingchart methods that run through zingchart.exec', () => {
      const wrapper = mountChart({ id: 'c' });
      const args = { data: { values: [1, 2, 3], text: 'My new plot' } };
      const result = wrapper.vm.addplot(args);
      expect(zingchart.exec).toHaveBeenCalledWith('c', 'addplot', args);
      expect(result).toBe('exec-result');
    });

    it('exposes member (.) methods such as maps without a chart id', () => {
      const wrapper = mountChart();
      const result = wrapper.vm['maps.viewAll']({ value: 55 });
      expect(zingchart.maps.viewAll).toHaveBeenCalledWith({ value: 55 });
      expect(result).toBe('maps-result');
    });
  });

  describe('lifecycle', () => {
    it('destroys the chart on unmount', () => {
      const wrapper = mountChart({ id: 'c' });
      wrapper.unmount();
      expect(zingchart.exec).toHaveBeenCalledWith('c', 'destroy');
    });

    it('creates the global ZCVUE registry', () => {
      mountChart();
      expect(window.ZCVUE).toBeDefined();
      expect(window.ZCVUE.instances).toEqual({});
    });
  });
});
