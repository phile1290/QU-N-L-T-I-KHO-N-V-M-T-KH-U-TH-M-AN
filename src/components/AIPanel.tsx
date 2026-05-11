import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, X, Loader2, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { callGeminiAI } from '../lib/gemini';
import { ServiceEntry, AppSettings } from '../types';

interface AIPanelProps {
  isOpen: boolean;
  onClose: () => void;
  entries: ServiceEntry[];
  settings: AppSettings;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export const AIPanel: React.FC<AIPanelProps> = ({ isOpen, onClose, entries, settings }) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Chào bạn! Mình là VaultAI. Mình có thể giúp bạn tìm kiếm, phân tích và tổ chức các liên kết. Hãy thử hỏi "Tìm các trang về công việc" hoặc "Tóm tắt các tài nguyên tôi đang có".' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  if (!isOpen) return null;

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      // Prepare context data (only essential info to save tokens and hide passwords)
      const dataContext = entries.map(e => ({
        name: e.name, url: e.url, category: e.category, tags: e.tags, notes: e.notes
      }));

      const sysPrompt = `Bạn là trợ lý ảo VaultAI giúp đỡ người dùng quản lý Vault/Bookmarks của họ. Dưới đây là danh sách các links họ đã lưu (dữ liệu JSON):
${JSON.stringify(dataContext)}
---
Yêu cầu của người dùng: ${userMessage}
Hãy trả lời ngắn gọn, thân thiện bằng tiếng Việt, và sử dụng dữ liệu trên để trợ giúp. Dùng format Markdown. Đừng đề cập đến việc bạn thấy json.`;

      const response = await callGeminiAI(sysPrompt, settings.geminiApiKey, settings.aiModel);
      if (response) {
        setMessages(prev => [...prev, { role: 'assistant', content: response }]);
      }
    } catch (error: any) {
      setMessages(prev => [...prev, { role: 'assistant', content: `**Lỗi:** ${error.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`fixed top-0 right-0 h-full w-full sm:w-[400px] z-40 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out transform ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
       <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
         <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full gradient-bg flex items-center justify-center text-white shadow-md">
              <Sparkles size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white">VaultAI Tutor</h3>
              <p className="text-xs text-slate-500">Trợ lý truy vấn dữ liệu</p>
            </div>
         </div>
         <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white bg-slate-100 dark:bg-slate-800 rounded-full">
           <X size={18} />
         </button>
       </div>

       <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 dark:bg-slate-900">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl p-3 shadow-sm ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-sm' : 'bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-tl-sm'}`}>
                {msg.role === 'assistant' ? (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  msg.content
                )}
              </div>
            </div>
          ))}
          {isLoading && (
             <div className="flex justify-start">
               <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-4 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-2">
                 <Loader2 size={18} className="animate-spin text-blue-500" />
                 <span className="text-sm text-slate-500">Đang suy nghĩ...</span>
               </div>
             </div>
          )}
          <div ref={messagesEndRef} />
       </div>

       <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
         <form onSubmit={handleSend} className="flex items-center gap-2 relative">
           <input 
             type="text" 
             value={input}
             onChange={e => setInput(e.target.value)}
             placeholder="Hỏi VaultAI về dữ liệu của bạn..."
             className="flex-1 pl-4 pr-12 py-3 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white border border-transparent focus:border-blue-500 dark:focus:border-blue-500 focus:outline-none rounded-xl"
           />
           <button 
             type="submit" 
             disabled={!input.trim() || isLoading}
             className="absolute right-2 p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:hover:bg-blue-600"
           >
             <Send size={16} />
           </button>
         </form>
       </div>
    </div>
  );
}
