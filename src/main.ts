import { createApp } from 'vue';
import __MAIN__ from '@/App.vue';
const main = createApp(__MAIN__);
main.provide("__CDN_ROOT__", "https://cdn.macrohard.fun/assets/node_modules/")
main.mount('#__MAIN__');
