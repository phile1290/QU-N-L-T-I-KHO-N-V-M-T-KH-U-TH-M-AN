import React, { useState } from 'react';
import { X, Save, RefreshCw, Key, Download, Upload } from 'lucide-react';
import { AppSettings, AppData } from '../types';
import Swal from 'sweetalert2';

interface SettingsModalProps {
  settings: AppSettings;
  isOpen: boolean;
  onClose: () => void;
  onSave: (settings: AppSettings) => void;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ settings, isOpen, onClose, onSave, onExport, onImport }) => {
  const [formData, setFormData] = useState<AppSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (isOpen) {
      setFormData(settings);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    // @ts-ignore
    const val = type === 'checkbox' ? e.target.checked : value;
    setFormData(prev => ({ ...prev, [name]: val }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Đã lưu cấu hình', timer: 1500, showConfirmButton: false });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-800 w-full max-w-lg rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex justify-between items-center p-5 border-b border-slate-100 dark:border-slate-700">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
             <Key className="text-blue-500" /> Cài đặt & Dữ liệu
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Gemini Settings */}
          <div className="space-y-4">
             <h3 className="font-semibold text-sm text-slate-500 dark:text-slate-400 uppercase tracking-wider">Cấu Hình AI (Gemini)</h3>
             
             <div>
               <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                 API Key <span className="font-normal text-xs text-slate-400 ml-1">(Bỏ trống để dùng mặc định hệ thống)</span>
               </label>
               <div className="relative">
                 <input 
                   type={showKey ? "text" : "password"} 
                   name="geminiApiKey" 
                   value={formData.geminiApiKey} 
                   onChange={handleChange}
                   placeholder="AIzaSy..."
                   className="w-full pl-3 pr-10 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                 />
                 <button type="button" onClick={() => setShowKey(!showKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-500">
                   {showKey ? <RefreshCw size={16} /> : <Key size={16} />}
                 </button>
               </div>
             </div>

             <div>
               <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">AI Model</label>
               <select 
                 name="aiModel" value={formData.aiModel} onChange={handleChange}
                 className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
               >
                 <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                 <option value="gemini-3.0-flash">Gemini 3.0 Flash</option>
                 <option value="gemini-3.0-pro">Gemini 3.0 Pro</option>
               </select>
             </div>
          </div>

          <div className="h-px bg-slate-100 dark:bg-slate-700 my-4 w-full"></div>

          {/* Backup/Restore Settings */}
          <div className="space-y-4">
             <h3 className="font-semibold text-sm text-slate-500 dark:text-slate-400 uppercase tracking-wider">Dữ liệu</h3>
             <div className="flex gap-3">
                 <button type="button" onClick={onExport} className="flex-1 flex flex-col items-center justify-center p-3 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-blue-50 dark:hover:bg-slate-700 transition duration-200 group text-slate-600 dark:text-slate-300">
                    <Download className="mb-1 text-slate-400 group-hover:text-blue-500" size={24}/>
                    <span className="text-sm font-medium">Xuất dữ liệu (JSON)</span>
                 </button>
                 
                 <button type="button" onClick={() => fileInputRef.current?.click()} className="flex-1 flex flex-col items-center justify-center p-3 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-green-50 dark:hover:bg-slate-700 transition duration-200 group text-slate-600 dark:text-slate-300">
                    <Upload className="mb-1 text-slate-400 group-hover:text-green-500" size={24}/>
                    <span className="text-sm font-medium">Nhập dữ liệu</span>
                 </button>
                 <input type="file" accept=".json" className="hidden" ref={fileInputRef} onChange={onImport} />
             </div>
          </div>

          <div className="h-px bg-slate-100 dark:bg-slate-700 my-4 w-full"></div>
          
          <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-slate-800 dark:text-slate-200">Giao diện Tối (Dark Mode)</h3>
                <p className="text-xs text-slate-500">Chuyển đổi giao diện sáng/tối</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" name="theme" checked={formData.theme === 'dark'} onChange={(e) => setFormData(prev => ({ ...prev, theme: e.target.checked ? 'dark' : 'light'}))} className="sr-only peer" />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
              </label>
          </div>

          <div className="pt-4 flex justify-end gap-3">
             <button type="button" onClick={onClose} className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 rounded-lg transition-colors">
               Đóng
             </button>
             <button type="submit" className="px-5 py-2 font-medium text-white bg-slate-800 hover:bg-slate-900 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg transition-all flex items-center gap-2 shadow-md">
               <Save size={18} /> Lưu Cài Đặt
             </button>
          </div>
        </form>
      </div>
    </div>
  );
}
