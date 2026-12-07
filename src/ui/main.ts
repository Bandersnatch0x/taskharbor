import './controls.css'
import { startPanel } from './panel-controller.ts'

const host = document.getElementById('panel-root')
if (!host) throw new Error('Missing TaskHarbor panel root')
export { startPanel }
export const panel = startPanel(host)
window.addEventListener('pagehide', panel.dispose, { once: true })
