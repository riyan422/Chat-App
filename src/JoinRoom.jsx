// JoinRoom.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from './firebase';
import { signOut, updateProfile, updatePassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export default function JoinRoom() {
  const [roomId, setRoomId] = useState('');
  const [user, setUser] = useState(null);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showBigImage, setShowBigImage] = useState(false);
  
  // Settings Form States
  const [newName, setNewName] = useState('');
  const [newPhotoFile, setNewPhotoFile] = useState(''); 
  const [newPassword, setNewPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const navigate = useNavigate();

  // Dynamic profile persistence setup
  const [customAvatar, setCustomAvatar] = useState('');

  useEffect(() => {
    const fetchUserData = async () => {
      if (auth.currentUser) {
        setUser(auth.currentUser);
        setNewName(auth.currentUser.displayName || '');
        
        // Check local storage or firestore for database image to bypass URL limit error
        const localImg = localStorage.getItem(`avatar_${auth.currentUser.uid}`);
        if (localImg) {
          setCustomAvatar(localImg);
        } else {
          const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
          if (userDoc.exists() && userDoc.data().photoURL) {
            setCustomAvatar(userDoc.data().photoURL);
            localStorage.setItem(`avatar_${auth.currentUser.uid}`, userDoc.data().photoURL);
          } else {
            setCustomAvatar(auth.currentUser.photoURL || '');
          }
        }
      }
    };
    fetchUserData();
  }, [showSidebar]);

  const generateRandom = () => {
    const id = Math.random().toString(36).substring(2, 10);
    setRoomId(id);
  };

  const joinRoom = () => {
    if (roomId.trim()) {
      navigate(`/chat/${roomId.trim()}`);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      joinRoom();
    }
  };

  const handleLogout = async () => {
    if(user) localStorage.removeItem(`avatar_${user.uid}`);
    await signOut(auth);
    navigate('/');
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (Keep under 1.5MB for optimized Firestore chunk string)
      if (file.size > 1500000) {
        setStatusMsg({ type: 'error', text: 'Image size too large. Please select under 1.5MB.' });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewPhotoFile(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });
    try {
      if (auth.currentUser) {
        // Update display name natively
        await updateProfile(auth.currentUser, {
          displayName: newName
        });
        
        // Save large base64 image in Firestore instead of Auth URL to completely bypass the error
        if (newPhotoFile) {
          await setDoc(doc(db, 'users', auth.currentUser.uid), {
            uid: auth.currentUser.uid,
            displayName: newName,
            photoURL: newPhotoFile
          }, { merge: true });
          
          localStorage.setItem(`avatar_${auth.currentUser.uid}`, newPhotoFile);
          setCustomAvatar(newPhotoFile);
        }

        if (newPassword.trim()) {
          if (newPassword.length < 6) throw new Error("Password must be at least 6 characters.");
          await updatePassword(auth.currentUser, newPassword);
        }
        
        setStatusMsg({ type: 'success', text: 'Profile updated successfully!' });
        setUser({ ...auth.currentUser });
        setNewPassword('');
        setNewPhotoFile('');
        setTimeout(() => setShowSettings(false), 1500);
      }
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message.replace("Firebase: ", "") });
    }
  };

  const userDisplayName = user?.displayName || user?.email?.split('@')[0] || 'User';
  const userAvatar = customAvatar || `https://ui-avatars.com/api/?name=${userDisplayName}&background=random`;

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col relative overflow-hidden">
      {/* Header */}
      {user && (
        <div className="bg-white shadow p-4 flex justify-between items-center z-10">
          <div className="text-xl font-bold text-gray-800 tracking-wide">ChatApp</div>
          
          <button 
            onClick={() => setShowSidebar(true)}
            className="flex items-center gap-3 hover:bg-gray-50 p-1.5 rounded-xl transition text-left focus:outline-none border border-transparent hover:border-gray-200"
          >
            <img 
              src={userAvatar} 
              alt="Profile" 
              className="w-10 h-10 rounded-full object-cover ring-2 ring-blue-500 shadow-sm"
            />
            <div className="hidden sm:block">
              <h3 className="font-bold text-sm text-gray-800">{userDisplayName}</h3>
              <p className="text-xs text-gray-400">View Profile</p>
            </div>
          </button>
        </div>
      )}

      {/* Main Form Area */}
      <div className="flex-1 flex items-center justify-center z-10 px-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-sm border border-gray-100">
          <h1 className="text-2xl font-bold mb-5 text-center text-gray-800">Join Chat Room</h1>
          <input
            className="w-full border border-gray-300 rounded-xl px-4 py-3 mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500 transition text-sm"
            placeholder="Enter Room ID & hit Enter"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <div className="flex gap-3">
            <button
              className="bg-gray-800 text-white font-medium px-4 py-2.5 rounded-xl hover:bg-gray-900 w-full transition text-sm shadow-sm"
              onClick={generateRandom}
            >
              Random ID
            </button>
            <button
              className="bg-blue-600 text-white font-medium px-4 py-2.5 rounded-xl hover:bg-blue-700 w-full transition text-sm shadow-sm"
              onClick={joinRoom}
            >
              Join Room
            </button>
          </div>
        </div>
      </div>

      {/* Right Sidebar */}
      {showSidebar && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => { setShowSidebar(false); setShowSettings(false); }}
          />
          
          <div className="w-80 bg-white h-full shadow-2xl p-6 flex flex-col relative z-50 transform transition-transform duration-300 ease-in-out">
            <button 
              onClick={() => { setShowSidebar(false); setShowSettings(false); }}
              className="absolute top-5 left-5 text-gray-400 hover:text-gray-700 transition font-bold text-xl"
            >
              ✕
            </button>

            <button 
              onClick={() => setShowSettings(!showSettings)}
              className="absolute top-5 right-5 text-gray-500 hover:text-blue-600 transition"
              title="Edit Profile Settings"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>

            <div className="mt-14 flex flex-col items-center flex-1">
              {/* Immersive View Avatar Trigger */}
              <button 
                onClick={() => setShowBigImage(true)} 
                className="focus:outline-none group relative mb-4 transition transform hover:scale-105"
                title="Click to view full image"
              >
                <img 
                  src={userAvatar} 
                  alt="Avatar Large" 
                  className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-xl group-hover:brightness-90 transition"
                />
                <div className="absolute inset-0 bg-black/20 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition text-white text-xs font-semibold">
                  View Large
                </div>
              </button>
              
              <h2 className="text-xl font-bold text-gray-800">{userDisplayName}</h2>
              <p className="text-sm text-gray-400 mb-6">{user?.email}</p>

              <hr className="w-full border-gray-100 my-2" />

              {showSettings ? (
                <form onSubmit={handleUpdateProfile} className="w-full space-y-4 text-left mt-2 overflow-y-auto max-h-[60vh] pr-1">
                  <h3 className="text-sm font-bold text-blue-600 uppercase tracking-wider">Update Profile</h3>
                  
                  {statusMsg.text && (
                    <div className={`text-xs p-2.5 rounded-lg font-medium ${statusMsg.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                      {statusMsg.text}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">Display Name</label>
                    <input 
                      type="text" 
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">Change Profile Picture</label>
                    <input 
                      type="file" 
                      accept="image/*"
                      className="w-full text-xs text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                      onChange={handleFileChange}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">New Password (Optional)</label>
                    <input 
                      type="password" 
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      placeholder="Min 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-xl text-xs font-bold transition shadow-sm">
                      Save
                    </button>
                    <button type="button" onClick={() => setShowSettings(false)} className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-4 py-2 rounded-xl text-xs font-semibold transition">
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="w-full flex-1 flex flex-col justify-between mt-4">
                  <div className="bg-gray-50 p-4 rounded-2xl text-xs text-gray-600 space-y-3 border border-gray-100">
                    <p className="truncate"><strong>User ID:</strong> <span className="text-gray-500 font-mono">{user?.uid}</span></p>
                    <p><strong>Method:</strong> <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">{user?.providerData[0]?.providerId === 'google.com' ? 'Google Auth' : 'Email Setup'}</span></p>
                    <p><strong>Status:</strong> <span className="text-green-600 font-semibold">● Verified Active</span></p>
                  </div>
                  
                  <button 
                    onClick={handleLogout}
                    className="w-full bg-red-50 hover:bg-red-600 text-red-600 hover:text-white py-3 rounded-2xl font-bold text-sm transition mt-auto mb-2 border border-red-200 hover:border-transparent text-center shadow-xs"
                  >
                    Logout Account
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Beautiful High Quality Immersive Zoom Overlay */}
      {showBigImage && (
        <div 
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 transition-all duration-300 animate-fade-in"
          onClick={() => setShowBigImage(false)}
        >
          <div className="absolute top-5 right-5 text-white/70 hover:text-white text-lg font-medium bg-white/10 p-2 rounded-full cursor-pointer transition">
            ✕ Close
          </div>
          <div 
            className="relative max-w-full max-h-[80vh] md:max-w-xl flex items-center justify-center scale-95 animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            <img 
              src={userAvatar} 
              alt="Zoomed Immersive Profile" 
              className="max-w-full max-h-[75vh] rounded-2xl object-contain shadow-2xl border-4 border-white/10" 
            />
          </div>
          <p className="text-white/50 text-xs mt-4 font-light tracking-widest uppercase">Click outside to return</p>
        </div>
      )}
    </div>
  );
}