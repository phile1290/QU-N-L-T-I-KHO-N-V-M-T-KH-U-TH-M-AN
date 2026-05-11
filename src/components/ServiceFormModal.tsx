import React, { useState } from 'react';
import { X, Save, Bot, Loader2, Eye, EyeOff } from 'lucide-react';
import { ServiceEntry } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { callGeminiAI } from '../lib/gemini';
import Swal from 'sweetalert2';

interface ServiceFormModalProps {
  entry?: ServiceEntry | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (entry: ServiceEntry) => void;
  settings?: any;
}

export const ServiceFormModal: React.FC<ServiceFormModalProps> = ({ entry, isOpen, onClose, onSave, settings }) => {
  const [formData, setFormData] = useState<Partial<ServiceEntry>>(
    entry || {
      name: '', url: '', username: '', password: '', category: 'Chung', tags: [], notes: ''
    }
  );
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Initialize form when opening/changing entry
  React.useEffect(() => {
    if (isOpen) {
      if (entry) {
        setFormData({ ...entry });
      } else {
        setFormData({ name: '', url: '', username: '', password: '', category: 'Chung', tags: [], notes: '' });
      }
    }
  }, [entry, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleTagsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const tags = e.target.value.split(',').map(t => t.trim()).filter(Boolean);
    setFormData(prev => ({ ...prev, tags }));
  };

  const handleAutoFillAi = async () => {
    if (!formData.url) {
      Swal.fire({ icon: 'warning', title: 'Thiếu URL', text: 'Vui lòng nhập URL trước khi phân tích AI' });
      return;
    }
    
    setIsGenerating(true);
    try {
      const prompt = `Phân tích domain/URL sau: "${formData.url}". Trả về JSON theo đúng format sau, không thêm markdown hay text nào khác:
{
  "name": "Tên website (ví dụ: Google, Facebook)",
  "category": "Danh mục (ví dụ: Công việc, Mạng xã hội, Giải trí, Tin tức, Mua sắm)",
  "tags": ["tag1", "tag2"],
  "notes": "Mô tả ngắn gọn về trang chức năng này (tiếng Việt)"
}`;
      
      const response = await callGeminiAI(prompt, settings?.geminiApiKey, settings?.aiModel);
      if (response) {
        const cleanJson = response.replace(/```json\n|\n```|```/g, '').trim();
        const data = JSON.parse(cleanJson);
        setFormData(prev => ({
          ...prev,
          name: prev.name || data.name || '',
          category: data.category || prev.category,
          tags: prev.tags?.length ? prev.tags : (data.tags || []),
          notes: prev.notes || data.notes || '',
        }));
        
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'AI đã điền thông tin!', timer: 2000, showConfirmButton: false });
      }
    } catch (error: any) {
      Swal.fire({ icon: 'error', title: 'AI Error', text: error.message });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.url) {
       Swal.fire({ icon: 'warning', title: 'Thiếu thông tin', text: 'Vui lòng nhập Tên và URL' });
       return;
    }

    const newEntry: ServiceEntry = {
      id: formData.id || uuidv4(),
      name: formData.name,
      url: formData.url,
      username: formData.username || '',
      password: formData.password || '',
      category: formData.category || 'Chung',
      tags: formData.tags || [],
      notes: formData.notes || '',
      createdAt: formData.createdAt || Date.now(),
    };

    onSave(newEntry);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-800 w-full max-w-lg rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex justify-between items-center p-5 border-b border-slate-100 dark:border-slate-700">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">
            {entry ? 'Chỉnh sửa liên kết' : 'Thêm liên kết mới'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-5 space-y-4" autoComplete="off">
          <div>
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">URL / Đường dẫn *</label>
             <div className="flex gap-2">
               <input 
                 type="text" name="url" value={formData.url} onChange={handleChange} required
                 placeholder="https://example.com"
                 autoComplete="new-password"
                 className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
               />
               <button 
                 type="button" onClick={handleAutoFillAi} disabled={isGenerating}
                 className="shrink-0 flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white rounded-lg text-sm font-medium transition-all disabled:opacity-70"
               >
                 {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Bot size={16} />}
                 Nạp tự động
               </button>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tên dịch vụ *</label>
                <input 
                  type="text" name="name" value={formData.name} onChange={handleChange} required
                  placeholder="Vd: Facebook"
                  autoComplete="new-password"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
             </div>
             <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Danh mục</label>
                <select 
                  name="category" value={formData.category} onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-200"
                >
                  <option value="Công việc">Công việc</option>
                  <option value="Mạng xã hội">Mạng xã hội</option>
                  <option value="Giải trí">Giải trí</option>
                  <option value="Tài chính">Tài chính</option>
                  <option value="Học tập">Học tập</option>
                  <option value="Khác">Khác</option>
                </select>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tài khoản (Tuỳ chọn)</label>
                <input 
                  type="text" name="username" value={formData.username} onChange={handleChange}
                  placeholder="Email hoặc Tên đăng nhập"
                  autoComplete="new-password"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
             </div>
             <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Mật khẩu (Tuỳ chọn)</label>
                <div className="relative">
                  <input 
                    type={showPassword ? "text" : "password"} name="password" value={formData.password} onChange={handleChange}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className="w-full pl-3 pr-10 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
             </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tags (Cách nhau bằng dấu phẩy)</label>
            <input 
              type="text" value={formData.tags?.join(', ')} onChange={handleTagsChange}
              placeholder="Vd: code, aws, important"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Ghi chú</label>
            <textarea 
              name="notes" value={formData.notes} onChange={handleChange} rows={2}
              placeholder="Thông tin thêm..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="pt-4 flex justify-end gap-3">
             <button type="button" onClick={onClose} className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 rounded-lg transition-colors">
               Huỷ bỏ
             </button>
             <button type="submit" className="px-5 py-2 font-medium text-white gradient-bg hover:opacity-90 rounded-lg transition-all flex items-center gap-2 shadow-md">
               <Save size={18} /> Lưu lại
             </button>
          </div>
        </form>
      </div>
    </div>
  );
}
