import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient, getQueryFn } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare } from "lucide-react";

export default function ForumLoginPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isRegistering, setIsRegistering] = useState(false);

  // Check if already logged in
  const { data: user } = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  // Redirect to forum if already authenticated
  if (user) {
    setLocation("/forum");
    return null;
  }

  // Login form state
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Registration form state
  const [regUsername, setRegUsername] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [gdprConsent, setGdprConsent] = useState(false);
  const [isRegistering_mutation, setIsRegistering_mutation] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);

    try {
      await apiRequest("POST", "/api/auth/login", {
        username: loginUsername,
        password: loginPassword,
      });

      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });

      toast({
        title: "Вход выполнен",
        description: "Добро пожаловать на форум!",
      });

      setLocation("/forum");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Ошибка входа",
        description: error.message || "Неверное имя пользователя или пароль",
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!gdprConsent) {
      toast({
        variant: "destructive",
        title: "Требуется согласие",
        description: "Необходимо дать согласие на обработку персональных данных",
      });
      return;
    }

    setIsRegistering_mutation(true);

    try {
      await apiRequest("POST", "/api/auth/register", {
        username: regUsername,
        password: regPassword,
        email: regEmail,
        phone: regPhone,
        gdprConsent,
        role: "viewer",
      });

      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });

      toast({
        title: "Регистрация успешна",
        description: "Добро пожаловать на форум!",
      });

      setLocation("/forum");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Ошибка регистрации",
        description: error.message || "Не удалось зарегистрироваться",
      });
    } finally {
      setIsRegistering_mutation(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-muted/30">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 mb-4">
            <MessageSquare className="h-10 w-10 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Форум ЦЕХОВИК</h1>
          <p className="text-muted-foreground">
            Войдите или зарегистрируйтесь для доступа к форуму
          </p>
        </div>

        {!isRegistering ? (
          <Card>
            <CardHeader>
              <CardTitle>Вход</CardTitle>
              <CardDescription>
                Войдите в свою учетную запись для доступа к форуму
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-username">Имя пользователя</Label>
                  <Input
                    id="login-username"
                    type="text"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    required
                    disabled={isLoggingIn}
                    data-testid="input-login-username"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">Пароль</Label>
                  <Input
                    id="login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    disabled={isLoggingIn}
                    data-testid="input-login-password"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoggingIn}
                  data-testid="button-login"
                >
                  {isLoggingIn ? "Вход..." : "Войти"}
                </Button>
              </form>

              <div className="mt-4 text-center">
                <Button
                  variant="ghost"
                  onClick={() => setIsRegistering(true)}
                  data-testid="button-switch-to-register"
                >
                  Нет аккаунта? Зарегистрироваться
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Регистрация</CardTitle>
              <CardDescription>
                Создайте аккаунт для участия в форуме
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reg-username">Имя пользователя</Label>
                  <Input
                    id="reg-username"
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    required
                    disabled={isRegistering_mutation}
                    data-testid="input-reg-username"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-email">Email</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                    disabled={isRegistering_mutation}
                    data-testid="input-reg-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-phone">Телефон</Label>
                  <Input
                    id="reg-phone"
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    required
                    disabled={isRegistering_mutation}
                    placeholder="+7 (999) 123-45-67"
                    data-testid="input-reg-phone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-password">Пароль</Label>
                  <Input
                    id="reg-password"
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                    disabled={isRegistering_mutation}
                    data-testid="input-reg-password"
                  />
                </div>
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="gdpr-consent"
                    checked={gdprConsent}
                    onCheckedChange={(checked) => setGdprConsent(checked === true)}
                    disabled={isRegistering_mutation}
                    data-testid="checkbox-reg-gdpr"
                  />
                  <Label
                    htmlFor="gdpr-consent"
                    className="text-sm leading-tight cursor-pointer"
                  >
                    Я даю согласие на обработку персональных данных
                  </Label>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isRegistering_mutation}
                  data-testid="button-register"
                >
                  {isRegistering_mutation ? "Регистрация..." : "Зарегистрироваться"}
                </Button>
              </form>

              <div className="mt-4 text-center">
                <Button
                  variant="ghost"
                  onClick={() => setIsRegistering(false)}
                  data-testid="button-switch-to-login"
                >
                  Уже есть аккаунт? Войти
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
