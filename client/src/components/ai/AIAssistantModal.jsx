import React, { useState, useRef, useEffect } from 'react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  Sparkles,
  Bot,
  User,
  X,
  Send,
  Trash2,
  TrendingUp,
  RefreshCw,
  ShoppingBag,
  IndianRupee,
  Calendar,
  CreditCard,
  MessageSquare
} from 'lucide-react';

const SUGGESTED_QUESTIONS = [
  { text: "What are today's total sales?", icon: IndianRupee },
  { text: "How many returns happened today?", icon: RefreshCw },
  { text: "Compare this week's sales with last week", icon: TrendingUp },
  { text: "What are the best-selling sarees?", icon: ShoppingBag },
  { text: "What is the total sales for this month?", icon: Calendar },
  { text: "What payment method is used the most?", icon: CreditCard }
];

const AIAssistantModal = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: "Hello! I am your **Ganesh Sarees Business AI Assistant**. I can answer questions about sales, revenue, returns, best-selling sarees, customer metrics, and business growth directly from your database.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const toast = useToast();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || loading) return;

    const userMsg = {
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    try {
      const res = await api.post('/ai-assistant/chat', { message: query });
      if (res.data.success) {
        setMessages(prev => [
          ...prev,
          {
            sender: 'ai',
            text: res.data.answer,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      } else {
        toast.showToast(res.data.message || 'AI request failed', 'error');
        setMessages(prev => [
          ...prev,
          {
            sender: 'ai',
            text: '⚠️ Unable to fetch insights. Please verify connection and try again.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isError: true
          }
        ]);
      }
    } catch (err) {
      console.error('[AI Assistant Error]', err);
      const errText = err.response?.data?.message || 'Error communicating with AI Assistant.';
      toast.showToast(errText, 'error');
      setMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          text: '⚠️ ' + errText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        sender: 'ai',
        text: "Chat cleared. What business insights would you like to explore now?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const renderFormattedText = (content) => {
    if (!content) return null;
    
    const lines = content.split('\n');
    return lines.map((line, lIdx) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return (
        <div key={lIdx} className={line.startsWith('- ') || line.startsWith('* ') ? 'pl-3 py-0.5 border-l-2 border-saree-gold/40 my-1' : 'my-0.5'}>
          {parts.map((part, pIdx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={pIdx} className="font-bold text-saree-maroon dark:text-saree-gold">{part.slice(2, -2)}</strong>;
            }
            return part;
          })}
        </div>
      );
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white w-full max-w-2xl h-[90vh] max-h-[680px] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-saree-gold/30">
        
        {/* Modal Header */}
        <div className="bg-saree-charcoal text-white px-4 py-3 sm:px-6 flex items-center justify-between border-b border-saree-gold/30 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-saree-maroon flex items-center justify-center text-saree-gold border border-saree-gold/40 shadow-sm">
              <Sparkles size={20} className="animate-pulse" />
            </div>
            <div>
              <h2 className="font-playfair font-bold text-base sm:text-lg text-saree-gold tracking-wide flex items-center gap-2">
                Business AI Assistant
              </h2>
              <p className="text-[10px] text-gray-300 font-sans tracking-wider uppercase font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Live MongoDB Atlas Analytics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleClearChat}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition"
              title="Clear chat history"
            >
              <Trash2 size={16} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition"
              title="Close AI Assistant"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAF8F5] scrollbar-thin">
          
          {/* Suggested Prompts Grid */}
          {messages.length <= 1 && (
            <div className="bg-white border border-saree-goldLight/60 rounded-xl p-3 sm:p-4 shadow-xs space-y-2.5 my-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-saree-maroon flex items-center gap-1.5">
                <MessageSquare size={13} /> Suggested Business Queries
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SUGGESTED_QUESTIONS.map((q, idx) => {
                  const Icon = q.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(q.text)}
                      className="text-left p-2.5 bg-[#FFFDF9] hover:bg-saree-gold/10 border border-gray-200 hover:border-saree-gold rounded-lg transition text-xs font-medium text-gray-700 flex items-center gap-2 group active:scale-98"
                    >
                      <Icon size={14} className="text-saree-maroon group-hover:text-saree-gold flex-shrink-0" />
                      <span className="line-clamp-1">{q.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={'flex gap-3 ' + (msg.sender === 'user' ? 'justify-end' : 'justify-start')}
            >
              {msg.sender === 'ai' && (
                <div className="w-8 h-8 rounded-full bg-saree-maroon text-saree-gold flex items-center justify-center flex-shrink-0 shadow-xs border border-saree-gold/30">
                  <Bot size={16} />
                </div>
              )}

              <div
                className={'max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-xs ' + (
                  msg.sender === 'user'
                    ? 'bg-saree-maroon text-white rounded-tr-none'
                    : msg.isError
                    ? 'bg-red-50 text-red-700 border border-red-200 rounded-tl-none font-medium'
                    : 'bg-white text-gray-800 border border-gray-200/80 rounded-tl-none'
                )}
              >
                {msg.sender === 'ai' ? renderFormattedText(msg.text) : msg.text}
                <span
                  className={'block text-[9px] mt-1.5 text-right font-mono ' + (
                    msg.sender === 'user' ? 'text-gray-300' : 'text-gray-400'
                  )}
                >
                  {msg.timestamp}
                </span>
              </div>

              {msg.sender === 'user' && (
                <div className="w-8 h-8 rounded-full bg-saree-gold text-saree-charcoal flex items-center justify-center flex-shrink-0 shadow-xs font-bold text-xs">
                  <User size={16} />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 items-center text-xs text-gray-500 font-medium">
              <div className="w-8 h-8 rounded-full bg-saree-maroon text-saree-gold flex items-center justify-center flex-shrink-0 shadow-xs">
                <Bot size={16} className="animate-spin" />
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-2 text-saree-maroon shadow-xs font-semibold">
                <Sparkles size={14} className="animate-pulse" />
                <span>Analyzing MongoDB metrics & generating response...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Chips Footer Bar */}
        {messages.length > 1 && (
          <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-shrink-0">
            {SUGGESTED_QUESTIONS.slice(0, 3).map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(q.text)}
                className="whitespace-nowrap text-[10px] bg-white border border-gray-200 hover:border-saree-gold hover:text-saree-maroon px-2 py-1 rounded-full font-semibold transition text-gray-600 active:scale-95"
              >
                {q.text}
              </button>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="p-3 bg-white border-t border-gray-200 flex items-center gap-2 flex-shrink-0"
        >
          <input
            type="text"
            placeholder="Ask business AI: e.g. What are today's sales? Top sarees?"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            disabled={loading}
            className="flex-1 bg-[#FFFDF9] border border-gray-200 focus:border-saree-gold rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none transition shadow-inner font-medium"
          />
          <button
            type="submit"
            disabled={loading || !inputMessage.trim()}
            className="bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal disabled:opacity-50 disabled:cursor-not-allowed p-2.5 rounded-xl transition shadow-xs flex items-center justify-center flex-shrink-0 active:scale-95 cursor-pointer"
            title="Send Question"
          >
            <Send size={16} />
          </button>
        </form>

      </div>
    </div>
  );
};

export default AIAssistantModal;
