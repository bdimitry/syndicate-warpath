import { defineConfig } from 'vite';
import {siteUrl} from './site.config.js';

// The site uses password login. Leave the SDK's optional enrollment response
// unformatted so the unused QR image data URI is never shipped to the client.
const removeQrFormatting = {
  name:'syndicate-auth-no-qr',
  enforce:'pre',
  transform(code,id) {
    if (!id.replaceAll('\\','/').endsWith('/@supabase/auth-js/dist/module/GoTrueClient.js')) return;
    const assignment = /data\.totp\.qr_code\s*=\s*`data:image\/[^\n`]+`;/g;
    return {code:code.replace(assignment,''),map:null};
  },
};

export default defineConfig(({command,isPreview}) => ({
  base: command === 'build' || isPreview ? siteUrl.pathname : '/',
  // All pages share the same stylesheet cascade, including prerendered pages.
  build:{cssCodeSplit:false},
  plugins:[removeQrFormatting],
  optimizeDeps:{exclude:['@supabase/supabase-js','@supabase/auth-js']},
}));
