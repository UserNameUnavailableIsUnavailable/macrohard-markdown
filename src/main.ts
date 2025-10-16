import { createApp } from 'vue';
import ElementPlus from 'element-plus';
import "element-plus/dist/index.css";
import main from "@/App.vue";

const app = createApp(main);
app.use(ElementPlus);
app.provide("__CDN_ROOT__", "https://cdn.macrohard.fun/assets/node_modules/")
app.mount('#__MAIN__');
