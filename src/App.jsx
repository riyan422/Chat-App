// App.jsx
import { Routes, Route } from 'react-router-dom';
import Auth from './Auth';
import JoinRoom from './JoinRoom';
import ChatRoom from './ChatRoom';
import ProtectedRoute from './ProtectedRoute';

export default function App() {
  return (
    <Routes>
      {/* Default route is now Login/Signup */}
      <Route path="/" element={<Auth />} />
      
      {/* Protected routes */}
      <Route path="/join" element={
        <ProtectedRoute>
          <JoinRoom />
        </ProtectedRoute>
      } />
      <Route path="/chat/:roomId" element={
        <ProtectedRoute>
          <ChatRoom />
        </ProtectedRoute>
      } />
    </Routes>
  );
}