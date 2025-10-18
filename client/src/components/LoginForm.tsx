import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

interface LoginFormProps {
  onSuccess: () => void;
}

type AuthMode = "login" | "register";

export function LoginForm({ onSuccess }: LoginFormProps) {
  const { toast } = useToast();
  const [mode, setMode] = useState<AuthMode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gdprConsent, setGdprConsent] = useState(false);

  const loginMutation = useMutation({
    mutationFn: async (credentials: { username: string; password: string }) => {
      return apiRequest("POST", "/api/auth/login", credentials);
    },
    onSuccess: () => {
      toast({
        title: "Вход выполнен",
        description: "Добро пожаловать в админ-панель",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка входа",
        description: error.message || "Неверные учетные данные",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: { 
      username: string; 
      password: string; 
      email: string; 
      phone: string; 
      gdprConsent: boolean;
    }) => {
      return apiRequest("POST", "/api/auth/register", data);
    },
    onSuccess: () => {
      toast({
        title: "Регистрация успешна",
        description: "Добро пожаловать!",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка регистрации",
        description: error.message || "Не удалось зарегистрироваться",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (mode === "login") {
      loginMutation.mutate({ username, password });
    } else {
      if (!gdprConsent) {
        toast({
          title: "Требуется согласие",
          description: "Необходимо согласие на обработку персональных данных",
          variant: "destructive",
        });
        return;
      }
      registerMutation.mutate({ username, password, email, phone, gdprConsent });
    }
  };

  const isLoading = mode === "login" ? loginMutation.isPending : registerMutation.isPending;

  return (
    <div className="flex items-center justify-center min-h-screen p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">
            {mode === "login" ? "Вход в систему" : "Регистрация"}
          </CardTitle>
          <CardDescription>
            {mode === "login" 
              ? "Введите ваши учетные данные для входа" 
              : "Создайте аккаунт для доступа к форуму"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Имя пользователя</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                data-testid="input-username"
              />
            </div>

            {mode === "register" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="example@mail.ru"
                    data-testid="input-email"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Телефон *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    placeholder="+7 (900) 000-00-00"
                    data-testid="input-phone"
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="password">Пароль</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="input-password"
              />
            </div>

            {mode === "register" && (
              <div className="flex items-start space-x-2">
                <Checkbox 
                  id="gdpr" 
                  checked={gdprConsent}
                  onCheckedChange={(checked) => setGdprConsent(checked === true)}
                  data-testid="checkbox-gdpr"
                />
                <Label 
                  htmlFor="gdpr" 
                  className="text-sm leading-tight cursor-pointer"
                >
                  Я согласен на обработку и сбор персональных данных в соответствии с 
                  Федеральным законом РФ № 152-ФЗ "О персональных данных" *
                </Label>
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
              data-testid={mode === "login" ? "button-login" : "button-register"}
            >
              {isLoading 
                ? (mode === "login" ? "Вход..." : "Регистрация...") 
                : (mode === "login" ? "Войти" : "Зарегистрироваться")}
            </Button>
          </form>

          <div className="text-center text-sm">
            {mode === "login" ? (
              <span>
                Нет аккаунта?{" "}
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className="text-primary hover:underline"
                  data-testid="button-switch-register"
                >
                  Зарегистрироваться
                </button>
              </span>
            ) : (
              <span>
                Уже есть аккаунт?{" "}
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="text-primary hover:underline"
                  data-testid="button-switch-login"
                >
                  Войти
                </button>
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
