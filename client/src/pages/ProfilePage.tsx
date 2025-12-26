import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2, ShoppingCart, LogOut, User, Package } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

interface CartItemWithMachinery {
  id: string;
  userId: string;
  machineryId: string;
  createdAt: string;
  machinery: {
    id: string;
    name: string;
    category: string;
    description: string;
    price: number | null;
    images: string[];
  };
}

export function ProfilePage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const { data: user } = useQuery<any>({
    queryKey: ["/api/auth/me"],
  });

  const { data: cartItems = [], isLoading } = useQuery<CartItemWithMachinery[]>({
    queryKey: ["/api/cart"],
    enabled: !!user,
  });

  const removeItemMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/cart/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Товар удален",
        description: "Станок удален из корзины",
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось удалить товар из корзины",
        variant: "destructive",
      });
    },
  });

  const clearCartMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/cart");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Корзина очищена",
        description: "Все товары удалены из корзины",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      setLocation("/");
      toast({
        title: "Вы вышли из аккаунта",
        description: "До скорой встречи!",
      });
    },
  });

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">Пожалуйста, войдите в систему</p>
            <Button 
              className="mt-4" 
              onClick={() => setLocation("/forum/login")}
              data-testid="button-login"
            >
              Войти
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalPrice = cartItems.reduce((sum, item) => {
    return sum + (item.machinery.price || 0);
  }, 0);

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* User Profile Card */}
      <Card data-testid="card-profile">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="h-6 w-6 text-primary" />
            </div>
            <div>
              <CardTitle data-testid="text-username">{user.username}</CardTitle>
              <CardDescription data-testid="text-email">{user.email}</CardDescription>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Выйти
          </Button>
        </CardHeader>
      </Card>

      {/* Cart */}
      <Card data-testid="card-cart">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary" />
            <CardTitle>Корзина</CardTitle>
            <span className="text-sm text-muted-foreground" data-testid="text-cart-count">
              ({cartItems.length} {cartItems.length === 1 ? "товар" : "товаров"})
            </span>
          </div>
          {cartItems.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => clearCartMutation.mutate()}
              disabled={clearCartMutation.isPending}
              data-testid="button-clear-cart"
            >
              Очистить корзину
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Загрузка...</div>
          ) : cartItems.length === 0 ? (
            <div className="text-center py-8" data-testid="text-empty-cart">
              <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">Корзина пуста</p>
              <Button 
                className="mt-4" 
                onClick={() => setLocation("/")}
                data-testid="button-go-catalog"
              >
                Перейти в каталог
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {cartItems.map((item) => (
                <Card key={item.id} data-testid={`cart-item-${item.id}`}>
                  <CardContent className="flex items-center gap-4 p-4">
                    {item.machinery.images?.[0] && (
                      <img
                        src={item.machinery.images[0]}
                        alt={item.machinery.name}
                        className="h-20 w-20 object-contain bg-muted rounded"
                        data-testid={`img-machinery-${item.machineryId}`}
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 
                        className="font-medium truncate cursor-pointer hover:text-primary"
                        onClick={() => setLocation(`/machinery/${item.machineryId}`)}
                        data-testid={`text-machinery-name-${item.machineryId}`}
                      >
                        {item.machinery.name}
                      </h3>
                      <p className="text-sm text-muted-foreground truncate">
                        {item.machinery.category}
                      </p>
                      {item.machinery.price && (
                        <p 
                          className="text-lg font-bold text-primary mt-1"
                          data-testid={`text-price-${item.machineryId}`}
                        >
                          {item.machinery.price.toLocaleString()} ₽
                        </p>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => removeItemMutation.mutate(item.id)}
                      disabled={removeItemMutation.isPending}
                      data-testid={`button-remove-${item.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}

              {/* Total Price */}
              {totalPrice > 0 && (
                <Card className="bg-muted" data-testid="card-total">
                  <CardContent className="flex items-center justify-between p-4">
                    <span className="text-lg font-medium">Итого:</span>
                    <span className="text-2xl font-bold text-primary" data-testid="text-total-price">
                      {totalPrice.toLocaleString()} ₽
                    </span>
                  </CardContent>
                </Card>
              )}

              {/* MAX messenger CTA */}
              <Card className="bg-primary text-primary-foreground">
                <CardContent className="p-4 text-center space-y-3">
                  <p className="font-medium">Готовы оформить заказ?</p>
                  <p className="text-sm opacity-90">
                    Свяжитесь с нами в мессенджере MAX для консультации и расчета стоимости
                  </p>
                  <Button
                    variant="secondary"
                    size="lg"
                    asChild
                    className="w-full"
                    data-testid="button-max-order"
                  >
                    <a
                      href="https://max.ru/u/f9LHodD0cOJxYN8sAvpR2v5GBMwKhiy8tMyKWG9eojcA0smwOC9-jpYirTI"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ShoppingCart className="h-5 w-5 mr-2" />
                      Оформить заказ в MAX
                    </a>
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
