import { type Router } from 'vue-router';

export default function(router: Router, path: string) {
  // check if path is equal to current route path, if so, do nothing
  if (router.currentRoute.value.path === path) {
    return;
  }
  router.push(path);
}
