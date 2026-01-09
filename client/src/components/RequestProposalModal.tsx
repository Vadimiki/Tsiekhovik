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

interface RequestProposalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  machineryName: string;
}

export function RequestProposalModal({
  open,
  onOpenChange,
  machineryName,
}: RequestProposalModalProps) {
  const [clientName, setClientName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [comment, setComment] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Open MAX messenger - user can paste the message manually
    const maxUrl = "https://max.ru/u/f9LHodD0cOJxYN8sAvpR2v5GBMwKhiy8tMyKWG9eojcA0smwOC9-jpYirTI";
    
    // Copy message to clipboard for user convenience
    const message = `Здравствуйте! Запрашиваю коммерческое предложение на оборудование:\n\nНазвание: ${machineryName}\nИмя: ${clientName}\nТелефон: ${phone}\nEmail: ${email}\n${comment ? `Комментарий: ${comment}` : ""}`;
    navigator.clipboard.writeText(message).catch(() => {});
    
    window.open(maxUrl, "_blank");
    
    // Close modal and reset form
    onOpenChange(false);
    setClientName("");
    setPhone("");
    setEmail("");
    setComment("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="dialog-request-proposal">
        <DialogHeader>
          <DialogTitle>Запросить коммерческое предложение</DialogTitle>
          <DialogDescription>
            Заполните форму для запроса коммерческого предложения на {machineryName}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="proposal-name">Имя</Label>
            <Input
              id="proposal-name"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
              placeholder="Ваше имя"
              data-testid="input-proposal-name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="proposal-phone">Телефон</Label>
            <Input
              id="proposal-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              placeholder="+7 (999) 123-45-67"
              data-testid="input-proposal-phone"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="proposal-email">Email</Label>
            <Input
              id="proposal-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="email@example.com"
              data-testid="input-proposal-email"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="proposal-comment">Комментарий (необязательно)</Label>
            <Textarea
              id="proposal-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Дополнительная информация"
              rows={3}
              data-testid="input-proposal-comment"
            />
          </div>

          <Button type="submit" className="w-full" data-testid="button-submit-proposal">
            <Send className="h-4 w-4 mr-2" />
            Отправить заявку
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
