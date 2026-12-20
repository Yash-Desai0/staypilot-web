import { defineConfig } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const baseURL = 'http://127.0.0.1:18083';
// Checked-in stays persist. Never reset an existing hotel's records for another test run.
const schema = 'staypilot_e2e_' + randomUUID().replaceAll('-', '');
for (const login of ['OWNER', 'KETAN', 'MOHAN', 'NISHA']) {
  process.env['DEMO_' + login] ??= randomUUID();
}

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: {
    baseURL,
    channel: process.platform === 'win32' ? 'chrome' : undefined,
    launchOptions: { slowMo: process.env.SHOW_DEMO === 'yes' ? 1600 : 0 },
  },
  webServer: {
    stdout: process.env.DEBUG_SERVER ? 'pipe' : 'ignore',
    command: `java -jar ../backend/target/staypilot-0.1.0-SNAPSHOT.jar --server.port=18083 --spring.profiles.active=demo --spring.flyway.schemas=${schema} --spring.flyway.default-schema=${schema} --spring.datasource.hikari.schema=${schema} --spring.jpa.properties.hibernate.default_schema=${schema}`,
    url: baseURL + '/api/v1/ready',
    timeout: 90000,
    reuseExistingServer: false,
  },
});
