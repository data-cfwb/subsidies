<template>
  <HeaderPartial
    title="Statistiques"
    subtitle="Les subventions de la Fédération Wallonie-Bruxelles en chiffres"
  />
  <main>
    <!-- Fixed table-of-contents on very wide screens (avoids scrolling back up). -->
    <nav
      v-if="data_loaded"
      class="hidden 2xl:flex flex-col gap-1 fixed right-6 top-28 z-20 text-sm"
    >
      <a
        v-for="link in menu"
        :key="link.href"
        :href="link.href"
        class="rounded px-3 py-1 text-gray-600 hover:bg-blue-50 hover:text-dark-blue"
      >
        {{ link.label }}
      </a>
    </nav>

    <div
      v-if="data_loaded"
      class="mx-auto max-w-7xl px-6 lg:px-8 mt-8"
    >
      <!-- How to read the page -->
      <div class="mb-6 rounded-lg border border-gray-200 bg-white/70 px-4 py-3 text-sm text-gray-700">
        <strong class="text-dark-blue">Comment lire cette page.</strong>
        L'évolution d'une année à l'autre se lit sur les <strong>totaux</strong>. Le détail par compétence ou par
        ministre se lit <strong>une année à la fois</strong> : des dépenses passent d'une compétence à l'autre et les
        portefeuilles ministériels changent avec chaque gouvernement, une compétence qui « baisse » a donc souvent
        seulement été déplacée.
      </div>

      <!-- In-page menu (all screen sizes) -->
      <nav class="mb-6 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span class="text-gray-400">Sur cette page :</span>
        <a
          v-for="link in menu"
          :key="link.href"
          :href="link.href"
          class="text-light-blue hover:text-dark-blue underline"
        >
          {{ link.label }}
        </a>
      </nav>

      <!-- ===================== 1. Totals over time ===================== -->
      <p
        id="evolution"
        class="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 scroll-mt-6"
      >
        1 · L'évolution des totaux, {{ firstYear }} à {{ lastYear }}
      </p>
      <div class="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 mb-4">
        <section class="bg-white rounded-lg shadow-sm p-6">
          <h2 class="text-lg font-semibold text-dark-blue leading-snug">
            {{ titles.total }}
          </h2>
          <p class="text-sm text-gray-500 mb-4">
            Somme des subventions liquidées par année, en milliards d'euros. Cliquer une année pour en voir le détail
            plus bas.
          </p>
          <TotalAmountChart
            :years="years"
            :nominal="amountByYear"
            :real="realByYear"
            :base-year="CPI_BASE_YEAR"
            :selected-year="year"
            :label="titles.total"
            @select="selectYear"
          />
          <p class="text-xs text-gray-500 mt-4 border-t border-gray-100 pt-2">
            ⚠️ Euros {{ CPI_BASE_YEAR }} : montants divisés par l'indice des prix à la consommation (Statbel, moyenne
            annuelle). 2020 : la compétence Éducation tombe à {{ educationDip }}, à vérifier dans la source.
          </p>
        </section>
        <section class="bg-white rounded-lg shadow-sm p-6">
          <h2 class="text-lg font-semibold text-dark-blue leading-snug">
            {{ titles.count }}
          </h2>
          <p class="text-sm text-gray-500 mb-4">
            Nombre de liquidations (paiements) par année.
          </p>
          <CountChart
            :years="years"
            :counts="countByYear"
            :selected-year="year"
            :note="countJump ? countJump.note : null"
            :label="titles.count"
            @select="selectYear"
          />
          <p class="text-xs text-gray-500 mt-4 border-t border-gray-100 pt-2">
            ⚠️ Une subvention peut être payée en plusieurs fois : le nombre de liquidations dépend de la façon dont
            les paiements sont découpés, pas seulement du nombre de bénéficiaires.
          </p>
        </section>
      </div>

      <!-- ===================== 2. Year selector ===================== -->
      <div class="sticky top-0 z-10 -mx-2 mb-4 flex flex-wrap items-center gap-3 border-b border-blue-100 bg-blue-50 px-2 py-3">
        <span class="font-semibold text-dark-blue">2 · Le détail de l'année</span>
        <div
          class="inline-flex overflow-hidden rounded-lg border border-gray-300 bg-white"
          role="group"
          aria-label="Année"
        >
          <button
            v-for="y in years"
            :key="y"
            type="button"
            :aria-pressed="y === year"
            class="border-r border-gray-200 last:border-r-0 px-3.5 py-1.5 text-sm tabular-nums leading-tight"
            :class="y === year ? 'bg-dark-blue text-white font-semibold' : 'text-gray-800 hover:bg-blue-50'"
            @click="selectYear(y)"
          >
            {{ y }}
            <span
              v-if="ELECTION_YEARS.includes(y)"
              class="block text-[10px] leading-none opacity-75"
            >élections</span>
          </button>
        </div>
        <span
          v-if="isElectionYear"
          class="text-sm text-gray-500"
        >
          Année d'élections : deux gouvernements se succèdent en {{ year }}.
        </span>
      </div>

      <!-- Key figures of the year, each with its reference -->
      <div class="mb-6 grid grid-cols-1 md:grid-cols-3 rounded-lg bg-white shadow-sm divide-y md:divide-y-0 md:divide-x divide-gray-200">
        <div
          v-for="kpi in kpis"
          :key="kpi.label"
          class="px-6 py-4"
        >
          <p class="text-sm text-gray-500">
            {{ kpi.label }}
          </p>
          <p class="text-3xl font-bold tabular-nums text-gray-900">
            {{ kpi.value }}
          </p>
          <p class="text-sm text-gray-500">
            <template v-if="kpi.change !== null">
              <strong class="text-gray-900">{{ kpi.change }}</strong> par rapport à {{ previousYear }}
            </template>
            <template v-else>
              Première année disponible
            </template>
          </p>
        </div>
      </div>

      <!-- Competences of the year -->
      <section
        id="competences"
        class="bg-white rounded-lg shadow-sm p-6 mb-6 scroll-mt-24"
      >
        <h2 class="text-lg font-semibold text-dark-blue leading-snug">
          {{ titles.competences }}
        </h2>
        <p class="text-sm text-gray-500 mb-4">
          Somme des subventions par compétence en {{ year }}, en millions d'euros courants, de la plus grosse à la plus
          petite. Sous chaque compétence, le ou les ministres qui l'ont gérée cette année-là.
        </p>
        <BarTable
          :rows="competenceRows.rows"
          :total="competenceRows.total"
          :total-count="competenceRows.count"
          :total-label="`Total ${year}`"
          name-header="Compétence"
          sub-header="et ministre(s)"
        />
        <p class="text-xs text-gray-500 mt-4 border-t border-gray-100 pt-2">
          ⚠️ Les compétences renommées sont regroupées sous leur libellé le plus récent. Le classement d'une même
          dépense peut changer d'une année à l'autre : comparez la structure de chaque année, pas l'évolution d'une
          compétence.
        </p>
      </section>

      <!-- Ministers of the year, grouped by government -->
      <section
        id="ministres"
        class="bg-white rounded-lg shadow-sm p-6 mb-6 scroll-mt-24"
      >
        <h2 class="text-lg font-semibold text-dark-blue leading-snug">
          {{ titles.ministres }}
        </h2>
        <p class="text-sm text-gray-500 mb-4">
          Somme des subventions par ministre de tutelle en {{ year }}, en millions d'euros courants. Sous chaque
          ministre, ses principales compétences cette année-là.
        </p>
        <p
          v-if="ministreRows.transitionNote"
          class="mb-4 rounded-r border-l-4 border-orange-400 bg-orange-50 px-3 py-2 text-sm text-orange-900"
        >
          {{ ministreRows.transitionNote }}
        </p>
        <BarTable
          :rows="ministreRows.rows"
          :total="ministreRows.total"
          :total-label="`Total ${year}`"
          :show-count="false"
          name-header="Ministre"
          sub-header="et principales compétences"
        />
        <p class="text-xs text-gray-500 mt-4 border-t border-gray-100 pt-2">
          ⚠️ Un ministre n'est présenté qu'au sein de son gouvernement : les portefeuilles changent à chaque
          législature (et parfois en cours de législature), donc un montant par ministre ne se compare pas d'un
          gouvernement à l'autre. Le ministre est celui que le cadastre associe à chaque subvention.
        </p>
      </section>

      <!-- Beneficiaries of the year -->
      <section
        id="beneficiaires"
        class="bg-white rounded-lg shadow-sm p-6 mb-6 scroll-mt-24"
      >
        <h2 class="text-lg font-semibold text-dark-blue leading-snug">
          {{ titles.beneficiaires }}
        </h2>
        <div class="my-3 flex flex-wrap items-baseline gap-4">
          <span class="text-5xl font-bold leading-none text-[#274ea7]">{{ beneficiaryRows.moralShare }}</span>
          <span class="text-sm text-gray-500">
            des montants de {{ year }} vont à des <strong class="text-gray-700">personnes morales</strong>
            (ASBL, communes, écoles, universités…).
          </span>
        </div>
        <div class="max-w-3xl">
          <BarTable
            :rows="beneficiaryRows.rows"
            :total="beneficiaryRows.total"
            :total-count="beneficiaryRows.count"
            :total-label="`Total ${year}`"
            :show-bars="false"
            name-header="Type de bénéficiaire"
          />
        </div>
        <p class="text-xs text-gray-500 mt-4 border-t border-gray-100 pt-2">
          ⚠️ Type de bénéficiaire tel que codé dans le cadastre ; « Inconnu » exclu. Un montant qui varie fortement
          d'une année à l'autre est signalé « à vérifier » (probable changement de codage).
        </p>
      </section>

      <!-- Sources -->
      <section
        id="sources"
        class="bg-white rounded-lg shadow-sm p-6 mb-6 scroll-mt-24"
      >
        <h2 class="text-lg font-semibold text-dark-blue mb-4">
          Sources des données
        </h2>
        <p class="text-sm text-gray-600 mb-3">
          Les sources de ces données sont accessibles à travers les différents exports possibles sur ODWB :
        </p>
        <ul class="list-disc pl-5 space-y-1 text-sm">
          <li
            v-for="y in years"
            :key="y"
          >
            <a
              :href="`https://www.odwb.be/explore/dataset/fwb-cadastre-des-subventions-${y}/`"
              target="_blank"
              rel="noopener"
              class="text-light-blue hover:text-dark-blue underline"
            >
              Cadastre des subventions {{ y }}
            </a>
          </li>
        </ul>
        <p class="text-sm text-gray-600 mt-3">
          Euros constants : indice des prix à la consommation, moyenne annuelle,
          <a
            href="https://statbel.fgov.be/fr/open-data/indice-des-prix-la-consommation-et-indice-sante"
            target="_blank"
            rel="noopener"
            class="text-light-blue hover:text-dark-blue underline"
          >Statbel</a>.
        </p>
      </section>
    </div>

    <div v-else>
      <LoadingFwb />
    </div>
  </main>
</template>

<script>
import axios from 'axios';
import { API_BASE } from '@/config.js';
import TotalAmountChart from '@/components/stats/TotalAmountChart.vue';
import CountChart from '@/components/stats/CountChart.vue';
import BarTable from '@/components/stats/BarTable.vue';
import {
  CPI, CPI_BASE_YEAR, GOVERNMENTS, ELECTION_YEARS,
  billions, millionsEur, num, pct, pctSigned, signed, sum, sumBy, titleCase, cleanBeneficiary
} from '@/components/stats/statsConfig.js';

// Competences shown one by one; the rest is merged into a grey "Autres" row.
const TOP_COMPETENCES = 12;
// Beneficiary type excluded from all beneficiary views.
const HIDDEN_BENEFICIARY = 'Inconnu';
// A year-on-year ratio above x (or below 1/x) is flagged as "to check in the source".
const ANOMALY_RATIO = 5;
// Amounts below this are left out of the minister and portfolio lists (rounding noise).
const MIN_AMOUNT = 0.05e6;

export default {
  name: 'StatsLayout',
  components: { TotalAmountChart, CountChart, BarTable },
  data() {
    return {
      data_loaded: false,
      byCompetence: [], // { year, competence, amount_sum, count }
      byMinistre: [], // { year, ministre, amount_sum }
      byMinistreCompetence: [], // { year, ministre, competence, amount_sum }
      byBeneficiary: [], // { beneficiary_type, year, amount_sum, count }
      CPI_BASE_YEAR,
      ELECTION_YEARS,
      menu: [
        { href: '#evolution', label: 'Évolution' },
        { href: '#competences', label: 'Compétences' },
        { href: '#ministres', label: 'Ministres' },
        { href: '#beneficiaires', label: 'Bénéficiaires' },
        { href: '#sources', label: 'Sources' }
      ]
    };
  },
  computed: {
    years() {
      return [...new Set(this.byCompetence.map(r => r.year))].sort((a, b) => a - b);
    },
    firstYear() { return this.years[0]; },
    lastYear() { return this.years[this.years.length - 1]; },
    // Selected year, kept in the URL (?annee=2024) so a link opens the same view.
    year() {
      const y = Number(this.$route.query.annee);
      return this.years.includes(y) ? y : this.lastYear;
    },
    previousYear() {
      const i = this.years.indexOf(this.year);
      return i > 0 ? this.years[i - 1] : null;
    },
    isElectionYear() { return ELECTION_YEARS.includes(this.year); },
    amountByYear() { return sumBy(this.byCompetence, 'year', 'amount_sum'); },
    countByYear() { return sumBy(this.byCompetence, 'year', 'count'); },
    // Constant euros of the base year; years without a published index are left out of the line.
    realByYear() {
      return Object.fromEntries(this.years.map(y => [y, this.amountByYear[y] / (CPI[y] ?? NaN)]));
    },
    educationDip() {
      const v = y => this.byCompetence.find(r => r.year === y && r.competence === 'Education')?.amount_sum;
      return v(2020) && v(2019) ? `${millionsEur(v(2020))} (${millionsEur(v(2019))} en 2019)` : '–';
    },
    // Largest year-on-year jump in the count of liquidations explained by one competence whose
    // amount barely moves: most likely a different splitting of payments.
    countJump() {
      const [prev, last] = this.years.slice(-2);
      const jump = this.countByYear[last] - this.countByYear[prev];
      if (!(jump > 0)) return null;
      const get = (c, y, k) => this.byCompetence.find(r => r.competence === c && r.year === y)?.[k] ?? 0;
      const lead = [...new Set(this.byCompetence.map(r => r.competence))]
        .map(c => ({
          c,
          d: get(c, last, 'count') - get(c, prev, 'count'),
          ra: get(c, last, 'amount_sum') / (get(c, prev, 'amount_sum') || 1)
        }))
        .sort((a, b) => b.d - a.d)[0];
      if (!lead || lead.d / jump < 0.4 || lead.ra > 1.2) return null;
      return {
        prev, last, jump, lead,
        note: [`dont ${signed(lead.d)} en « ${lead.c} »,`, `montant ${pctSigned(lead.ra - 1)}`]
      };
    },
    kpis() {
      const p = this.previousYear, y = this.year;
      const change = values => (p ? pctSigned(values[y] / values[p] - 1) : null);
      return [
        { label: `Subventions liquidées en ${y}`, value: billions(this.amountByYear[y]), change: change(this.amountByYear) },
        { label: `En euros ${CPI_BASE_YEAR} (inflation déduite)`, value: Number.isFinite(this.realByYear[y]) ? billions(this.realByYear[y]) : '–', change: Number.isFinite(this.realByYear[y]) ? change(this.realByYear) : null },
        { label: `Liquidations en ${y}`, value: num(this.countByYear[y]), change: change(this.countByYear) }
      ];
    },
    competenceRows() {
      const rows = this.byCompetence
        .filter(r => r.year === this.year && r.amount_sum > 0)
        .sort((a, b) => b.amount_sum - a.amount_sum);
      const top = rows.slice(0, TOP_COMPETENCES), rest = rows.slice(TOP_COMPETENCES);
      const out = top.map(r => ({
        name: r.competence,
        sub: this.ministersOf(r.competence),
        amount: r.amount_sum,
        count: r.count
      }));
      if (rest.length) {
        out.push({
          name: `Autres (${rest.length} compétences)`,
          sub: rest.map(r => r.competence).join(', '),
          amount: sum(rest.map(r => r.amount_sum)),
          count: sum(rest.map(r => r.count)),
          muted: true
        });
      }
      return {
        rows: out,
        top,
        total: sum(rows.map(r => r.amount_sum)),
        count: sum(rows.map(r => r.count))
      };
    },
    ministreRows() {
      const y = this.year;
      const rows = this.byMinistre
        .filter(r => r.year === y && r.amount_sum >= MIN_AMOUNT)
        .sort((a, b) => b.amount_sum - a.amount_sum);
      const total = sum(rows.map(r => r.amount_sum));
      const toRow = (r, light) => ({
        name: r.ministre,
        sub: r.ministre === 'Gouvernement' ? 'Décisions prises collectivement par le gouvernement' : this.portfolio(r.ministre),
        amount: r.amount_sum,
        muted: r.ministre === 'Gouvernement',
        light
      });
      const header = (g, rs, extra) => {
        const t = sum(rs.map(r => r.amount_sum));
        return { group: g.name, detail: `(${g.from}–${g.to})${extra} · ${millionsEur(t)}, ${pct(t / total)}` };
      };
      if (!this.isElectionYear) {
        const gov = GOVERNMENTS.find(g => g.from < y && y < g.to) ?? GOVERNMENTS.find(g => g.from < y && y <= g.to);
        return { total, rows: [header(gov, rows, ''), ...rows.map(r => toRow(r, false))], transitionNote: null };
      }
      // Election year: a minister still present the next year belongs to the incoming government.
      const inNextYear = name => this.byMinistre.some(r => r.year === y + 1 && r.ministre === name && r.amount_sum > 0.5e6);
      const outgoingGov = GOVERNMENTS.find(g => g.to === y), incomingGov = GOVERNMENTS.find(g => g.from === y);
      const outgoing = rows.filter(r => !inNextYear(r.ministre)), incoming = rows.filter(r => inNextYear(r.ministre));
      const outShare = sum(outgoing.map(r => r.amount_sum)) / total;
      return {
        total,
        rows: [
          header(outgoingGov, outgoing, ' · sortant, jusqu\'aux élections'),
          ...outgoing.map(r => toRow(r, true)),
          header(incomingGov, incoming, ' · entrant, après les élections'),
          ...incoming.map(r => toRow(r, false))
        ],
        transitionNote: `${y} est une année d'élections : le ${outgoingGov.name.replace('Gouvernement', 'gouvernement')} `
          + `liquide ${pct(outShare)} des montants avant de passer la main au `
          + `${incomingGov.name.replace('Gouvernement', 'gouvernement')}. Les montants de l'année ne reflètent donc `
          + 'le portefeuille complet d\'aucun ministre.'
      };
    },
    beneficiaryRows() {
      const rows = this.byBeneficiary
        .filter(r => r.year === this.year && r.beneficiary_type !== HIDDEN_BENEFICIARY)
        .sort((a, b) => b.amount_sum - a.amount_sum);
      const total = sum(rows.map(r => r.amount_sum));
      const prev = t => this.byBeneficiary.find(r => r.year === this.previousYear && r.beneficiary_type === t)?.amount_sum;
      const moral = rows.find(r => r.beneficiary_type.startsWith('M -'));
      const physical = rows.find(r => r.beneficiary_type.startsWith('P -'));
      return {
        total,
        count: sum(rows.map(r => r.count)),
        moralShare: moral ? pct(moral.amount_sum / total) : '–',
        physical: physical?.amount_sum ?? 0,
        rows: rows.map(r => {
          const p = prev(r.beneficiary_type), ratio = p ? r.amount_sum / p : null;
          const anomalous = ratio && (ratio > ANOMALY_RATIO || ratio < 1 / ANOMALY_RATIO);
          return {
            name: cleanBeneficiary(r.beneficiary_type),
            flag: anomalous
              ? `${ratio < 1 ? '÷' + Math.round(1 / ratio) : '×' + Math.round(ratio)} par rapport à ${this.previousYear}, à vérifier dans la source`
              : null,
            amount: r.amount_sum,
            count: r.count
          };
        })
      };
    },
    // Titles state the main finding, computed from the data so they stay true.
    titles() {
      const [y0, yn, y] = [this.firstYear, this.lastYear, this.year];
      const nominal = this.amountByYear[yn] / this.amountByYear[y0] - 1;
      const real = this.realByYear[yn] / this.realByYear[y0] - 1;
      const j = this.countJump;
      const top3 = this.competenceRows.top.slice(0, 3);
      const top3Share = sum(top3.map(r => r.amount_sum)) / this.competenceRows.total;
      const names = top3.map(r => r.competence);
      const leadMin = this.ministreRows.rows.find(r => !r.group && !r.muted && r.amount === Math.max(
        ...this.ministreRows.rows.filter(x => !x.group).map(x => x.amount)));
      return {
        total: Number.isFinite(real)
          ? `${pctSigned(nominal)} en euros courants depuis ${y0}, soit ${pctSigned(real)} une fois l'inflation déduite`
          : `${pctSigned(nominal)} en euros courants depuis ${y0}`,
        count: j
          ? `${pctSigned(this.countByYear[j.last] / this.countByYear[j.prev] - 1)} de liquidations en ${j.last} : `
            + `${pct(j.lead.d / j.jump)} de la hausse vient de « ${j.lead.c} », dont le montant bouge à peine`
          : `${num(this.countByYear[yn])} liquidations en ${yn}, contre ${num(this.countByYear[y0])} en ${y0}`,
        competences: names.length === 3
          ? `En ${y}, 3 compétences reçoivent ${pct(top3Share)} des montants : ${names[0]}, ${names[1]} et ${names[2]}`
          : `Les compétences en ${y}`,
        ministres: this.isElectionYear
          ? `${y}, année de transition : deux gouvernements se partagent les montants`
          : leadMin
            ? `En ${y}, ${pct(leadMin.amount / this.ministreRows.total)} des montants relèvent de ${leadMin.name}`
            : `Les ministres en ${y}`,
        beneficiaires: `Les particuliers reçoivent ${millionsEur(this.beneficiaryRows.physical)} en ${y}, `
          + `${pct(this.beneficiaryRows.physical / this.beneficiaryRows.total)} des montants`
      };
    }
  },
  mounted() {
    this.load();
  },
  methods: {
    load() {
      const url = `${API_BASE}/stats/aggregate`;
      const get = params => axios.get(url, { params }).then(r => r.data.data);
      // Prefer the harmonized competence (labels comparable across years); fall back to the raw label.
      const competence = get({ dimensions: 'year,competence_harmonisee' })
        .then(rows => rows.map(({ competence_harmonisee, ...r }) => ({ ...r, competence: competence_harmonisee })))
        .catch(() => get({ dimensions: 'year,competence' }));
      // Minister × competence only adds context (portfolios): the page works without it.
      const ministreCompetence = get({ dimensions: 'year,ministre,competence_harmonisee', measures: 'amount_sum' })
        .then(rows => rows.map(({ competence_harmonisee, ...r }) => ({ ...r, competence: competence_harmonisee })))
        .catch(() => []);
      Promise.all([
        competence,
        get({ dimensions: 'year,ministre', measures: 'amount_sum' }),
        ministreCompetence,
        get({ dimensions: 'beneficiary_type,year' })
      ]).then(([comp, ministre, ministreComp, beneficiary]) => {
        this.byCompetence = comp;
        this.byMinistre = ministre.map(r => ({ ...r, ministre: titleCase(r.ministre) }));
        this.byMinistreCompetence = ministreComp.map(r => ({ ...r, ministre: titleCase(r.ministre) }));
        this.byBeneficiary = beneficiary;
        this.data_loaded = true;
      }).catch(error => {
        console.log(error);
      });
    },
    selectYear(y) {
      if (y !== this.year) this.$router.replace({ query: { ...this.$route.query, annee: String(y) } });
    },
    // Ministers who managed a competence in the selected year, largest amount first.
    ministersOf(competence) {
      return this.byMinistreCompetence
        .filter(r => r.year === this.year && r.competence === competence && r.amount_sum >= MIN_AMOUNT)
        .sort((a, b) => b.amount_sum - a.amount_sum)
        .map(r => r.ministre)
        .join(', ');
    },
    // Main competences of a minister in the selected year.
    portfolio(ministre) {
      return this.byMinistreCompetence
        .filter(r => r.year === this.year && r.ministre === ministre && r.amount_sum >= 0.5e6)
        .sort((a, b) => b.amount_sum - a.amount_sum)
        .slice(0, 3)
        .map(r => r.competence)
        .join(', ');
    }
  }
};
</script>
