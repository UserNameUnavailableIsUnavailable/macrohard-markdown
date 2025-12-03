import { createApp, ref } from 'vue';
import ElementPlus from 'element-plus';
import "element-plus/dist/index.css";
import main from "@/App.vue";
import router from "@/view/Router";

const app = createApp(main);
app.use(ElementPlus);
app.use(router);
app.mount('#__MAIN__');
