import React, { useState } from 'react';
import { Shield, UserPlus, LogIn, Eye, EyeOff } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import Swal from 'sweetalert2';

interface AuthScreenProps {
  onLoginSuccess: (username: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      Swal.fire({ icon: 'warning', title: 'Thiếu thông tin', text: 'Vui lòng nhập tài khoản và mật khẩu' });
      return;
    }
    
    // Add a minimum password length
    if (password.length < 6) {
      Swal.fire({ icon: 'warning', title: 'Lỗi mật khẩu', text: 'Mật khẩu phải chứa ít nhất 6 ký tự' });
      return;
    }

    setIsLoading(true);
    const email = `${username.toLowerCase()}@vaultai.local`;

    try {
      if (isLogin) {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const userDoc = await getDoc(doc(db, 'users', cred.user.uid));
        if (userDoc.exists()) {
           const userData = userDoc.data();
           if (userData.isActive === false) {
              await auth.signOut();
              throw new Error('Tài khoản của bạn đã bị khoá. Vui lòng liên hệ Admin.');
           }
        } else {
           // Admin xoá userDoc -> không được phép đăng nhập lại
           await auth.signOut();
           throw new Error('Sai tên đăng nhập hoặc mật khẩu!');
        }
        onLoginSuccess(username);
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Đăng nhập thành công', timer: 1500, showConfirmButton: false });
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, 'users', cred.user.uid), {
          username,
          role: (username.toLowerCase() === 'admin' || username.toLowerCase() === 'thayphithma') ? 'admin' : 'user',
          isActive: true,
          createdAt: Date.now()
        });
        onLoginSuccess(username);
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Đăng ký thành công', timer: 1500, showConfirmButton: false });
      }
    } catch (error: any) {
      console.error(error);
      let message = 'Có lỗi xảy ra.';
      if (error.code === 'auth/email-already-in-use') {
        message = 'Tên đăng nhập đã tồn tại, vui lòng chọn tên khác!';
      } else if (error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
        message = 'Sai tên đăng nhập hoặc mật khẩu!';
      } else if (error.code === 'auth/operation-not-allowed') {
        message = 'Vui lòng bật tính năng xác thực bằng Email/Mật khẩu trong Firebase Console!';
      } else if (error instanceof Error) {
        message = error.message;
      }
      Swal.fire({ icon: 'error', title: 'Lỗi', text: message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-4 transition-colors duration-300">
      <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl gradient-bg flex items-center justify-center text-white shadow-lg mb-4">
            <Shield size={32} className="fill-white/20" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">VaultAI</h1>
          <p className="text-slate-400 dark:text-slate-500 text-xs mt-1 text-center font-medium italic opacity-80">Ứng dụng được phát triển bởi thầy giáo Lê Văn Phi</p>
          <p className="text-slate-500 text-sm mt-4">{isLogin ? 'Đăng nhập để tiếp tục' : 'Tạo tài khoản mới'}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" autoComplete="off">
          <div>
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tên đăng nhập</label>
             <input 
               type="text" value={username} onChange={e => setUsername(e.target.value)} required
               placeholder="Nhập tên đăng nhập..."
               autoComplete="new-password"
               className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-white"
             />
          </div>
          <div>
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Mật khẩu</label>
             <div className="relative">
               <input 
                 type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} required
                 placeholder="••••••••"
                 autoComplete="new-password"
                 className="w-full pl-4 pr-12 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-white"
               />
               <button 
                 type="button" 
                 onClick={() => setShowPassword(!showPassword)}
                 className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
               >
                 {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
               </button>
             </div>
          </div>
          
          <button disabled={isLoading} type="submit" className="w-full py-3 px-4 bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white font-medium rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-70">
            {isLogin ? <><LogIn size={18} /> Đăng Nhập</> : <><UserPlus size={18} /> Đăng Ký</>}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            type="button" 
            onClick={() => setIsLogin(!isLogin)}
            className="text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            {isLogin ? 'Chưa có tài khoản? Đăng ký ngay' : 'Đã có tài khoản? Đăng nhập'}
          </button>
        </div>
      </div>
    </div>
  );
};
