import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/passage.css';

// Always enter by the front door, unless the address names a room.
if (!location.hash) history.scrollRestoration = 'manual';

createRoot(document.getElementById('root')!).render(<App />);
