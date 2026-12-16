import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login.jsx';

function App() {
  return (
    <Routes>
      {/* Redirect root to the login page for now */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
    </Routes>
  );
}

export default App;
