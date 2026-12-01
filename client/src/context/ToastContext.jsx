import React, { createContext, useContext, useState } from 'react';
import { X, CheckCircle, AlertTriangle, Info, AlertOctagon } from 'lucide-react';

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'success', duration = 3000) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      removeToast(id);
    }, duration);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Toast Render Area */}
      <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 max-w-sm w-full">
        {toasts.map((toast) => {
          const typeStyles = {
            success: 'bg-[#FFFDF9] border-l-4 border-saree-emerald text-gray-800 shadow-md',
            error: 'bg-[#FFFDF9] border-l-4 border-saree-maroon text-gray-800 shadow-md',
            info: 'bg-[#FFFDF9] border-l-4 border-blue-500 text-gray-800 shadow-md',
            warning: 'bg-[#FFFDF9] border-l-4 border-saree-gold text-gray-800 shadow-md'
          };

          const Icon = {
            success: CheckCircle,
            error: AlertOctagon,
            info: Info,
            warning: AlertTriangle
          }[toast.type] || Info;

          const iconColor = {
            success: 'text-saree-emerald',
            error: 'text-saree-maroon',
            info: 'text-blue-500',
            warning: 'text-saree-gold'
          }[toast.type] || 'text-gray-500';

          return (
            <div
              key={toast.id}
              className={`flex items-center justify-between p-4 rounded-md border border-gray-100 transition-all duration-300 transform translate-y-0 ${typeStyles[toast.type]}`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 flex-shrink-0 ${iconColor}`} />
                <span className="text-sm font-medium">{toast.message}</span>
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-gray-400 hover:text-gray-600 focus:outline-none p-1 ml-4"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
