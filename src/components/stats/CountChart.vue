<template>
  <div class="relative">
    <svg
      :viewBox="`0 0 ${W} ${H}`"
      class="block w-full h-auto overflow-visible"
      role="img"
      :aria-label="label"
    >
      <g
        v-for="t in ticks"
        :key="t"
      >
        <line
          :x1="M.l"
          :x2="W - M.r"
          :y1="y(t)"
          :y2="y(t)"
          :stroke="t ? GRID : AXIS"
        />
        <text
          :x="M.l - 6"
          :y="y(t) + 4"
          text-anchor="end"
          class="fill-gray-500 text-[12px]"
        >{{ t / 1000 }} k</text>
      </g>
      <g
        v-for="(yr, i) in years"
        :key="yr"
        class="cursor-pointer"
        @mousemove="tip = { x: $event.clientX, y: $event.clientY, year: yr }"
        @mouseleave="tip = null"
        @click="$emit('select', yr)"
      >
        <rect
          :x="M.l + i * bw"
          :y="M.t"
          :width="bw"
          :height="ih"
          fill="transparent"
        />
        <path
          :d="bar(i, counts[yr])"
          :fill="yr === selectedYear ? ACCENT : CONTEXT"
        />
        <text
          v-if="yr === selectedYear"
          :x="cx(i)"
          :y="y(counts[yr]) - 6"
          text-anchor="middle"
          class="fill-gray-900 font-semibold text-[12.5px]"
        >{{ num(counts[yr]) }}</text>
        <text
          :x="cx(i)"
          :y="H - 8"
          text-anchor="middle"
          :class="yr === selectedYear ? 'fill-gray-900 font-semibold text-[12.5px]' : 'fill-gray-500 text-[12px]'"
        >{{ yr }}</text>
      </g>
      <!-- note on the last bar, e.g. a jump due to a different splitting of payments -->
      <template v-if="note">
        <text
          v-for="(line, k) in note"
          :key="k"
          :x="cx(years.length - 1) - bw * 0.4"
          :y="y(counts[years[years.length - 1]]) + 22 + k * 14"
          text-anchor="end"
          class="fill-gray-500 italic text-[11.5px]"
        >{{ line }}</text>
      </template>
    </svg>
    <div
      v-if="tip"
      class="pointer-events-none fixed z-30 rounded bg-gray-900 px-2.5 py-1.5 text-xs text-white shadow"
      :style="{ left: tip.x + 14 + 'px', top: tip.y + 14 + 'px' }"
    >
      <p class="font-semibold">
        {{ tip.year }}
      </p>
      <p>{{ num(counts[tip.year]) }} liquidations</p>
      <p class="italic opacity-80">
        Cliquer pour le détail de l'année
      </p>
    </div>
  </div>
</template>

<script>
import { ACCENT, CONTEXT, GRID, AXIS, num } from './statsConfig.js';

// Number of liquidations per year; the selected year in the accent colour, the others in grey.
export default {
  name: 'CountChart',
  props: {
    years: { type: Array, required: true },
    counts: { type: Object, required: true }, // { year: count }
    selectedYear: { type: Number, required: true },
    note: { type: Array, default: null }, // lines of text shown beside the last bar
    label: { type: String, default: '' }
  },
  emits: ['select'],
  data() {
    return { W: 440, H: 300, M: { l: 44, r: 6, t: 22, b: 30 }, tip: null, ACCENT, CONTEXT, GRID, AXIS };
  },
  computed: {
    iw() { return this.W - this.M.l - this.M.r; },
    ih() { return this.H - this.M.t - this.M.b; },
    bw() { return this.iw / this.years.length; },
    yMax() { return Math.ceil(Math.max(...Object.values(this.counts)) * 1.1 / 50000) * 50000; },
    ticks() { return Array.from({ length: this.yMax / 50000 + 1 }, (_, i) => i * 50000); }
  },
  methods: {
    num,
    y(v) { return this.M.t + this.ih - v / this.yMax * this.ih; },
    cx(i) { return this.M.l + i * this.bw + this.bw / 2; },
    // Bar from the baseline with 4px rounded top corners.
    bar(i, v) {
      const w = this.bw * 0.6, x0 = this.cx(i) - w / 2, base = this.M.t + this.ih, top = this.y(v);
      if (base - top < 4) return `M${x0},${base}V${top}h${w}V${base}Z`;
      return `M${x0},${base}V${top + 4}q0,-4 4,-4h${w - 8}q4,0 4,4V${base}Z`;
    }
  }
};
</script>
