import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      input: ['index.html', 'goals/index.html', 'calendar/index.html', 'sales/index.html', 'website-submissions/index.html'],
    },
  },
})
