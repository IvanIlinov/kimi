import { render } from 'preact';
import { App } from './App';
import { isStaging } from './lib/staging';
import { insideTelegram, initTelegram } from './lib/telegram';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/staging.css';

if (isStaging) document.documentElement.dataset.theme = 'graphite';
initTelegram();
if (isStaging && !insideTelegram) {
    document.title = 'Kimi · ЕГЭ по информатике';
    void import('./pages/StudySite').then(({ StudySite }) => render(<StudySite />, document.getElementById('root')!));
} else {
    render(<App />, document.getElementById('root')!);
}
