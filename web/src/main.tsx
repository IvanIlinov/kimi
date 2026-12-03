import { render } from 'preact';
import { App } from './App';
import { isStaging } from './lib/staging';
import { initTelegram } from './lib/telegram';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/staging.css';

if (isStaging) document.documentElement.dataset.theme = 'graphite';
initTelegram();
render(<App />, document.getElementById('root')!);
