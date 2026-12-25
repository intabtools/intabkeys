import { mount } from 'svelte';
import './styles/tokens.css';
import './styles/themes.css';
import './styles/typography.css';
import './styles/base.css';
import App from './app/App.svelte';

const target = document.getElementById('app');
if (!target) {
  throw new Error('Could not find #app mount element.');
}

mount(App, { target });
