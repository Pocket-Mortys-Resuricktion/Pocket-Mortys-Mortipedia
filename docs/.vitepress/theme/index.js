import { h, defineAsyncComponent } from 'vue'
import DefaultTheme from 'vitepress/theme'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/source-sans-3'
import './style.css'
import HomePage from './components/HomePage.vue'
import MortyTable from './components/MortyTable.vue'
import MortyDetail from './components/MortyDetail.vue'
import GuideEditLink from './components/GuideEditLink.vue'
import CalcTabs from './components/calculators/CalcTabs.vue'

export default {
  extends: DefaultTheme,
  // Adds the "Edit page" section under every Knowledge & Guides page
  Layout: () => h(DefaultTheme.Layout, null, { 'doc-after': () => h(GuideEditLink) }),
  enhanceApp({ app }) {
    // Registered globally so any .md page can use <HomePage />, <MortyTable />, <MortyDetail />
    app.component('HomePage', HomePage)
    app.component('MortyTable', MortyTable)
    app.component('MortyDetail', MortyDetail)
    // The calculators load only on their own pages (the damage and EV ones carry every attack and dimension)
    app.component('IvCalculator', defineAsyncComponent(() => import('./components/calculators/IvCalculator.vue')))
    app.component('StatCalculator', defineAsyncComponent(() => import('./components/calculators/StatCalculator.vue')))
    app.component('XpCalculator', defineAsyncComponent(() => import('./components/calculators/XpCalculator.vue')))
    app.component('DisobedienceCalculator', defineAsyncComponent(() => import('./components/calculators/DisobedienceCalculator.vue')))
    app.component('CalcTabs', CalcTabs)
    app.component('DamageCalculator', defineAsyncComponent(() => import('./components/calculators/DamageCalculator.vue')))
    app.component('EvCalculator', defineAsyncComponent(() => import('./components/calculators/EvCalculator.vue')))
  },
}
