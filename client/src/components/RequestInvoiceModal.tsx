import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Send } from "lucide-react";

interface RequestInvoiceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  machineryName: string;
}

export function RequestInvoiceModal({
  open,
  onOpenChange,
  machineryName,
}: RequestInvoiceModalProps) {
  const [clientName, setClientName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [inn, setInn] = useState("");
  const [comment, setComment] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Open MAX messenger - user can paste the message manually
    const maxUrl = "https://max.ru/u/f9LHodD0cOJxYN8sAvpR2v5GBMwKhiy8tMyKWG9eojcA0smwOC9-jpYirTI";
    
    // Copy message to clipboard for user convenience
    const message = `Здравствуйте! Запрашиваю счет на оборудование:\n\nНазвание: ${machineryName}\nИмя: ${clientName}\nТелефон: ${phone}\nEmail: ${email}\nИНН: ${inn}\n${comment ? `Комментарий: ${comment}` : ""}`;
    navigator.clipboard.writeText(message).catch(() => {});
    
    window.open(maxUrl, "_blank");
    
    // Close modal and reset form
    onOpenChange(false);
    setClientName("");
    setPhone("");
    setEmail("");
    setInn("");
    setComment("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="dialog-request-invoice">
        <DialogHeader>
          <DialogTitle>Запросить счет</DialogTitle>
          <DialogDescription>
            Заполните форму для запроса счета на {machineryName}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="invoice-name">Имя</Label>
            <Input
              id="invoice-name"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
              placeholder="Ваше имя"
              data-testid="input-invoice-name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="invoice-phone">Телефон</Label>
            <Input
              id="invoice-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              placeholder="+7 (999) 123-45-67"
              data-testid="input-invoice-phone"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="invoice-email">Email</Label>
            <Input
              id="invoice-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="email@example.com"
              data-testid="input-invoice-email"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="invoice-inn">ИНН</Label>
            <Input
              id="invoice-inn"
              value={inn}
              onChange={(e) => setInn(e.target.value)}
              required
              placeholder="1234567890"
              pattern="[0-9]{10,12}"
              minLength={10}
              maxLength={12}
              data-testid="input-invoice-inn"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="invoice-comment">Комментарий (необязательно)</Label>
            <Textarea
              id="invoice-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Дополнительная информация"
              rows={3}
              data-testid="input-invoice-comment"
            />
          </div>

          <Button type="submit" className="w-full" data-testid="button-submit-invoice">
            <Send className="h-4 w-4 mr-2" />
            Отправить заявку
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
