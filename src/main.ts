import './ui/style.css';
import { registerServiceWorker } from './pwa/register';
import { setupInstall } from './ui/install';
import { startUi } from './ui/ui';
import { inHolidaySeason } from './ui/view';

startUi();
registerServiceWorker();
const installButton = document.querySelector<HTMLButtonElement>('#install');
if (installButton) setupInstall(installButton);
const holidayLink = document.querySelector<HTMLAnchorElement>('#holiday');
if (holidayLink) holidayLink.hidden = !inHolidaySeason(new Date());
