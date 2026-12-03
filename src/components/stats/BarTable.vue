<template>
  <div class="overflow-x-auto">
    <table class="w-full text-sm">
      <thead>
        <tr class="border-b border-gray-300 text-xs text-gray-500">
          <th class="pb-1.5 pr-4 text-left font-semibold">
            {{ nameHeader }}
            <span
              v-if="subHeader"
              class="font-normal"
            >{{ subHeader }}</span>
          </th>
          <th
            v-if="showBars"
            class="pb-1.5 text-left font-semibold"
          >
            Montant
          </th>
          <th class="pb-1.5 px-2 text-right font-semibold whitespace-nowrap">
            M€
          </th>
          <th class="pb-1.5 px-2 text-right font-semibold whitespace-nowrap">
            % de l'année
          </th>
          <th
            v-if="showCount"
            class="pb-1.5 pl-2 text-right font-semibold"
          >
            Liquidations
          </th>
        </tr>
      </thead>
      <tbody>
        <template
          v-for="(row, i) in rows"
          :key="i"
        >
          <!-- group header (e.g. a government) -->
          <tr
            v-if="row.group"
            class="border-b border-gray-300"
          >
            <td
              :colspan="colspan"
              class="pt-4 pb-1.5 text-[13px] font-semibold text-dark-blue"
            >
              {{ row.group }}
              <span class="font-normal text-gray-500">{{ row.detail }}</span>
            </td>
          </tr>
          <!-- data row: fixed height (h-12) with the name and an optional sub-line, so every row has the same height -->
          <tr
            v-else
            class="h-12 border-b border-gray-100 hover:bg-blue-50/60"
            :class="row.muted ? 'text-gray-500' : 'text-gray-900'"
          >
            <td class="pr-4 py-1 max-w-0 w-[40%]">
              <p
                class="truncate leading-5"
                :title="row.name"
              >
                {{ row.name }}
              </p>
              <p
                v-if="row.flag || row.sub"
                class="truncate leading-4 text-xs"
                :class="row.flag ? 'text-orange-800' : 'text-gray-500'"
                :title="row.flag || row.sub"
              >
                {{ row.flag ? `⚠ ${row.flag}` : row.sub }}
              </p>
            </td>
            <td
              v-if="showBars"
              class="py-1 w-[32%]"
            >
              <div
                class="h-3.5 min-w-[2px] rounded-r"
                :style="{ width: `${(row.amount / maxAmount) * 100}%`, background: row.muted ? CONTEXT : (row.light ? '#8aa3d6' : ACCENT) }"
              />
            </td>
            <td class="px-2 py-1 text-right tabular-nums whitespace-nowrap">
              {{ millions(row.amount) }}
            </td>
            <td class="px-2 py-1 text-right tabular-nums whitespace-nowrap">
              {{ pct(row.amount / total) }}
            </td>
            <td
              v-if="showCount"
              class="pl-2 py-1 text-right tabular-nums whitespace-nowrap"
            >
              {{ num(row.count) }}
            </td>
          </tr>
        </template>
      </tbody>
      <tfoot>
        <tr class="border-t-2 border-gray-300 font-semibold text-gray-900">
          <td class="pt-2">
            {{ totalLabel }}
          </td>
          <td v-if="showBars" />
          <td class="px-2 pt-2 text-right tabular-nums whitespace-nowrap">
            {{ millions(total) }}
          </td>
          <td class="px-2 pt-2 text-right tabular-nums">
            100 %
          </td>
          <td
            v-if="showCount"
            class="pl-2 pt-2 text-right tabular-nums whitespace-nowrap"
          >
            {{ num(totalCount) }}
          </td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>

<script>
import { ACCENT, CONTEXT, millions, pct, num } from './statsConfig.js';

// A ranked table with a bar per row (amount), its share of the year and, optionally, a count.
// rows: [{ name, sub?, flag?, amount, count?, muted?, light? } | { group, detail }]
export default {
  name: 'BarTable',
  props: {
    rows: { type: Array, required: true },
    total: { type: Number, required: true },
    totalCount: { type: Number, default: 0 },
    totalLabel: { type: String, default: 'Total' },
    nameHeader: { type: String, required: true },
    subHeader: { type: String, default: '' },
    showBars: { type: Boolean, default: true },
    showCount: { type: Boolean, default: true }
  },
  data() {
    return { ACCENT, CONTEXT };
  },
  computed: {
    maxAmount() { return Math.max(1, ...this.rows.filter(r => !r.group).map(r => r.amount)); },
    colspan() { return 3 + (this.showBars ? 1 : 0) + (this.showCount ? 1 : 0); }
  },
  methods: { millions, pct, num }
};
</script>
