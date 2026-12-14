import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Mock 服务地址可通过环境变量覆盖（本机 8000 被占用时用 MOCK_ORIGIN=...8001 启动）
const mockOrigin = process.env.MOCK_ORIGIN ?? 'http://127.0.0.1:8000'
const proxy = {
  '/api': { target: mockOrigin, changeOrigin: true },
  '/health': { target: mockOrigin, changeOrigin: true },
}

export default defineConfig({
  plugins: [react()],
  server: { host: '0.0.0.0', port: 5173, strictPort: true, proxy },
  preview: { host: '0.0.0.0', port: 5173, strictPort: true, proxy },
  build: { outDir: 'dist', sourcemap: false },
})
