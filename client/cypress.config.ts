import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    supportFile: false,
    video: false,
    env: {
      // Same as ADMIN_EMAIL / ADMIN_PASSWORD used to seed the local or CI database.
      adminEmail: 'admin@example.com',
      adminPassword: 'admin12345',
    },
  },
});
