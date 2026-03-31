import { createApp } from 'vue'
import { registerSW } from 'virtual:pwa-register'
import App from './App.vue'
import vuetify from './plugins/vuetify'
import router from './router'

registerSW({ immediate: true })

const app = createApp(App)
app.use(vuetify)
app.use(router)
app.mount('#app')
