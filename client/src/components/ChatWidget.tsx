import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { X, Send, Bot, User, MessageCircle, WifiOff } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { type MachineryChatContext } from "@/components/MachineryProactiveChat";
import { useNetworkStatus } from "@/components/NetworkStatus";

interface Message {
  role: "user" | "assistant";
  content: string;
}

// MAX messenger contact configuration
const MAX_LINK = "https://max.ru/u/f9LHodD0cOJxYN8sAvpR2v5GBMwKhiy8tMyKWG9eojcA0smwOC9-jpYirTI";

function MessageContent({ content, isAssistant }: { content: string; isAssistant: boolean }) {
  // Detect MAX link pattern in AI responses
  const hasMaxLink = /MAX:\s*https:\/\/max\.ru\/[^\s\n]+/gi.test(content);
  
  // Also check for contact-related keywords
  const hasContactRequest = /контакт|связаться|напишите|КП|предложение|заявк/gi.test(content);
  
  // Remove the MAX link from displayed text to avoid duplication (since we show it as button)
  const cleanedContent = content.replace(/MAX:\s*https:\/\/max\.ru\/[^\s\n]+/gi, '').trim();
  
  // Show MAX button only when keywords detected or MAX link present (for assistant messages only)
  const showMaxButton = isAssistant && (hasMaxLink || hasContactRequest);

  return (
    <div className="text-sm space-y-2">
      <p className="whitespace-pre-wrap break-words">{cleanedContent}</p>
      {showMaxButton && (
        <Button
          variant="default"
          size="sm"
          className="w-full mt-2 bg-primary hover-elevate text-primary-foreground gap-2"
          asChild
          data-testid="button-max-chat"
        >
          <a href={MAX_LINK} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="h-4 w-4" />
            Написать в MAX
          </a>
        </Button>
      )}
    </div>
  );
}

interface ChatWidgetProps {
  isOpen: boolean;
  onClose: () => void;
  machineryContext?: MachineryChatContext | null;
}

export function ChatWidget({ isOpen, onClose, machineryContext }: ChatWidgetProps) {
  const { isOnline } = useNetworkStatus();
  
  const getInitialMessage = () => {
    if (machineryContext) {
      return `Здравствуйте! Вижу, вы смотрите "${machineryContext.name}". Отличный выбор! Готов рассказать о преимуществах этого станка и помочь с покупкой. Какие вопросы у вас возникли?`;
    }
    return "Здравствуйте! Я AI-консультант ЦЕХОВИК. Помогу вам выбрать идеальное оборудование для вашего бизнеса. Расскажите, какие задачи вы планируете решать?";
  };

  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: getInitialMessage(),
    },
  ]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Reset messages when chat opens or context changes
  useEffect(() => {
    if (isOpen) {
      setMessages([
        {
          role: "assistant",
          content: getInitialMessage(),
        },
      ]);
    }
  }, [isOpen, machineryContext]);

  const sendMutation = useMutation({
    mutationFn: async (userMessages: Message[]) => {
      // Filter out any messages with null/empty content before sending
      const validMessages = userMessages.filter(m => m.content && m.content.trim());
      const response = await apiRequest("POST", "/api/chat", {
        messages: validMessages,
        machineryContext: machineryContext || null,
      });
      return await response.json();
    },
    onSuccess: (data: any) => {
      const responseContent = data?.response || "Извините, произошла ошибка. Попробуйте еще раз.";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: responseContent },
      ]);
    },
    onError: (error: any) => {
      console.error("Chat error:", error);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Извините, сервис временно недоступен. Пожалуйста, попробуйте позже или свяжитесь с нами в мессенджере MAX." },
      ]);
    },
  });

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage = input.trim();
    const newMessages = [...messages, { role: "user" as const, content: userMessage }];
    setMessages(newMessages);
    setInput("");
    
    if (!isOnline) {
      setMessages(prev => [
        ...prev,
        { 
          role: "assistant", 
          content: "К сожалению, AI-консультант недоступен в офлайн-режиме. Для получения консультации подключитесь к интернету или свяжитесь с нами в мессенджере MAX.\n\nКаталог оборудования доступен для просмотра офлайн." 
        },
      ]);
      return;
    }
    
    sendMutation.mutate(newMessages);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!isOpen) return null;

  return (
    <>
      {/* Mobile overlay */}
      <div
        className="fixed inset-0 bg-black/80 z-40 md:hidden"
        onClick={onClose}
        data-testid="overlay-chat"
      />

      {/* Chat widget - fullscreen on mobile, floating on desktop */}
      <div 
        className="fixed inset-0 md:inset-auto md:bottom-4 md:right-4 z-50 md:w-96 md:h-[600px]" 
        data-testid="widget-chat"
      >
        <Card className="h-full flex flex-col shadow-xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-card-border flex-shrink-0">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">AI Консультант ЦЕХОВИК</CardTitle>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={onClose}
              data-testid="button-chat-close"
            >
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>

          <div className="flex-1 overflow-hidden">
            <ScrollArea className="h-full">
              <div className="p-4 space-y-4">
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
                    data-testid={`message-${message.role}-${index}`}
                  >
                    {message.role === "assistant" && (
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Bot className="h-4 w-4 text-primary" />
                      </div>
                    )}
                    <div
                      className={`rounded-lg px-4 py-2 max-w-[85%] md:max-w-[75%] ${
                        message.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      <MessageContent content={message.content} isAssistant={message.role === "assistant"} />
                    </div>
                    {message.role === "user" && (
                      <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                ))}
                {sendMutation.isPending && (
                  <div className="flex gap-3 justify-start">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Bot className="h-4 w-4 text-primary animate-pulse" />
                    </div>
                    <div className="rounded-lg px-4 py-2 bg-muted">
                      <p className="text-sm text-muted-foreground">Печатаю...</p>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>
          </div>

          <CardFooter className="border-t border-card-border pt-3 pb-4 flex-shrink-0">
            <div className="flex w-full gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Напишите ваш вопрос..."
                disabled={sendMutation.isPending}
                data-testid="input-chat-message"
                className="flex-1"
              />
              <Button
                size="icon"
                onClick={handleSend}
                disabled={!input.trim() || sendMutation.isPending}
                data-testid="button-send-message"
                aria-label="Отправить сообщение"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </CardFooter>
        </Card>
      </div>
    </>
  );
}
