import { createBrowserRouter } from 'react-router';
import { MainMenu } from './components/MainMenu';
import { GameScreen } from './components/GameScreen';

export const router = createBrowserRouter([
  { path: '/',     Component: MainMenu },
  { path: '/play', Component: GameScreen },
]);
