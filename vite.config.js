import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base نسبي حتى تعمل الصفحة على أي استضافة أو مجلد فرعي
export default defineConfig({ base: './', plugins: [react()] })
