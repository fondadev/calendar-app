import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages では https://fondadev.github.io/calendar-app/ で公開されるため base を合わせる
export default defineConfig({
  base: '/calendar-app/',
  plugins: [react()],
});
