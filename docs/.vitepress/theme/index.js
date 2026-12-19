import DefaultTheme from 'vitepress/theme'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/source-sans-3'
import './style.css'
import HomePage from './components/HomePage.vue'
import MortyTable from './components/MortyTable.vue'
import MortyDetail from './components/MortyDetail.vue'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    // Registered globally so any .md page can use <HomePage />, <MortyTable />, <MortyDetail />
    app.component('HomePage', HomePage)
    app.component('MortyTable', MortyTable)
    app.component('MortyDetail', MortyDetail)
  },
}
