// https://nuxt.com/docs/api/configuration/nuxt-config

import tailwindcss from "@tailwindcss/vite";

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
  runtimeConfig: {
    documentRoot: process.env.DOCUMENT_ROOT || "public",
  },
  modules: ["@nuxt/ui"],
  fonts: {
    providers: {
      google: false,
      googleicons: false,
    },
  },
  vite: {
    plugins: [tailwindcss()]
  },
  css: [
    "@/assets/styles/base.css",
    "@/assets/styles/callout.scss",
    "@/assets/styles/code.css",
    "@/assets/styles/footnote.css",
    "@/assets/styles/layout.css",
    "@/assets/styles/reference.css",
    "@/assets/styles/ruby.css",
  ]
});
