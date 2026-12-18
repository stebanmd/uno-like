import type { ReactNode } from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { unlockAudio } from './audio/engine';
import './index.css';
import { EXAMPLES, isExampleId } from './tutorial/examples';

window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('pointerup', unlockAudio);
window.addEventListener('keydown', unlockAudio);

const root = createRoot(document.getElementById('root')!);
const show = (screen: ReactNode) => root.render(<StrictMode>{screen}</StrictMode>);
const example = new URLSearchParams(location.search).get('example');

if (isExampleId(example)) void import('./tutorial/ExampleLoop').then(({ ExampleLoop }) => show(<ExampleLoop {...EXAMPLES[example]} />));
else void import('./App').then(({ App }) => show(<App />));
