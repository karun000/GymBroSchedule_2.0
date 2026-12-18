import { defineConfig, transformWithEsbuild } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const desktop = path.dirname(fileURLToPath(import.meta.url));
const adapter = name => path.join(desktop, 'adapters', name);

export default defineConfig({
  root: desktop,
  base: './',
  resolve: {
    extensions: ['.web.jsx', '.web.js', '.mjs', '.js', '.jsx', '.ts', '.tsx', '.json'],
    alias: [
      { find: /^react-native$/, replacement: adapter('native.jsx') },
      { find: '@react-native-async-storage/async-storage', replacement: adapter('storage.js') },
      { find: '@notifee/react-native', replacement: adapter('notifications.js') },
      { find: /^react-native-calendars$/, replacement: adapter('calendar.js') },
      { find: /^react-native-vector-icons\/MaterialCommunityIcons$/, replacement: adapter('material.jsx') },
      { find: /^react-native-vector-icons\/Ionicons$/, replacement: adapter('ionicons.jsx') },
    ],
    dedupe: ['react', 'react-dom', 'react-native-web'],
  },
  define: { __DEV__: 'false', 'process.env.NODE_ENV': JSON.stringify('production') },
  plugins: [{
    name: 'calendar-jsx',
    enforce: 'pre',
    async transform(code, id) {
      if (/react-native-(calendars|swipe-gestures).*\.js$/.test(id)) {
        return transformWithEsbuild(code, id, { loader: 'jsx', jsx: 'automatic' });
      }
    },
  }],
  esbuild: { jsx: 'automatic' },
  build: {
    outDir: path.join(desktop, 'dist'),
    emptyOutDir: true,
    commonjsOptions: { transformMixedEsModules: true },
  },
});
