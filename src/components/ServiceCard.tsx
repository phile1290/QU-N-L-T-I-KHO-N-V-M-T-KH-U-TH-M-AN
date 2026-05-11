import React, { useState } from 'react';
import { Eye, EyeOff, Copy, ExternalLink, MoreVertical, Trash2, Edit2, Key, Tag, Clock } from 'lucide-react';
import { ServiceEntry } from '../types';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import Swal from 'sweetalert2';

interface ServiceCardProps {
  entry: ServiceEntry;
  onEdit: (entry: ServiceEntry) => void;
  onDelete: (id: string) => void;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({ entry, onEdit, onDelete }) => {
  const [showPassword, setShowPassword] = useState(false);

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: `Đã copy ${type}!`,
      showConfirmButton: false,
      timer: 1500
    });
  };

  const handleOpenUrl = () => {
    let url = entry.url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="glass-card p-5 group flex flex-col h-full transition-all duration-300 hover:shadow-lg dark:hover:shadow-slate-800/50 hover:-translate-y-1 relative">
      {/* Menu Actions */}
      <div className="absolute top-4 right-4 flex space-x-2 opacity-100 transition-opacity">
        <button onClick={() => onEdit(entry)} className="p-1.5 text-slate-500 hover:text-blue-500 bg-slate-100 dark:bg-slate-800 rounded-md">
          <Edit2 size={16} />
        </button>
        <button onClick={() => onDelete(entry.id)} className="p-1.5 text-slate-500 hover:text-red-500 bg-slate-100 dark:bg-slate-800 rounded-md">
          <Trash2 size={16} />
        </button>
      </div>

      <div className="flex items-center space-x-4 mb-4">
        <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center text-white font-bold text-xl shadow-md shrink-0">
          {entry.name.charAt(0).toUpperCase()}
        </div>
        <div className="overflow-hidden">
          <h3 className="font-semibold text-lg truncate text-slate-800 dark:text-slate-100" title={entry.name}>{entry.name}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 truncate hover:text-blue-500 cursor-pointer transition-colors" onClick={handleOpenUrl}>
             {entry.url}
          </p>
        </div>
      </div>

      <div className="flex-grow space-y-3 mt-2">
        {entry.username && (
          <div className="flex items-center justify-between text-sm bg-slate-100/50 dark:bg-slate-700/30 p-2.5 rounded-lg border border-slate-200/50 dark:border-slate-700/50">
             <div className="flex flex-col overflow-hidden">
               <span className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-0.5">Tài khoản</span>
               <span className="font-medium text-slate-700 dark:text-slate-300 truncate">{entry.username}</span>
             </div>
             <button onClick={() => copyToClipboard(entry.username!, 'tài khoản')} className="text-slate-400 hover:text-blue-500 p-1">
               <Copy size={16} />
             </button>
          </div>
        )}

        {entry.password && (
          <div className="flex items-center justify-between text-sm bg-slate-100/50 dark:bg-slate-700/30 p-2.5 rounded-lg border border-slate-200/50 dark:border-slate-700/50">
             <div className="flex flex-col overflow-hidden w-full mr-2">
               <span className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-0.5">Mật khẩu</span>
               <div className="flex items-center font-mono">
                  {showPassword ? (
                    <span className="text-slate-700 dark:text-slate-300 truncate">{entry.password}</span>
                  ) : (
                    <span className="text-slate-700 dark:text-slate-300 tracking-[0.2em] mt-1 mr-1">••••••••</span>
                  )}
               </div>
             </div>
             <div className="flex shrink-0 space-x-1">
               <button onClick={() => setShowPassword(!showPassword)} className="text-slate-400 hover:text-blue-500 p-1">
                 {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
               </button>
               <button onClick={() => copyToClipboard(entry.password!, 'mật khẩu')} className="text-slate-400 hover:text-blue-500 p-1">
                 <Copy size={16} />
               </button>
             </div>
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/50">
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            {entry.category}
          </span>
          {entry.tags.map(tag => (
            <span key={tag} className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
              <Tag size={10} /> {tag}
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400 mt-2">
           <span className="flex items-center gap-1"><Clock size={12}/> {formatDistanceToNow(entry.createdAt, { addSuffix: true, locale: vi })}</span>
           <button onClick={handleOpenUrl} className="flex items-center gap-1 text-blue-500 hover:text-blue-600 font-medium">
             Truy cập <ExternalLink size={12} />
           </button>
        </div>
      </div>
    </div>
  );
};
