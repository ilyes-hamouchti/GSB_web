import './App.css'
import Routes from './Routes/AppRouter.jsx';
import { CartProvider } from './context/CartProvider.jsx';
import { AuthProvider } from './context/AuthProvider.jsx';

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <div className="app-shell">
          <Routes />
        </div>
      </CartProvider>
    </AuthProvider>
  )
}

export default App;
