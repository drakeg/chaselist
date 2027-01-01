// `npm start`: the whole app on any machine with Node, plus hourly reminders.
import '../server/index.js'
import { sendReminders } from './reminders.js'

const run = () => sendReminders().catch((e) => console.error('reminders stopped:', e.code || '', e.message))
setTimeout(run, 60_000)
setInterval(run, 3_600_000)
