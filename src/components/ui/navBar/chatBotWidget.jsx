import React, { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import {
  MessageCircle,
  X,
  Trash2,
  Send,
  Bot,
  User,
  Loader2,
  ArrowLeftRight,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { sendChat, chatHistory, clearHistory } from "@/services/apiChatBot";
import { useAuth } from "@/context/authContext";
import { useLocation } from "react-router-dom";

const ChatBotWidget = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const messagesEndRef = useRef(null);

  // --- LOGIC VỊ TRÍ (CHỈ TRÁI HOẶC PHẢI) ---
  const [isRightSide, setIsRightSide] = useState(() => {
    const saved = localStorage.getItem("chatbotSide");
    return saved !== null ? JSON.parse(saved) : true;
  });

  useEffect(() => {
    localStorage.setItem("chatbotSide", JSON.stringify(isRightSide));
  }, [isRightSide]);

  // --- LOGIC CHAT ---
  const [messages, setMessages] = useState([
    {
      id: "welcome-init",
      sender: "bot",
      text: "Xin chào 👋 Tôi là trợ lý ảo IELTS Training! Tôi có thể giúp gì cho bạn?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  // Polling refs: poll history sau khi gửi để bắt reply thật từ worker
  const pollRef = useRef(null);
  const activePlaceholderIdRef = useRef(null);
  const pollInFlightRef = useRef(false);

  // Ẩn chatbot khi đang làm bài test
  const isOnTestPage = location.pathname.includes("/doTest");

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    pollInFlightRef.current = false;
  };

  const loadChatHistory = async () => {
    if (!user?.idUser) return;
    try {
      const res = await chatHistory(user.idUser);
      if (Array.isArray(res.messages) && res.messages.length > 0) {
        const mapped = res.messages.map((m, idx) => ({
          id: `hist-${idx}-${m.time || ""}`,
          sender: m.sender,
          text: m.message,
          timestamp: new Date(),
        }));
        setMessages(mapped);
      }
    } catch (err) {
      console.error("Lỗi tải lịch sử:", err);
    }
  };

  const handleClear = async () => {
    if (!user?.idUser) return;
    activePlaceholderIdRef.current = null;
    stopPolling();
    setLoading(false);
    setIsTyping(false);
    try {
      await clearHistory(user.idUser);
      setMessages([
        {
          id: `welcome-clear-${Date.now()}`,
          sender: "bot",
          text: "Lịch sử chat đã được xoá sạch 🧹",
          timestamp: new Date(),
        },
      ]);
    } catch (err) {
      console.error("Lỗi xoá lịch sử:", err);
    }
  };

  // Cleanup polling khi unmount
  useEffect(() => {
    return () => {
      activePlaceholderIdRef.current = null;
      stopPolling();
    };
  }, []);

  // Poll history từ BE để bắt bot reply mới do worker publish qua RabbitMQ.
  // Khi tìm thấy bot message mới (sau message "user" cuối cùng), thay thế placeholder.
  const startPollingForReply = (placeholderId, sentUserText) => {
    stopPolling();
    activePlaceholderIdRef.current = placeholderId;
    const startTime = Date.now();
    const TIMEOUT_MS = 60000; // 60s timeout
    const normalizedSentText = sentUserText.trim();

    pollRef.current = setInterval(async () => {
      if (activePlaceholderIdRef.current !== placeholderId) {
        stopPolling();
        return;
      }

      // Timeout guard
      if (Date.now() - startTime > TIMEOUT_MS) {
        activePlaceholderIdRef.current = null;
        stopPolling();
        setMessages((prev) =>
          prev.map((m) =>
            m.id === placeholderId
              ? { ...m, text: "Hết thời gian chờ. Vui lòng thử lại.", isPlaceholder: false }
              : m
          )
        );
        setLoading(false);
        setIsTyping(false);
        return;
      }

      if (pollInFlightRef.current) return;
      pollInFlightRef.current = true;

      try {
        const res = await chatHistory(user.idUser);
        if (activePlaceholderIdRef.current !== placeholderId) return;
        if (!Array.isArray(res.messages)) return;

        // Tìm vị trí tin nhắn user cuối cùng trong BE
        let lastUserIdx = -1;
        for (let i = res.messages.length - 1; i >= 0; i -= 1) {
          if (res.messages[i]?.sender === "user") {
            lastUserIdx = i;
            break;
          }
        }
        const lastUserInBE = lastUserIdx >= 0 ? res.messages[lastUserIdx] : null;

        // Nếu tin nhắn user cuối ở BE chưa phải tin nhắn mình vừa gửi → race condition, chờ
        if (!lastUserInBE || (lastUserInBE.message || "").trim() !== normalizedSentText) {
          return;
        }

        // Chỉ lấy tin nhắn bot xuất hiện SAU tin nhắn user vừa gửi (tránh lấy lại reply cũ ở câu #2+)
        const lastBotInBE = res.messages
          .slice(lastUserIdx + 1)
          .find((m) => m.sender === "bot");

        if (!lastBotInBE) {
          // Worker chưa reply, tiếp tục poll
          return;
        }

        // Đã có bot reply từ worker → dừng poll và cập nhật state trực tiếp
        // (không dựa vào side-effect bên trong setMessages updater do React 19 automatic batching).
        activePlaceholderIdRef.current = null;
        stopPolling();
        setMessages((prev) =>
          prev.map((m) =>
            m.id === placeholderId
              ? {
                  id: placeholderId,
                  sender: "bot",
                  text: lastBotInBE.message,
                  timestamp: new Date(),
                  isPlaceholder: false,
                }
              : m
          )
        );
        setLoading(false);
        setIsTyping(false);
      } catch (err) {
        console.error("Lỗi polling:", err);
      } finally {
        pollInFlightRef.current = false;
      }
    }, 2000); // Poll mỗi 2s
  };

  const handleSend = async () => {
    if (!input.trim() || !user?.idUser || loading) return;

    const userText = input;
    const userMessage = { id: `u-${Date.now()}`, sender: "user", text: userText, timestamp: new Date() };
    const placeholderId = `p-${Date.now()}`;
    const placeholder = {
      id: placeholderId,
      sender: "bot",
      text: "Processing your message...",
      timestamp: new Date(),
      isPlaceholder: true,
    };

    setMessages((prev) => [...prev, userMessage, placeholder]);
    setInput("");
    setLoading(true);

    try {
      await sendChat({ idUser: user.idUser, message: userText });
      // Bắt đầu poll để chờ bot reply thật từ worker
      startPollingForReply(placeholderId, userText);
    } catch (err) {
      // Network/API error → hiển thị lỗi luôn, không poll
      activePlaceholderIdRef.current = null;
      stopPolling();
      setMessages((prev) =>
        prev.map((m) =>
          m.id === placeholderId
            ? {
                id: placeholderId,
                sender: "bot",
                text: "Lỗi kết nối 😢 Vui lòng thử lại.",
                timestamp: new Date(),
                isPlaceholder: false,
              }
            : m
        )
      );
      setLoading(false);
      setIsTyping(false);
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  useEffect(() => {
    if (isOpen) loadChatHistory();
  }, [isOpen]);

  useEffect(() => {
    const handleOpenWidget = () => {
      setIsOpen(true);
    };

    window.addEventListener("open-ielts-chat", handleOpenWidget);

    return () => {
      window.removeEventListener("open-ielts-chat", handleOpenWidget);
    };
  }, []);

  // Xử lý kéo thả đổi bên
  const handleDragEnd = (event, info) => {
    const screenWidth = window.innerWidth;
    const dragX = info.point.x;
    if (dragX > screenWidth / 2) {
      setIsRightSide(true);
    } else {
      setIsRightSide(false);
    }
  };

  if (isOnTestPage) return null;

  return (
    <>
      {/* NÚT CHAT FLOATING */}
      <motion.button
        key={isRightSide ? "right-btn" : "left-btn"} // Reset component để tránh lỗi vị trí
        type="button"
        aria-label={isOpen ? "Đóng trợ lý AI IELTS" : "Mở trợ lý AI IELTS"}
        aria-expanded={isOpen}
        drag="x" // Chỉ kéo ngang
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.2}
        onDragEnd={handleDragEnd}
        onClick={() => !loading && setIsOpen(!isOpen)}
        className={`fixed bottom-6 ${isRightSide ? "right-6" : "left-6"
          } bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 rounded-full shadow-2xl z-[9999] cursor-grab active:cursor-grabbing group`}
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0, y: isOpen ? 0 : [0, -5, 0] }}
        transition={{
          y: { duration: 2, repeat: Infinity, repeatType: "loop" },
        }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
      >
        <motion.div animate={{ rotate: isOpen ? 90 : 0 }}>
          {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
        </motion.div>

        {!isOpen && (
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500 border-2 border-white"></span>
          </span>
        )}
      </motion.button>

      {/* CỬA SỔ CHAT */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-[9998]"
            />

            {/* Main Chat Box */}
            <motion.div
              initial={{
                opacity: 0,
                scale: isFullscreen ? 1 : 0.9,
                y: isFullscreen ? 0 : 20,
                x: isFullscreen ? 0 : (isRightSide ? 20 : -20),
              }}
              animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
              exit={{
                opacity: 0,
                scale: isFullscreen ? 1 : 0.9,
                y: isFullscreen ? 0 : 20,
                x: isFullscreen ? 0 : (isRightSide ? 20 : -20),
              }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className={`fixed ${isFullscreen
                ? "inset-4 sm:inset-8"
                : `bottom-24 ${isRightSide
                  ? "right-4 sm:right-6 origin-bottom-right"
                  : "left-4 sm:left-6 origin-bottom-left"
                } w-[90vw] sm:w-96 h-[500px] max-h-[80vh]`
                } bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden z-[9999]`}
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="bg-white bg-opacity-20 p-2 rounded-lg">
                      <Bot size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-md">IELTS Assistant</h3>
                      <div className="flex items-center space-x-1.5">
                        <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                        <span className="text-xs text-blue-100">
                          Sẵn sàng hỗ trợ
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => setIsFullscreen(!isFullscreen)}
                      title={isFullscreen ? "Thu nhỏ" : "Phóng to"}
                      className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                    >
                      {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                    </button>
                    {!isFullscreen && (
                      <button
                        onClick={() => setIsRightSide(!isRightSide)}
                        title="Đổi phía hiển thị"
                        className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                      >
                        <ArrowLeftRight size={18} />
                      </button>
                    )}
                    <button
                      onClick={handleClear}
                      title="Xoá lịch sử chat"
                      className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                    <button
                      onClick={() => setIsOpen(false)}
                      className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors sm:hidden"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Message List */}
              <div className="flex-1 p-4 overflow-y-auto bg-gray-50 scroll-smooth">
                {messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-2 opacity-50">
                    <MessageCircle size={48} strokeWidth={1} />
                    <span className="text-sm">Chưa có tin nhắn nào</span>
                  </div>
                )}
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex mb-4 ${msg.sender === "user" ? "justify-end" : "justify-start"
                      }`}
                  >
                    <div
                      className={`flex max-w-[85%] ${msg.sender === "user" ? "flex-row-reverse" : "flex-row"
                        }`}
                    >
                      <div
                        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-xs ${msg.sender === "user"
                          ? "bg-gray-600 ml-2"
                          : "bg-gradient-to-br from-blue-500 to-purple-600 mr-2"
                          }`}
                      >
                        {msg.sender === "user" ? (
                          <User size={14} />
                        ) : (
                          <Bot size={14} />
                        )}
                      </div>

                      <div
                        className={`p-3 text-sm shadow-sm overflow-hidden ${msg.sender === "user"
                          ? "bg-blue-600 text-white rounded-2xl rounded-tr-none"
                          : "bg-white text-gray-800 rounded-2xl rounded-tl-none border border-gray-100"
                          }`}
                      >
                        <div className="text-sm leading-relaxed break-words">
                          <ReactMarkdown
                            components={{
                              p: ({ children }) => (
                                <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>
                              ),
                              h1: ({ children }) => (
                                <h1 className={`text-base font-extrabold mt-2.5 mb-1.5 first:mt-0 ${msg.sender === "user" ? "text-white" : "text-[#1e1b4b]"}`}>
                                  {children}
                                </h1>
                              ),
                              h2: ({ children }) => (
                                <h2 className={`text-[15px] font-extrabold mt-2.5 mb-1 first:mt-0 ${msg.sender === "user" ? "text-white" : "text-[#1e1b4b]"}`}>
                                  {children}
                                </h2>
                              ),
                              h3: ({ children }) => (
                                <h3 className={`text-sm font-extrabold mt-2 mb-1 first:mt-0 ${msg.sender === "user" ? "text-white" : "text-[#4338ca]"}`}>
                                  {children}
                                </h3>
                              ),
                              ul: ({ children }) => (
                                <ul className="list-disc pl-5 my-1.5 space-y-1">{children}</ul>
                              ),
                              ol: ({ children }) => (
                                <ol className="list-decimal pl-5 my-1.5 space-y-1">{children}</ol>
                              ),
                              li: ({ children }) => (
                                <li className="leading-relaxed">{children}</li>
                              ),
                              strong: ({ children }) => (
                                <strong className={`font-extrabold ${msg.sender === "user" ? "text-white" : "text-[#1e1b4b]"}`}>
                                  {children}
                                </strong>
                              ),
                              em: ({ children }) => <em className="italic">{children}</em>,
                              blockquote: ({ children }) => (
                                <blockquote
                                  className={`border-l-4 pl-3 py-1 my-2 rounded-r-lg text-xs italic ${
                                    msg.sender === "user"
                                      ? "border-white/60 bg-white/10 text-white/95"
                                      : "border-[#6366f1] bg-[#eef2ff] text-[#334155]"
                                  }`}
                                >
                                  {children}
                                </blockquote>
                              ),
                              code: ({ inline, className, children, ...props }) => {
                                const isBlock = !inline && (className || String(children).includes("\n"));
                                if (isBlock) {
                                  return (
                                    <pre className="my-2 p-2.5 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
                                      <code {...props}>{children}</code>
                                    </pre>
                                  );
                                }
                                return (
                                  <code
                                    className={`px-1.5 py-0.5 rounded-md text-xs font-mono ${
                                      msg.sender === "user"
                                        ? "bg-white/20 text-white"
                                        : "bg-[#eef2ff] text-[#4338ca]"
                                    }`}
                                    {...props}
                                  >
                                    {children}
                                  </code>
                                );
                              },
                              a: ({ href, children }) => (
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`underline font-semibold ${
                                    msg.sender === "user"
                                      ? "text-white hover:text-blue-100"
                                      : "text-[#4338ca] hover:text-[#6366f1]"
                                  }`}
                                >
                                  {children}
                                </a>
                              ),
                              hr: () => (
                                <hr
                                  className={`my-2.5 border-t ${
                                    msg.sender === "user" ? "border-white/25" : "border-slate-200"
                                  }`}
                                />
                              ),
                            }}
                          >
                            {msg.text}
                          </ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}

                {isTyping && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex justify-start mb-4"
                  >
                    <div className="flex items-end">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mr-2 flex items-center justify-center">
                        <Bot size={14} className="text-white" />
                      </div>
                      <div className="bg-white border border-gray-100 p-3 rounded-2xl rounded-tl-none shadow-sm flex space-x-1">
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-75" />
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-150" />
                      </div>
                    </div>
                  </motion.div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="p-3 bg-white border-t border-gray-100">
                <div className="relative flex items-center">
                  <input
                    className="w-full bg-gray-100 text-sm rounded-full pl-4 pr-12 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                    placeholder="Nhập câu hỏi IELTS..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSend()}
                    disabled={loading}
                  />
                  <button
                    onClick={handleSend}
                    disabled={!input.trim() || loading}
                    className="absolute right-2 p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors"
                  >
                    {loading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Send size={16} />
                    )}
                  </button>
                </div>
                <div className="text-[10px] text-center text-gray-400 mt-2">
                  Powered by IELTS AI • Double check information
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default ChatBotWidget;
