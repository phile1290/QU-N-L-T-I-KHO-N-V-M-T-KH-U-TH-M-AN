import React, { useState, useEffect } from 'react';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { collection, doc, onSnapshot, setDoc, deleteDoc, getDoc, query, where } from 'firebase/firestore';
import { AppData, AppSettings, ServiceEntry, defaultSettings } from './types';
import { ServiceCard } from './components/ServiceCard';
import { ServiceFormModal } from './components/ServiceFormModal';
import { SettingsModal } from './components/SettingsModal';
import { AIPanel } from './components/AIPanel';
import { AdminPanel } from './components/AdminPanel';
import { Search, Plus, Settings, Sparkles, Shield, LogOut, Save, ShieldAlert, Eye, EyeOff } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { v4 as uuidv4 } from 'uuid';
import Swal from 'sweetalert2';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<AppData | null>(null);
  
  // UI State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất cả');
  const [formOpen, setFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ServiceEntry | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Quick Add Form State
  const [quickAdd, setQuickAdd] = useState({ name: '', url: '', username: '', password: '' });
  const [showQuickPassword, setShowQuickPassword] = useState(false);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setData(null);
        setIsAdmin(false);
      } else {
         const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
         if (userDoc.exists()) {
            const u = userDoc.data();
            setIsAdmin(u.role === 'admin');
            if (u.isActive === false) {
               await signOut(auth);
            }
         } else if (currentUser.email === 'admin@vaultai.local' || currentUser.email === 'thayphithma@vaultai.local') {
            setIsAdmin(true);
         }
      }
    });
    return () => unsubscribe();
  }, []);

  // Data Listener
  useEffect(() => {
    if (!user) return;
    
    // Listen to Settings
    const settingsUnsub = onSnapshot(doc(db, 'settings', user.uid), (docSnap) => {
      let settings = { ...defaultSettings, userId: user.uid };
      if (docSnap.exists()) {
         settings = { ...settings, ...docSnap.data() } as AppSettings & {userId: string};
      }
      setData(prev => ({
        entries: prev?.entries || [],
        settings: settings
      }));
    }, (err) => handleFirestoreError(err, OperationType.GET, `settings/${user.uid}`));

    // Listen to Entries
    const entriesRef = query(collection(db, 'entries'), where('userId', '==', user.uid));
    const entriesUnsub = onSnapshot(entriesRef, (snapshot) => {
      const entries: ServiceEntry[] = [];
      snapshot.forEach(doc => {
         const d = doc.data();
         entries.push(d as ServiceEntry);
      });
      setData(prev => ({
        settings: prev?.settings || { ...defaultSettings, userId: user.uid },
        entries
      }));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'entries'));

    return () => {
       settingsUnsub();
       entriesUnsub();
    };
  }, [user]);

  useEffect(() => {
    if (data?.settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [data?.settings.theme]);

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleLoginSuccess = () => {
    // onAuthStateChanged handles this automatically
  };

  if (!user) {
    return <AuthScreen onLoginSuccess={handleLoginSuccess} />;
  }

  if (!data) return <div className="h-screen w-screen flex items-center justify-center dark:bg-slate-900"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div></div>;

  const categories = ['Tất cả', ...Array.from(new Set(data.entries.map(e => e.category)))];

  const filteredEntries = data.entries.filter(entry => {
    const matchSearch = entry.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        entry.url.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (entry.tags && entry.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())));
    const matchCat = selectedCategory === 'Tất cả' || entry.category === selectedCategory;
    return matchSearch && matchCat;
  }).sort((a,b) => b.createdAt - a.createdAt);

  const displayUsername = user.email ? user.email.split('@')[0] : 'User';

  // Handlers
  const normalizeUrl = (url: string) => url.trim().toLowerCase().replace(/\/$/, "").replace(/^https?:\/\//, "");

  const handleSaveEntry = async (entry: ServiceEntry) => {
    const isDuplicate = data?.entries.some(e => e.id !== entry.id && normalizeUrl(e.url) === normalizeUrl(entry.url));
    if (isDuplicate) {
      Swal.fire({ icon: 'warning', title: 'Đã tồn tại', text: 'Đường link này đã được lưu trước đó!' });
      return;
    }

    try {
      await setDoc(doc(db, 'entries', entry.id), { ...entry, userId: user.uid });
      setFormOpen(false);
      setEditingEntry(null);
      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Đã lưu thành công!', timer: 1500, showConfirmButton: false });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `entries/${entry.id}`);
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAdd.name || !quickAdd.url) {
      Swal.fire({ icon: 'warning', title: 'Thiếu thông tin', text: 'Vui lòng nhập Tên và Link ứng dụng' });
      return;
    }

    if (data?.entries.some(e => normalizeUrl(e.url) === normalizeUrl(quickAdd.url))) {
      Swal.fire({ icon: 'warning', title: 'Đã tồn tại', text: 'Đường link này đã được lưu trước đó!' });
      return;
    }

    const newEntry: ServiceEntry & {userId: string} = {
      id: uuidv4(),
      name: quickAdd.name,
      url: quickAdd.url,
      username: quickAdd.username,
      password: quickAdd.password,
      category: 'Chung',
      tags: [],
      notes: '',
      createdAt: Date.now(),
      userId: user.uid
    };

    try {
      await setDoc(doc(db, 'entries', newEntry.id), newEntry);
      setQuickAdd({ name: '', url: '', username: '', password: '' });
      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Đã lưu ứng dụng!', timer: 1500, showConfirmButton: false });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `entries/${newEntry.id}`);
    }
  };

  const handleDeleteEntry = (id: string) => {
    Swal.fire({
      title: 'Bạn có chắc chắn?',
      text: "Dữ liệu bị xoá sẽ không thể khôi phục!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Vâng, xoá nó!',
      cancelButtonText: 'Huỷ'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await deleteDoc(doc(db, 'entries', id));
          Swal.fire('Đã xoá!', 'Trang web đã được xoá.', 'success');
        } catch (e) {
           handleFirestoreError(e, OperationType.DELETE, `entries/${id}`);
        }
      }
    });
  };

  const handleSaveSettings = async (newSettings: AppSettings) => {
    try {
      await setDoc(doc(db, 'settings', user.uid), { ...newSettings, userId: user.uid });
    } catch(e) {
      handleFirestoreError(e, OperationType.WRITE, `settings/${user.uid}`);
    }
  };

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
    const dt = new Date();
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href",     dataStr);
    downloadAnchorNode.setAttribute("download", `vaultai_backup_${dt.toISOString().slice(0,10)}.json`);
    document.body.appendChild(downloadAnchorNode); 
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const importedData = JSON.parse(event.target?.result as string);
        if (importedData.entries) {
          // Import entries sequentially
          for (const entry of importedData.entries) {
            await setDoc(doc(db, 'entries', entry.id), { ...entry, userId: user.uid });
          }
          if (importedData.settings) {
            await setDoc(doc(db, 'settings', user.uid), { ...importedData.settings, userId: user.uid });
          }
          Swal.fire('Thành công', 'Dữ liệu đã nạp lên Cloud!', 'success');
        } else {
          throw new Error('Định dạng không hợp lệ');
        }
      } catch (err) {
        Swal.fire('Lỗi', 'Không thể đọc file JSON hoặc lỗi đồng bộ', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; 
  };

  const openAddForm = () => {
    setEditingEntry(null);
    setFormOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-slate-900 font-sans transition-colors duration-300">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 h-screen sticky top-0 shrink-0 shadow-sm z-10">
        <div className="p-6">
           <div className="flex flex-col mb-8">
             <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center text-white shadow-md">
                 <Shield size={22} className="fill-white/20" />
               </div>
               <h1 className="text-2xl font-bold gradient-text tracking-tight">VaultAI</h1>
             </div>
             <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 italic font-medium opacity-80 leading-relaxed pr-2">Ứng dụng được phát triển bởi thầy giáo Lê Văn Phi</p>
           </div>

           <div className="flex items-center gap-2 px-1 mb-8 text-sm text-slate-500 font-medium">
             <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center font-bold">
               {displayUsername.charAt(0).toUpperCase()}
             </div>
             <span className="truncate flex-1">{displayUsername}</span>
           </div>

           <nav className="space-y-1">
             <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-3">Danh mục</h3>
             {categories.map(cat => (
               <button 
                 key={cat}
                 onClick={() => setSelectedCategory(cat)}
                 className={`w-full text-left px-3 py-2.5 rounded-lg font-medium transition-colors ${selectedCategory === cat ? 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700/50'}`}
               >
                 {cat}
               </button>
             ))}
           </nav>
        </div>
        
        <div className="mt-auto p-4 border-t border-slate-100 dark:border-slate-700 space-y-2">
            <button onClick={() => setAiPanelOpen(true)} className="w-full flex items-center gap-3 px-3 py-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-amber-400 rounded-lg font-medium transition-colors">
              <Sparkles size={18} /> Chat với AI
            </button>
            {isAdmin && (
              <button onClick={() => setAdminPanelOpen(true)} className="w-full flex items-center gap-3 px-3 py-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 rounded-lg font-medium transition-colors">
                <ShieldAlert size={18} /> Admin Panel
              </button>
            )}
            <button onClick={() => setSettingsOpen(true)} className="w-full flex items-center gap-3 px-3 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700 rounded-lg font-medium transition-colors">
              <Settings size={18} /> Cài đặt
            </button>
            <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10 rounded-lg font-medium transition-colors">
              <LogOut size={18} /> Đăng xuất
            </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Mobile Header */}
        <header className="md:hidden bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-4 sticky top-0 z-20 flex items-center justify-between">
           <div className="flex flex-col">
             <div className="flex items-center gap-2">
               <Shield size={24} className="text-blue-500" />
               <h1 className="text-xl font-bold text-slate-800 dark:text-white">VaultAI</h1>
             </div>
             <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 italic font-medium opacity-80">Ứng dụng được phát triển bởi thầy giáo Lê Văn Phi</p>
           </div>
           <div className="flex items-center gap-2">
             {isAdmin && <button onClick={() => setAdminPanelOpen(true)} className="p-2 text-red-500 bg-red-50 dark:bg-red-900/20 rounded-full"><ShieldAlert size={20} /></button>}
             <button onClick={() => setAiPanelOpen(true)} className="p-2 text-amber-500 bg-amber-50 dark:bg-amber-500/10 rounded-full"><Sparkles size={20} /></button>
             <button onClick={() => setSettingsOpen(true)} className="p-2 text-slate-500 dark:text-slate-400"><Settings size={20} /></button>
             <button onClick={handleLogout} className="p-2 text-red-500 dark:text-red-400"><LogOut size={20} /></button>
           </div>
        </header>

        {/* Quick Add Form */}
        <div className="p-6 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700">
           <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-4">
              <Plus size={20} className="text-blue-500" /> Thêm nhanh liên kết
           </h2>
           <form onSubmit={handleQuickAdd} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" autoComplete="off">
              <input 
                type="text" required placeholder="Tên ứng dụng *"
                value={quickAdd.name} onChange={e => setQuickAdd({...quickAdd, name: e.target.value})}
                autoComplete="off"
                className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-white"
              />
              <input 
                type="text" required placeholder="Đường link ứng dụng *"
                value={quickAdd.url} onChange={e => setQuickAdd({...quickAdd, url: e.target.value})}
                autoComplete="off"
                className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-white"
              />
              <input 
                type="text" placeholder="Tài khoản đăng nhập (Tùy chọn)"
                value={quickAdd.username} onChange={e => setQuickAdd({...quickAdd, username: e.target.value})}
                autoComplete="new-password"
                className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-white"
              />
              <div className="flex gap-2 relative">
                <div className="relative flex-1">
                  <input 
                    type={showQuickPassword ? "text" : "password"} placeholder="Mật khẩu (Tùy chọn)"
                    value={quickAdd.password} onChange={e => setQuickAdd({...quickAdd, password: e.target.value})}
                    autoComplete="new-password"
                    className="w-full pl-4 pr-10 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-white"
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowQuickPassword(!showQuickPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showQuickPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <button type="submit" className="shrink-0 aspect-square h-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md transition-colors flex items-center justify-center">
                  <Save size={20} />
                </button>
              </div>
           </form>
        </div>

        {/* Topbar */}
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
           <div>
             <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Danh sách đã lưu</h2>
             <p className="text-slate-500 text-sm mt-1">Đang hiển thị {filteredEntries.length} mục thuộc "{selectedCategory}"</p>
           </div>

           <div className="relative w-full flex gap-2 sm:w-96">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search size={18} className="text-slate-400" />
                </div>
                <input 
                  type="text" 
                  placeholder="Tìm kiếm trang web..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border-none shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-xl text-slate-800 dark:text-white transition-shadow"
                />
              </div>
           </div>
        </div>

        {/* Mobile Categories Scroll */}
        <div className="md:hidden px-6 pb-2 overflow-x-auto whitespace-nowrap hide-scrollbar flex gap-2">
          {categories.map(cat => (
             <button 
               key={cat} onClick={() => setSelectedCategory(cat)}
               className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${selectedCategory === cat ? 'bg-blue-500 text-white' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 shadow-sm'}`}
             >
               {cat}
             </button>
          ))}
        </div>

        {/* Grid Content */}
        <div className="flex-1 p-6 pt-2 overflow-y-auto">
          {filteredEntries.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto">
              <div className="w-24 h-24 bg-blue-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6 shadow-inner">
                 <Shield size={40} className="text-blue-300 dark:text-slate-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Chưa có dữ liệu nào</h3>
              <p className="text-slate-500 mb-8">Sử dụng thanh "Thêm nhanh liên kết" phía trên để điền ứng dụng và mật khẩu nhé.</p>
            </div>
          ) : (
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-20">
              {filteredEntries.map(entry => (
                <ServiceCard 
                  key={entry.id} 
                  entry={entry} 
                  onEdit={(e) => { setEditingEntry(e); setFormOpen(true); }}
                  onDelete={handleDeleteEntry}
                />
              ))}
            </div>
          )}
        </div>

      </main>

      {/* Overlays & Modals */}
      <ServiceFormModal 
         isOpen={formOpen} 
         onClose={() => setFormOpen(false)} 
         entry={editingEntry}
         onSave={handleSaveEntry}
         settings={data.settings}
      />

      <SettingsModal 
         isOpen={settingsOpen}
         onClose={() => setSettingsOpen(false)}
         settings={data.settings}
         onSave={handleSaveSettings}
         onExport={handleExport}
         onImport={handleImport}
      />

      <AIPanel 
         isOpen={aiPanelOpen}
         onClose={() => setAiPanelOpen(false)}
         entries={data.entries}
         settings={data.settings}
      />

      {adminPanelOpen && <AdminPanel onClose={() => setAdminPanelOpen(false)} />}
    </div>
  );
}

