# StayPilot frontend

[Open the Room 204 demo](https://yash-desai0.github.io/staypilot-web/) · [Walkthrough](docs/SP-21-competition-demo.md) · [Deployment checks](docs/SP-27-hosted-demo.md)

The guided demo uses simulated payments and sample records in one browser tab. Use the profile menu to change roles. Refresh to restart. Use the [Windows release](https://github.com/Yash-Desai0/StayPilot/releases/tag/v0.1.0-rc.2) to test authenticated sessions and database persistence.

Angular 21 and Node 24. Run npm ci, npm test -- --watch=false, npm run build and npm start. The development server proxies /api to 127.0.0.1 on port 8080.

Start tickets from develop and merge reviewed changes into develop. Promote tested releases to main. See AGENTS.md.
