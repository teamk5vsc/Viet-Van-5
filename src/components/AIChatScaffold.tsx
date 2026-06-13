import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Sparkles, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  outlinePart?: { section: string; content: string[] } | null;
}

interface AIChatScaffoldProps {
  topic: string;
  genreId: string;
  apiKey?: string;
  selectedModel?: string;
}

export default function AIChatScaffold({ topic, genreId, apiKey, selectedModel }: AIChatScaffoldProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: '🦉 Chào bạn nhỏ! Mình là Cú Văn đây! Mình sẽ giúp bạn xây dựng dàn ý từng bước một nhé. Bạn sẵn sàng chưa? Hãy kể cho mình nghe, bạn muốn bắt đầu viết về điều gì?', outlinePart: null }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [collectedOutline, setCollectedOutline] = useState<{ mobi: string[]; thanbi: string[]; ketbi: string[] }>({ mobi: [], thanbi: [], ketbi: [] });
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const userMsg: ChatMessage = { role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(apiKey ? { 'x-api-key': apiKey } : {}) },
        body: JSON.stringify({
          messages: [...messages, userMsg].map(m => ({ role: m.role, content: m.content })),
          topic, type: genreId, model: selectedModel
        })
      });
      const data = await res.json();
      const aiMsg: ChatMessage = { role: 'assistant', content: data.reply, outlinePart: data.suggestedOutlinePart };
      setMessages(prev => [...prev, aiMsg]);
      
      // Collect outline parts
      if (data.suggestedOutlinePart) {
        const { section, content } = data.suggestedOutlinePart;
        setCollectedOutline(prev => ({
          ...prev,
          [section]: [...prev[section as keyof typeof prev], ...content]
        }));
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: '🦉 Ôi, mình gặp trục trặc rồi! Bạn nhỏ thử gửi lại nhé!', outlinePart: null }]);
    } finally {
      setIsLoading(false);
    }
  };

  const hasOutline = collectedOutline.mobi.length > 0 || collectedOutline.thanbi.length > 0 || collectedOutline.ketbi.length > 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Chat Area */}
      <div className="lg:col-span-2 bg-white/90 backdrop-blur-sm rounded-2xl border border-amber-100/50 shadow-sm flex flex-col" style={{ height: '500px' }}>
        {/* Chat Header */}
        <div className="p-4 border-b border-amber-100/50 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center text-xl">🦉</div>
          <div>
            <h3 className="text-sm font-heading font-bold text-neutral-800">Cú Văn đồng hành</h3>
            <p className="text-[10px] text-neutral-500">Hỏi-đáp từng bước để xây dựng dàn ý</p>
          </div>
          {topic && <span className="ml-auto text-[10px] font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded-lg truncate max-w-[200px]">{topic}</span>}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          <AnimatePresence>
            {messages.map((msg, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-br-md'
                    : 'bg-neutral-50 text-neutral-700 border border-neutral-100 rounded-bl-md'
                }`}>
                  {msg.content}
                  {/* Show outline suggestion card */}
                  {msg.outlinePart && (
                    <div className="mt-3 p-3 bg-white/80 rounded-xl border border-emerald-200/60 text-emerald-900">
                      <div className="flex items-center space-x-1.5 mb-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-[10px] font-bold uppercase">Gợi ý {msg.outlinePart.section === 'mobi' ? 'Mở bài' : msg.outlinePart.section === 'thanbi' ? 'Thân bài' : 'Kết bài'}</span>
                      </div>
                      <ul className="space-y-1">
                        {msg.outlinePart.content.map((item, i) => (
                          <li key={i} className="flex items-start">
                            <span className="text-emerald-500 mr-1.5">•</span>
                            <span className="text-[11px]">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-neutral-50 border border-neutral-100 rounded-2xl rounded-bl-md px-4 py-3 flex items-center space-x-2">
                <Loader2 className="w-4 h-4 text-amber-500 animate-spin" />
                <span className="text-xs text-neutral-500">Cú Văn đang suy nghĩ...</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        <div className="p-3 border-t border-neutral-100">
          <div className="flex items-center space-x-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
              placeholder="Gõ câu trả lời cho Cú Văn..."
              className="flex-1 py-2.5 px-4 text-xs rounded-xl border border-neutral-200 focus:border-amber-400 focus:outline-none bg-neutral-50 focus:bg-white transition placeholder-neutral-400"
              disabled={isLoading}
            />
            <button
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className="p-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl disabled:opacity-50 transition cursor-pointer hover:shadow-md"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Collected Outline Sidebar */}
      <div className="lg:col-span-1 bg-white/90 backdrop-blur-sm rounded-2xl border border-emerald-100/30 shadow-sm p-5 space-y-4" style={{ maxHeight: '500px', overflowY: 'auto' }}>
        <div className="flex items-center space-x-2 border-b border-neutral-100 pb-3">
          <BookOpen className="w-4 h-4 text-emerald-600" />
          <h3 className="text-xs font-heading font-bold text-neutral-800 uppercase tracking-wider">Dàn ý đang xây</h3>
        </div>
        
        {!hasOutline ? (
          <div className="text-center py-8 text-neutral-400">
            <span className="text-3xl block mb-2">🏗️</span>
            <p className="text-[11px]">Hãy trò chuyện với Cú Văn để xây dàn ý từng bước!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {collectedOutline.mobi.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full uppercase">📖 Mở bài</span>
                <ul className="pl-3 border-l-2 border-blue-200 space-y-1">
                  {collectedOutline.mobi.map((item, i) => <li key={i} className="text-[11px] text-neutral-600">{item}</li>)}
                </ul>
              </div>
            )}
            {collectedOutline.thanbi.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full uppercase">✍️ Thân bài</span>
                <ul className="pl-3 border-l-2 border-emerald-200 space-y-1">
                  {collectedOutline.thanbi.map((item, i) => <li key={i} className="text-[11px] text-neutral-600">{item}</li>)}
                </ul>
              </div>
            )}
            {collectedOutline.ketbi.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full uppercase">🎯 Kết bài</span>
                <ul className="pl-3 border-l-2 border-purple-200 space-y-1">
                  {collectedOutline.ketbi.map((item, i) => <li key={i} className="text-[11px] text-neutral-600">{item}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
