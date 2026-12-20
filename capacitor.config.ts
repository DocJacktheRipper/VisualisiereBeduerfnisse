import type { CapacitorConfig } from '@capacitor/cli';

/** Android-App: verpackt den fertigen Build (dist) in eine App-Hülle. */
const config: CapacitorConfig = {
  appId: 'app.visbed',
  appName: 'VisBed',
  webDir: 'dist',
  android: {
    // Keine Inhalte aus dem Netz nachladen, die App enthält alles selbst.
    allowMixedContent: false,
  },
};

export default config;
