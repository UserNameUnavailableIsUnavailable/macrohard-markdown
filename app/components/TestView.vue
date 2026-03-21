<template>
  <div class="reveal">
    <div class="slides">
      <section>
        First
      </section>
      <section>
        Second
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import Reveal from 'reveal.js';
import 'reveal.js/dist/reveal.css';
onMounted(() => {
  const deck = new Reveal({
    controls: true,
    progress: true,
    history: true,
    center: true,
    transition: 'none',
  });
  deck.initialize();
});
</script>

<style>
.reveal {
  position: absolute;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
}
</style>
