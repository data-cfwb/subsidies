<template>
  <div class="relative">
    <svg
      :viewBox="`0 0 ${W} ${H}`"
      class="block w-full h-auto overflow-visible"
      role="img"
      :aria-label="label"
    >
      <!-- selected year -->
      <rect
        :x="x(selectedYear) - colW / 2"
        :y="M.t - 6"
        :width="colW"
        :height="ih + 6"
        rx="6"
        fill="#eef2fb"
      />
      <!-- grid -->
      <g
        v-for="t in ticks"
        :key="t"
      >
        <line
          :x1="M.l"
          :x2="M.l + iw"
          :y1="y(t)"
          :y2="y(t)"
          :stroke="t ? GRID : AXIS"
        />
        <text
          :x="M.l - 8"
          :y="y(t) + 4"
          text-anchor="end"
          class="fill-gray-500 text-[12px]"
        >{{ t / 1e9 }} Md</text>
      </g>
      <text
        v-for="yr in years"
        :key="`x${yr}`"
        :x="x(yr)"
        :y="H - 8"
        text-anchor="middle"
        :class="yr === selectedYear ? 'fill-gray-900 font-semibold text-[12.5px]' : 'fill-gray-500 text-[12px]'"
      >{{ yr }}</text>
      <!-- constant euros (context), then current euros (accent) -->
      <path
        :d="path(real)"
        fill="none"
        :stroke="CONTEXT"
        stroke-width="2.5"
        stroke-dasharray="6 4"
      />
      <path
        :d="path(nominal)"
        fill="none"
        :stroke="ACCENT"
        stroke-width="2.5"
      />
      <template
        v-for="yr in years"
        :key="`p${yr}`"
      >
        <circle
          v-if="Number.isFinite(real[yr])"
          :cx="x(yr)"
          :cy="y(real[yr])"
          :r="yr === selectedYear ? 5.5 : 4"
          :fill="CONTEXT"
          stroke="#fff"
          stroke-width="2"
        />
        <circle
          :cx="x(yr)"
          :cy="y(nominal[yr])"
          :r="yr === selectedYear ? 5.5 : 4"
          :fill="ACCENT"
          stroke="#fff"
          stroke-width="2"
        />
      </template>
      <!-- direct labels -->
      <text
        :x="x(lastYear) + 10"
        :y="y(nominal[lastYear]) + 4"
        class="fill-gray-900 font-semibold text-[12.5px]"
      >Euros courants</text>
      <text
        v-if="Number.isFinite(real[lastYear])"
        :x="x(lastYear) + 10"
        :y="y(real[lastYear]) + 4"
        class="fill-gray-700 text-[12.5px]"
      >Euros {{ baseYear }}</text>
      <!-- hit areas -->
      <rect
        v-for="yr in years"
        :key="`h${yr}`"
        :x="x(yr) - colW / 2"
        :y="M.t"
        :width="colW"
        :height="ih"
        fill="transparent"
        class="cursor-pointer"
        @mousemove="show($event, yr)"
        @mouseleave="tip = null"
        @click="$emit('select', yr)"
      />
    </svg>
    <div
      v-if="tip"
      class="pointer-events-none fixed z-30 rounded bg-gray-900 px-2.5 py-1.5 text-xs text-white shadow"
      :style="{ left: tip.x + 14 + 'px', top: tip.y + 14 + 'px' }"
    >
      <p class="font-semibold">
        {{ tip.year }}
      </p>
      <p>Euros courants : {{ billions(nominal[tip.year]) }}</p>
      <p v-if="Number.isFinite(real[tip.year])">
        Euros {{ baseYear }} : {{ billions(real[tip.year]) }}
      </p>
      <p class="italic opacity-80">
        Cliquer pour le détail de l'année
      </p>
    </div>
  </div>
</template>

<script>
import { ACCENT, CONTEXT, GRID, AXIS, billions } from './statsConfig.js';

// Total amount per year in current and constant euros, on one axis starting at zero.
export default {
  name: 'TotalAmountChart',
  props: {
    years: { type: Array, required: true },
    nominal: { type: Object, required: true }, // { year: amount }
    real: { type: Object, required: true }, // { year: amount in constant euros }
    baseYear: { type: Number, required: true },
    selectedYear: { type: Number, required: true },
    label: { type: String, default: '' }
  },
  emits: ['select'],
  data() {
    return { W: 640, H: 300, M: { l: 48, r: 118, t: 16, b: 30 }, tip: null, ACCENT, CONTEXT, GRID, AXIS };
  },
  computed: {
    iw() { return this.W - this.M.l - this.M.r; },
    ih() { return this.H - this.M.t - this.M.b; },
    colW() { return this.iw / Math.max(1, this.years.length - 1); },
    lastYear() { return this.years[this.years.length - 1]; },
    yMax() { return Math.ceil(Math.max(...Object.values(this.nominal)) * 1.05 / 1e9) * 1e9; },
    ticks() { return Array.from({ length: this.yMax / 1e9 + 1 }, (_, i) => i * 1e9); }
  },
  methods: {
    billions,
    x(yr) { return this.M.l + this.years.indexOf(yr) / Math.max(1, this.years.length - 1) * this.iw; },
    y(v) { return this.M.t + this.ih - v / this.yMax * this.ih; },
    // Years without a value (e.g. no price index yet) are skipped.
    path(values) { return this.years.filter(yr => Number.isFinite(values[yr])).map((yr, i) => `${i ? 'L' : 'M'}${this.x(yr)},${this.y(values[yr])}`).join(''); },
    show(ev, yr) { this.tip = { x: ev.clientX, y: ev.clientY, year: yr }; }
  }
};
</script>
