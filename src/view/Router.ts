import { createRouter, createWebHistory } from "vue-router";

const routes = [
  {
    path: "/:documentPath(.*)",
    name: "Document",
    component: () => import("@/view/PageView.vue"),
    props: true
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
