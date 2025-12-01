import { type Router } from 'vue-router';

export default function(router: Router, path: string) {
  router.push(path);
}
