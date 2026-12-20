import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./preview-tests',
 use:{baseURL:'http://127.0.0.1:4300',channel:process.platform==='win32'?'chrome':undefined},
 webServer:{command:'npm run preview',url:'http://127.0.0.1:4300',reuseExistingServer:true,timeout:120000}
});
