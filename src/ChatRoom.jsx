// ChatRoom.jsx
import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db, auth } from './firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, updateDoc, deleteDoc, setDoc, getDoc } from 'firebase/firestore';
import { signOut, updateProfile, updatePassword } from 'firebase/auth';

export default function ChatRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const messagesEndRef = useRef(null);

  // Sidebar & Settings States
  const [showSidebar, setShowSidebar] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showBigImage, setShowBigImage] = useState(false); 
  const [newName, setNewName] = useState('');
  const [newPhotoFile, setNewPhotoFile] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [customAvatar, setCustomAvatar] = useState('');

  useEffect(() => {
    const fetchUserData = async () => {
      if (auth.currentUser) {
        setCurrentUser(auth.currentUser);
        setNewName(auth.currentUser.displayName || '');
        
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

  useEffect(() => {
    const q = query(
      collection(db, 'messages'),
      orderBy('timestamp', 'asc')
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .filter((msg) => msg.roomId === roomId);
      setMessages(msgs);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });
    return unsub;
  }, [roomId]);

  const sendMessage = async (e) => {
  e.preventDefault();
  
  // 1. Agar input khali hai ya user logged in nahi hai, to yahin ruk jao
  if (!input.trim() || !currentUser) return;
  
  // 2. Message ko pehle hi variable mein save karlo aur input field ko AIK DAM khali kar do
  const messageText = input;
  setInput(''); 

  try {
    const userDisplayName = currentUser.displayName || currentUser.email?.split('@')[0] || 'Anonymous';
    
    // 3. Ab background mein Firestore mein message add hota rahega
    await addDoc(collection(db, 'messages'), {
      roomId,
      text: messageText, // Variable wala text use karein yahan
      user: userDisplayName,
      userImg: customAvatar || currentUser.photoURL || '',
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    console.error("Message send karne mein error aaya: ", error);
  }
};

  const handleEdit = async (msgId) => {
    if (!editText.trim()) return;
    await updateDoc(doc(db, 'messages', msgId), { text: editText });
    setEditingId(null);
    setEditText('');
  };

  const handleDelete = async (msgId) => {
    await deleteDoc(doc(db, 'messages', msgId));
  };

  const startEdit = (msg) => {
    setEditingId(msg.id);
    setEditText(msg.text);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 1500000) {
        setStatusMsg({ type: 'error', text: 'Image too large. Choose under 1.5MB.' });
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
        await updateProfile(auth.currentUser, {
          displayName: newName
        });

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
          if (newPassword.length < 6) throw new Error("Password min 6 chars.");
          await updatePassword(auth.currentUser, newPassword);
        }
        setStatusMsg({ type: 'success', text: 'Updated successfully!' });
        setCurrentUser({ ...auth.currentUser });
        setNewPassword('');
        setNewPhotoFile('');
        setTimeout(() => setShowSettings(false), 1500);
      }
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const handleLogout = async () => {
    if(currentUser) localStorage.removeItem(`avatar_${currentUser.uid}`);
    await signOut(auth);
    navigate('/');
  };

  const myName = currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Anonymous';
  const myAvatar = customAvatar || currentUser?.photoURL || `https://ui-avatars.com/api/?name=${myName}&background=random`;

  return (
  <div className="h-screen bg-gray-100 flex flex-col relative overflow-hidden">
    
    {/* FIXED HEADER / NAVBAR */}
    <div className="bg-white shadow p-4 flex justify-between items-center text-lg font-bold z-20 shrink-0">
      <div className="flex items-center gap-2">
        <button 
          onClick={() => navigate('/join')} 
          className="text-sm bg-gray-200 hover:bg-gray-300 px-3 py-1 rounded font-medium mr-2"
        >
          ← Back
        </button>
        <span>Room: {roomId}</span>
      </div>
      
      {currentUser && (
        <button 
          onClick={() => setShowSidebar(true)}
          className="flex items-center gap-2 text-sm font-normal text-gray-700 hover:opacity-80 focus:outline-none"
        >
          <span>{myName}</span>
          <img 
            src={myAvatar} 
            alt="Profile" 
            className="w-8 h-8 rounded-full border-2 border-green-500 object-cover shadow-xs"
          />
        </button>
      )}
    </div>

    {/* SCROLLABLE MESSAGE LIST AREA */}
    {/* h-full aur overflow-y-auto ab scrollbar ko sirf is section tak mehdood rakhenge */}
    <div className="flex-1 overflow-y-auto p-4 space-y-2 z-10 h-full">
      {messages.map((msg) => (
        <div key={msg.id} className="bg-white rounded-xl p-3 shadow-xs relative group flex flex-col border border-gray-100 max-w-full">
          <div className="flex items-center gap-2 mb-1">
            <img 
              src={msg.userImg || `https://ui-avatars.com/api/?name=${msg.user}&background=random`} 
              alt="user" 
              className="w-6 h-6 rounded-full object-cover border"
            />
            <span className="font-bold text-blue-600 text-xs">{msg.user}</span>
          </div>
          <p className="text-gray-800 text-sm whitespace-pre-wrap wrap-break-word">{msg.text}</p>
          
          {msg.user === myName && (
            <div className="absolute right-2 top-2 hidden group-hover:flex gap-1 bg-white/80 p-0.5 rounded shadow-xs">
              <button onClick={() => startEdit(msg)} className="text-[10px] bg-yellow-400 font-bold px-2 py-0.5 rounded hover:bg-yellow-500">Edit</button>
              <button onClick={() => handleDelete(msg.id)} className="text-[10px] bg-red-500 font-bold px-2 py-0.5 rounded text-white hover:bg-red-600">Delete</button>
            </div>
          )}
          
          {editingId === msg.id && (
            <div className="mt-2 flex gap-1">
              <input
                className="flex-1 border rounded px-2 py-1 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
              />
              <button onClick={() => handleEdit(msg.id)} className="bg-green-500 text-white px-2 py-1 rounded text-xs font-bold">Save</button>
              <button onClick={() => setEditingId(null)} className="bg-gray-400 text-white px-2 py-1 rounded text-xs font-bold">Cancel</button>
            </div>
          )}
        </div>
      ))}
      <div ref={messagesEndRef} />
    </div>
    
    {/* FIXED FOOTER INPUT FORM */}
    <form onSubmit={sendMessage} className="p-4 bg-white border-t flex gap-2 z-10 shrink-0">
      <input
        className="flex-1 border rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder="Type a message..."
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2 rounded-xl text-sm transition shadow-sm">
        Send
      </button>
    </form>

    {/* Right Sidebar Overlay */}
    {showSidebar && (
      <div className="fixed inset-0 z-40 flex justify-end">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" onClick={() => { setShowSidebar(false); setShowSettings(false); }} />
        
        <div className="w-80 bg-white h-full shadow-2xl p-6 flex flex-col relative z-50">
          <button onClick={() => { setShowSidebar(false); setShowSettings(false); }} className="absolute top-5 left-5 text-gray-400 font-bold text-xl">✕</button>
          <button onClick={() => setShowSettings(!showSettings)} className="absolute top-5 right-5 text-gray-500 hover:text-blue-600">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>

          <div className="mt-14 flex flex-col items-center flex-1">
            <button onClick={() => setShowBigImage(true)} className="focus:outline-none group relative mb-4 transform transition hover:scale-105">
              <img src={myAvatar} alt="Avatar" className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-xl group-hover:brightness-90 transition" />
              <div className="absolute inset-0 bg-black/20 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition text-white text-xs font-semibold">View Large</div>
            </button>
            
            <h2 className="text-xl font-bold text-gray-800">{myName}</h2>
            <p className="text-sm text-gray-400 mb-6">{currentUser?.email}</p>
            <hr className="w-full my-2" />

            {showSettings ? (
              <form onSubmit={handleUpdateProfile} className="w-full space-y-4 text-left mt-2">
                {statusMsg.text && <div className={`text-xs p-2.5 bg-blue-50 text-blue-700 rounded-lg border font-medium`}>{statusMsg.text}</div>}
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Display Name</label>
                  <input type="text" className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500" value={newName} onChange={(e) => setNewName(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Select Profile Picture (Gallery)</label>
                  <input type="file" accept="image/*" className="w-full text-xs text-gray-500 cursor-pointer" onChange={handleFileChange} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">New Password</label>
                  <input type="password" className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500" placeholder="Optional" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-xl text-xs font-bold transition">Save Changes</button>
              </form>
            ) : (
              <button onClick={handleLogout} className="w-full bg-red-50 hover:bg-red-600 text-red-600 hover:text-white py-3 rounded-2xl font-bold text-sm transition mt-auto mb-2 border border-red-200">Logout Account</button>
            )}
          </div>
        </div>
      </div>
    )}

    {/* Large Image Modal Overlay */}
    {showBigImage && (
      <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 cursor-pointer" onClick={() => setShowBigImage(false)}>
        <div className="absolute top-5 right-5 text-white/70 hover:text-white text-sm bg-white/10 px-3 py-1.5 rounded-full transition">✕ Close</div>
        <div className="relative max-w-full max-h-[80vh] md:max-w-xl flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
          <img src={myAvatar} alt="Zoomed Immersive" className="max-w-full max-h-[75vh] rounded-2xl object-contain shadow-2xl border-4 border-white/10" />
        </div>
      </div>
    )}
  </div>
);
}