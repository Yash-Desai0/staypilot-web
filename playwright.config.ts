import { defineConfig } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const baseURL = 'http://127.0.0.1:18083';
for (const login of ['OWNER','KETAN','MOHAN','NISHA']) {
  process.env['DEMO_' + login] ??= randomUUID();
}

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: {
    baseURL,
    channel: process.platform === 'win32' ? 'chrome' : undefined,
    launchOptions: {slowMo: process.env.SHOW_DEMO === 'yes' ? 1600 : 0}
  },
  webServer: {
    stdout: process.env.DEBUG_SERVER ? 'pipe' : 'ignore',
    command: 'java -jar ../backend/target/staypilot-0.1.0-SNAPSHOT.jar --server.port=18083 --spring.profiles.active=demo --spring.flyway.schemas=staypilot_e2e --spring.flyway.default-schema=staypilot_e2e --spring.datasource.hikari.schema=staypilot_e2e --spring.jpa.properties.hibernate.default_schema=staypilot_e2e',
    url: baseURL + '/api/v1/ready',
    timeout: 90000,
    reuseExistingServer: false
  }
});
