import React, { useEffect, useState } from 'react';
import { collection, query, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Shield, Trash2, Edit2, ShieldAlert, CheckCircle, XCircle } from 'lucide-react';
import Swal from 'sweetalert2';

interface AdminPanelProps {
  onClose: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onClose }) => {
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'users'));
    const unsub = onSnapshot(q, (snap) => {
      const u: any[] = [];
      snap.forEach(d => u.push({ id: d.id, ...d.data() }));
      setUsers(u);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'users'));
    return () => unsub();
  }, []);

  const toggleStatus = async (userId: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, 'users', userId), { isActive: !currentStatus });
      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Trạng thái đã cập nhật', timer: 1500, showConfirmButton: false });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const deleteUser = (userId: string, username: string) => {
    Swal.fire({
      title: 'Cảnh báo!',
      text: `Xoá người dùng ${username}? Họ sẽ không thể đăng nhập lại. Dữ liệu (entries) sẽ bị mồ côi nếu không xoá.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonText: 'Huỷ'
    }).then(async (result) => {
      if (result.isConfirmed) {
         try {
           await deleteDoc(doc(db, 'users', userId));
           Swal.fire('Đã xoá!', 'Tài khoản đã bị xoá.', 'success');
         } catch(e) {
           handleFirestoreError(e, OperationType.DELETE, `users/${userId}`);
         }
      }
    });
  };

  const editUser = async (user: any) => {
    const { value: newName } = await Swal.fire({
      title: 'Đổi tên người dùng',
      input: 'text',
      inputValue: user.username,
      showCancelButton: true,
      inputValidator: (value) => {
        if (!value) return 'Không được để trống!';
        return null;
      }
    });
    if (newName) {
       try {
         await updateDoc(doc(db, 'users', user.id), { username: newName });
         Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Tên đã cập nhật', timer: 1500, showConfirmButton: false });
       } catch (error) {
         handleFirestoreError(error, OperationType.UPDATE, `users/${user.id}`);
       }
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 absolute top-0 right-0 w-full md:w-[600px] z-50 shadow-2xl">
       <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-red-100 text-red-600 rounded-xl flex items-center justify-center">
                <ShieldAlert size={20} />
             </div>
             <div>
                <h2 className="text-xl font-bold text-slate-800 dark:text-white">Admin Panel</h2>
                <p className="text-sm text-slate-500">Quản lý tài khoản người dùng</p>
             </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-800 dark:hover:text-white font-medium py-2 px-4 rounded-lg bg-slate-100 dark:bg-slate-800">
             Đóng
          </button>
       </div>
       
       <div className="p-6 overflow-y-auto flex-1">
          <div className="space-y-4">
             {users.map(u => (
               <div key={u.id} className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center text-white font-bold text-lg hidden sm:flex">
                      {u.username?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                        {u.username} 
                        {u.role === 'admin' && <span className="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-md">Admin</span>}
                      </div>
                      <div className="text-sm text-slate-500 mt-0.5">UID: <span className="font-mono text-xs">{u.id.slice(0, 10)}...</span></div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                     <button onClick={() => toggleStatus(u.id, u.isActive)} className={`p-2 rounded-lg flex items-center gap-1 text-sm font-medium transition-colors ${u.isActive ? 'text-green-600 hover:bg-green-50 dark:hover:bg-green-500/10' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700'}`} title={u.isActive ? "Khoá tài khoản" : "Mở khoá tài khoản"}>
                       {u.isActive ? <CheckCircle size={18} /> : <XCircle size={18} />}
                     </button>
                     <button onClick={() => editUser(u)} className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors">
                       <Edit2 size={18} />
                     </button>
                     <button onClick={() => deleteUser(u.id, u.username)} disabled={u.role === 'admin'} className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-30 disabled:hover:bg-transparent">
                       <Trash2 size={18} />
                     </button>
                  </div>
               </div>
             ))}
          </div>
       </div>
    </div>
  );
}
