import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/source-sans-3'
import './style.css'
import HomePage from './components/HomePage.vue'
import MortyTable from './components/MortyTable.vue'
import MortyDetail from './components/MortyDetail.vue'
import GuideEditLink from './components/GuideEditLink.vue'
import IvCalculator from './components/calculators/IvCalculator.vue'
import StatCalculator from './components/calculators/StatCalculator.vue'
import XpCalculator from './components/calculators/XpCalculator.vue'
import DisobedienceCalculator from './components/calculators/DisobedienceCalculator.vue'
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
    app.component('IvCalculator', IvCalculator)
    app.component('StatCalculator', StatCalculator)
    app.component('XpCalculator', XpCalculator)
    app.component('DisobedienceCalculator', DisobedienceCalculator)
    app.component('CalcTabs', CalcTabs)
  },
}
