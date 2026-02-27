import { RouterProvider } from 'react-router';
import { router } from './routes';
import '../styles/index.css';
import '../styles/game.css';

export default function App() {
  return <RouterProvider router={router} />;
}
