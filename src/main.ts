import { createApp, ref } from 'vue';
import ElementPlus from 'element-plus';
import "element-plus/dist/index.css";
import "element-plus/theme-chalk/dark/css-vars.css";
import main from "@/App.vue";
import router from "@/view/Router";
import { library } from "@fortawesome/fontawesome-svg-core";
import { faPhone } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

const app = createApp(main);
app.use(ElementPlus);
app.use(router);
library.add(faPhone);
app.component("font-awesome-icon", FontAwesomeIcon);
app.mount(document.body);
