import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bot, X, MessageCircle } from "lucide-react";
import { type Machinery } from "@shared/schema";

export interface MachineryChatContext {
  name: string;
  price: number | null;
  description: string;
  specifications: string;
  categoryId: string | null;
}

interface MachineryProactiveChatProps {
  machinery: Machinery;
  onOpenChat: (machineryContext: MachineryChatContext) => void;
}

export function MachineryProactiveChat({ machinery, onOpenChat }: MachineryProactiveChatProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    // Show proactive chat after 5 seconds of viewing the machinery
    const timer = setTimeout(() => {
      if (!isDismissed) {
        setIsVisible(true);
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [isDismissed]);

  const handleOpenChat = () => {
    const context: MachineryChatContext = {
      name: machinery.name,
      price: machinery.price,
      description: machinery.description,
      specifications: machinery.specifications,
      categoryId: machinery.categoryId,
    };
    onOpenChat(context);
    setIsVisible(false);
  };

  const handleDismiss = () => {
    setIsVisible(false);
    setIsDismissed(true);
  };

  if (!isVisible || isDismissed) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 right-4 z-40 max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Card className="shadow-xl border-primary/20 bg-gradient-to-br from-card to-card/95">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 animate-pulse">
              <Bot className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 space-y-2">
              <p className="text-sm font-medium">Нужна помощь с выбором?</p>
              <p className="text-xs text-muted-foreground">
                Я могу рассказать об этом станке, рассчитать окупаемость и помочь оформить покупку!
              </p>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={handleDismiss}
              className="h-6 w-6 flex-shrink-0"
              data-testid="button-dismiss-proactive-chat"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
          
          <div className="flex gap-2">
            <Button
              onClick={handleOpenChat}
              size="sm"
              className="flex-1 animate-pulse-green gap-2"
              data-testid="button-start-chat"
            >
              <MessageCircle className="h-4 w-4" />
              Да, расскажите!
            </Button>
            <Button
              onClick={handleDismiss}
              size="sm"
              variant="outline"
              data-testid="button-no-thanks"
            >
              Не сейчас
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
