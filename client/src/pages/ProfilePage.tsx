import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest, queryClient, getQueryFn } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, User, Trash2, Plus, Minus } from "lucide-react";
import type { CartItem, Machinery } from "@shared/schema";

type CartItemWithMachinery = CartItem & { machinery: Machinery };

export default function ProfilePage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("cart");

  // Check authentication
  const { data: user, isLoading: isAuthLoading } = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  // Redirect to forum/login if not authenticated
  useEffect(() => {
    if (!isAuthLoading && !user) {
      toast({
        title: "Требуется авторизация",
        description: "Для доступа к личному кабинету необходимо войти в систему",
        variant: "destructive",
      });
      setLocation("/forum/login");
    }
  }, [user, isAuthLoading, setLocation, toast]);

  // Fetch cart items
  const { data: cartItems, isLoading: isCartLoading } = useQuery<CartItemWithMachinery[]>({
    queryKey: ["/api/cart"],
    enabled: !!user,
  });

  // Delete cart item mutation
  const deleteCartItemMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/cart/${id}`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Удалено",
        description: "Товар удален из корзины",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось удалить товар",
        variant: "destructive",
      });
    },
  });

  // Update quantity mutation
  const updateQuantityMutation = useMutation({
    mutationFn: async ({ id, quantity }: { id: string; quantity: number }) => {
      return apiRequest("PUT", `/api/cart/${id}`, { quantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось обновить количество",
        variant: "destructive",
      });
    },
  });

  const handleDeleteItem = (id: string) => {
    deleteCartItemMutation.mutate(id);
  };

  const handleQuantityChange = (id: string, currentQuantity: number, delta: number) => {
    const newQuantity = currentQuantity + delta;
    if (newQuantity >= 1) {
      updateQuantityMutation.mutate({ id, quantity: newQuantity });
    }
  };

  const calculateTotal = () => {
    if (!cartItems) return 0;
    return cartItems.reduce((total, item) => {
      const price = item.machinery.price || 0;
      return total + (price * item.quantity);
    }, 0);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ru-RU').format(price);
  };

  if (isAuthLoading || !user) {
    return (
      <div className="container max-w-6xl mx-auto p-6">
        <div className="text-center text-muted-foreground">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="container max-w-6xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Личный кабинет</h1>
        <p className="text-muted-foreground">Управляйте корзиной и настройками профиля</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList data-testid="tabs-profile">
          <TabsTrigger value="cart" data-testid="tab-cart">
            <ShoppingCart className="h-4 w-4 mr-2" />
            Корзина
            {cartItems && cartItems.length > 0 && (
              <span className="ml-2 bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs">
                {cartItems.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="settings" data-testid="tab-settings">
            <User className="h-4 w-4 mr-2" />
            Настройки
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cart" className="space-y-4">
          {isCartLoading ? (
            <div className="grid gap-4">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="p-4">
                  <div className="flex gap-4 animate-pulse">
                    <div className="w-24 h-24 bg-muted rounded-md" />
                    <div className="flex-1 space-y-3">
                      <div className="h-5 bg-muted rounded w-3/4" />
                      <div className="h-4 bg-muted rounded w-1/2" />
                      <div className="h-4 bg-muted rounded w-1/4" />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : cartItems && cartItems.length > 0 ? (
            <>
              <div className="grid gap-4">
                {cartItems.map((item) => (
                  <Card key={item.id} data-testid={`cart-item-${item.id}`}>
                    <CardContent className="p-6">
                      <div className="flex gap-4">
                        {item.machinery.images && item.machinery.images.length > 0 && (
                          <img
                            src={item.machinery.images[0]}
                            alt={item.machinery.name}
                            className="w-32 h-32 object-contain bg-muted rounded"
                            data-testid={`img-machinery-${item.id}`}
                          />
                        )}
                        <div className="flex-1 space-y-2">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h3 className="font-semibold text-lg" data-testid={`text-machinery-name-${item.id}`}>
                                {item.machinery.name}
                              </h3>
                              {item.machinery.price && (
                                <p className="text-xl font-bold text-primary" data-testid={`text-price-${item.id}`}>
                                  {formatPrice(item.machinery.price)} ₽
                                </p>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteItem(item.id)}
                              disabled={deleteCartItemMutation.isPending}
                              data-testid={`button-delete-${item.id}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Количество:</span>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => handleQuantityChange(item.id, item.quantity, -1)}
                                disabled={item.quantity <= 1 || updateQuantityMutation.isPending}
                                data-testid={`button-decrease-${item.id}`}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="w-12 text-center font-medium" data-testid={`text-quantity-${item.id}`}>
                                {item.quantity}
                              </span>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => handleQuantityChange(item.id, item.quantity, 1)}
                                disabled={updateQuantityMutation.isPending}
                                data-testid={`button-increase-${item.id}`}
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>

                          {item.machinery.price && item.quantity > 1 && (
                            <p className="text-sm text-muted-foreground">
                              Итого: {formatPrice(item.machinery.price * item.quantity)} ₽
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Card className="bg-muted/50">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold">Общая стоимость</h3>
                      <p className="text-sm text-muted-foreground">
                        {cartItems.length} {cartItems.length === 1 ? 'товар' : 'товаров'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-bold text-primary" data-testid="text-cart-total">
                        {formatPrice(calculateTotal())} ₽
                      </p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <Button 
                      size="lg" 
                      className="w-full"
                      onClick={() => {
                        const message = `Здравствуйте! Хочу оформить заказ из корзины:\n\n${cartItems.map((item, i) => 
                          `${i + 1}. ${item.machinery.name} - ${item.quantity} шт. - ${item.machinery.price ? formatPrice(item.machinery.price * item.quantity) : 'Цена по запросу'} ₽`
                        ).join('\n')}\n\nОбщая стоимость: ${formatPrice(calculateTotal())} ₽`;
                        window.open(`https://wa.me/79180010007?text=${encodeURIComponent(message)}`, '_blank');
                      }}
                      data-testid="button-order-whatsapp"
                    >
                      Оформить заказ через WhatsApp
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <ShoppingCart className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">Корзина пуста</h3>
                <p className="text-muted-foreground mb-4">
                  Добавьте станки из каталога, чтобы начать оформление заказа
                </p>
                <Button onClick={() => setLocation("/")} data-testid="button-go-catalog">
                  Перейти в каталог
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Информация о профиле</CardTitle>
              <CardDescription>Ваши данные в системе</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Имя пользователя</label>
                <p className="text-lg" data-testid="text-username">{(user as any).username}</p>
              </div>
              {(user as any).email && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Email</label>
                  <p className="text-lg" data-testid="text-email">{(user as any).email}</p>
                </div>
              )}
              {(user as any).phone && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Телефон</label>
                  <p className="text-lg" data-testid="text-phone">{(user as any).phone}</p>
                </div>
              )}
              <div>
                <label className="text-sm font-medium text-muted-foreground">Роль</label>
                <p className="text-lg capitalize" data-testid="text-role">{(user as any).role}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
