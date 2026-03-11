import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { type Machinery, type News, type User, type ForumTopic, type ForumPost, type Review, type Listing, currencySymbols, type Currency } from "@shared/schema";
import { LoginForm } from "@/components/LoginForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, Package, Newspaper, Users, Shield, Star, LogOut, Folder, Search, X, ShoppingBag, Check, Ban } from "lucide-react";
import { MachineryFormDialog } from "@/components/admin/MachineryFormDialog";
import { NewsFormDialog } from "@/components/admin/NewsFormDialog";
import { CategoryManagementDialog } from "@/components/admin/CategoryManagementDialog";
import { format } from "date-fns";

export function AdminPage() {
  const { toast } = useToast();
  const [machineryDialogOpen, setMachineryDialogOpen] = useState(false);
  const [newsDialogOpen, setNewsDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingMachinery, setEditingMachinery] = useState<Machinery | null>(null);
  const [editingNews, setEditingNews] = useState<News | null>(null);
  const [machinerySearch, setMachinerySearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // Debounce search to avoid freezing UI on large datasets
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(machinerySearch);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [machinerySearch]);

  // Check authentication status and admin role
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch("/api/auth/me", {
          credentials: "include",
        });
        if (response.ok) {
          const user = await response.json();
          setIsAuthenticated(true);
          setIsAdmin(user.role === "admin");
        }
      } catch (error) {
        setIsAuthenticated(false);
        setIsAdmin(false);
      } finally {
        setIsCheckingAuth(false);
      }
    };
    checkAuth();
  }, []);

  const { data: machinery = [], refetch: refetchMachinery} = useQuery<Machinery[]>({
    queryKey: ["/api/machinery"],
    enabled: isAuthenticated && isAdmin,
    retry: false,
  });

  const { data: news = [], refetch: refetchNews } = useQuery<News[]>({
    queryKey: ["/api/news"],
    enabled: isAuthenticated && isAdmin,
    retry: false,
  });

  const { data: users = [], refetch: refetchUsers } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
    enabled: isAuthenticated && isAdmin,
    retry: false,
  });

  const { data: forumTopics = [], refetch: refetchForumTopics } = useQuery<ForumTopic[]>({
    queryKey: ["/api/forum/topics"],
    enabled: isAuthenticated && isAdmin,
    retry: false,
  });

  const { data: reviews = [], refetch: refetchReviews } = useQuery<Review[]>({
    queryKey: ["/api/admin/reviews"],
    enabled: isAuthenticated && isAdmin,
    retry: false,
  });

  const { data: listings = [], refetch: refetchListings } = useQuery<Listing[]>({
    queryKey: ["/api/admin/listings"],
    enabled: isAuthenticated && isAdmin,
    retry: false,
  });

  const filteredMachinery = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    if (!query) return machinery;
    return machinery.filter(item =>
      (item.name || "").toLowerCase().includes(query) ||
      (item.category || "").toLowerCase().includes(query) ||
      (item.description || "").toLowerCase().includes(query) ||
      (item.specifications || "").toLowerCase().includes(query)
    );
  }, [machinery, debouncedSearch]);

  const deleteMachineryMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/machinery/${id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/machinery"] });
      toast({
        title: "Станок удален",
        description: "Станок успешно удален из каталога",
      });
    },
  });

  const deleteNewsMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/news/${id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/news"] });
      toast({
        title: "Новость удалена",
        description: "Новость успешно удалена",
      });
    },
  });

  const blockUserMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/users/${id}/block`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Пользователь заблокирован",
        description: "Пользователь успешно заблокирован",
      });
    },
  });

  const unblockUserMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/users/${id}/unblock`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Пользователь разблокирован",
        description: "Пользователь успешно разблокирован",
      });
    },
  });

  const deleteTopicMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/forum/topics/${id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/forum/topics"] });
      toast({
        title: "Тема удалена",
        description: "Тема успешно удалена",
      });
    },
  });

  const approveReviewMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/reviews/${id}/approve`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviews"] });
      toast({
        title: "Отзыв одобрен",
        description: "Отзыв успешно опубликован",
      });
    },
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/reviews/${id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviews"] });
      toast({
        title: "Отзыв удален",
        description: "Отзыв успешно удален",
      });
    },
  });

  const approveListingMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/listings/${id}/approve`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/listings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/listings"] });
      toast({ title: "Объявление одобрено", description: "Объявление опубликовано на доске объявлений" });
    },
  });

  const rejectListingMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/listings/${id}/reject`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/listings"] });
      toast({ title: "Объявление отклонено" });
    },
  });

  const deleteListingMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/listings/${id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/listings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/listings"] });
      toast({ title: "Объявление удалено" });
    },
  });

  const migrateCategoriesMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/admin/migrate-categories", undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/machinery"] });
      toast({
        title: "Миграция завершена",
        description: "Категории успешно обновлены для всех станков",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка миграции",
        description: error.message || "Не удалось выполнить миграцию",
        variant: "destructive",
      });
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/forum/posts/${id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/forum/topics"] });
      toast({
        title: "Пост удален",
        description: "Пост успешно удален",
      });
    },
  });

  const handleEditMachinery = (item: Machinery) => {
    setEditingMachinery(item);
    setMachineryDialogOpen(true);
  };

  const handleEditNews = (item: News) => {
    setEditingNews(item);
    setNewsDialogOpen(true);
  };

  const handleCloseDialogs = () => {
    setMachineryDialogOpen(false);
    setNewsDialogOpen(false);
    setEditingMachinery(null);
    setEditingNews(null);
  };

  const handleLoginSuccess = async () => {
    try {
      // Fetch user data to check role
      const response = await fetch("/api/auth/me", {
        credentials: "include",
      });
      if (response.ok) {
        const user = await response.json();
        setIsAuthenticated(true);
        setIsAdmin(user.role === "admin");
        setIsCheckingAuth(false);
        
        // Only refetch data if user is admin
        if (user.role === "admin") {
          // Wait a bit for session to be established, then refetch all data
          await new Promise(resolve => setTimeout(resolve, 100));
          refetchMachinery();
          refetchNews();
          refetchUsers();
          refetchForumTopics();
          refetchReviews();
        }
      }
    } catch (error) {
      console.error("Failed to fetch user data after login:", error);
      setIsAuthenticated(false);
      setIsAdmin(false);
      setIsCheckingAuth(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout", undefined);
      setIsAuthenticated(false);
      toast({
        title: "Вы вышли из системы",
        description: "До свидания!",
      });
    } catch (error) {
      toast({
        title: "Ошибка",
        description: "Не удалось выйти из системы",
        variant: "destructive",
      });
    }
  };

  // Show loading state while checking auth
  if (isCheckingAuth) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Проверка авторизации...</p>
        </div>
      </div>
    );
  }

  // Show login form if not authenticated
  if (!isAuthenticated) {
    return <LoginForm onSuccess={handleLoginSuccess} />;
  }

  // Show access denied if not admin
  if (!isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <Shield className="h-5 w-5" />
              Доступ запрещен
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              У вас нет прав доступа к админ панели. Только администраторы могут просматривать эту страницу.
            </p>
            <p className="text-sm text-muted-foreground mt-4">
              Если вы зарегистрировались для доступа к форуму, перейдите на страницу{" "}
              <a href="/forum" className="text-primary underline">Форум</a>.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold tracking-tight" data-testid="text-page-title">
              Панель управления
            </h1>
            <p className="text-muted-foreground mt-2">
              Управление каталогом станков и новостями
            </p>
          </div>
          <Button
            variant="outline"
            onClick={handleLogout}
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Выход
          </Button>
        </div>

        <Tabs defaultValue="machinery" className="space-y-6">
          <TabsList>
            <TabsTrigger value="machinery" data-testid="tab-machinery">
              <Package className="h-4 w-4 mr-2" />
              Станки
            </TabsTrigger>
            <TabsTrigger value="news" data-testid="tab-news">
              <Newspaper className="h-4 w-4 mr-2" />
              Новости
            </TabsTrigger>
            <TabsTrigger value="users" data-testid="tab-users">
              <Users className="h-4 w-4 mr-2" />
              Пользователи
            </TabsTrigger>
            <TabsTrigger value="moderation" data-testid="tab-moderation">
              <Shield className="h-4 w-4 mr-2" />
              Модерация
            </TabsTrigger>
            <TabsTrigger value="reviews" data-testid="tab-reviews">
              <Star className="h-4 w-4 mr-2" />
              Отзывы
            </TabsTrigger>
            <TabsTrigger value="listings" data-testid="tab-listings">
              <ShoppingBag className="h-4 w-4 mr-2" />
              Объявления
            </TabsTrigger>
          </TabsList>

          <TabsContent value="machinery" className="space-y-4">
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">Каталог станков</h2>
                  <p className="text-sm text-muted-foreground">
                    {machinerySearch ? `Найдено: ${filteredMachinery.length} из ${machinery.length}` : `Всего станков: ${machinery.length}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => migrateCategoriesMutation.mutate()}
                    disabled={migrateCategoriesMutation.isPending}
                    data-testid="button-migrate-categories"
                  >
                    {migrateCategoriesMutation.isPending ? "Миграция..." : "Мигрировать категории"}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setCategoryDialogOpen(true)} 
                    data-testid="button-manage-categories"
                  >
                    <Folder className="h-4 w-4 mr-2" />
                    Управление категориями
                  </Button>
                  <Button onClick={() => setMachineryDialogOpen(true)} data-testid="button-add-machinery">
                    <Plus className="h-4 w-4 mr-2" />
                    Добавить станок
                  </Button>
                </div>
              </div>

              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Поиск по названию, описанию, категории..."
                  value={machinerySearch}
                  onChange={(e) => setMachinerySearch(e.target.value)}
                  className="pl-9 pr-9"
                  data-testid="input-admin-machinery-search"
                />
                {machinerySearch && (
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover-elevate text-muted-foreground hover:text-foreground"
                    onClick={() => setMachinerySearch("")}
                    data-testid="button-clear-admin-search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Название</TableHead>
                      <TableHead>Категория</TableHead>
                      <TableHead className="text-center">Рейтинг</TableHead>
                      <TableHead className="text-right">Цена</TableHead>
                      <TableHead className="text-right">Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMachinery.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          {machinerySearch ? "Станки не найдены. Попробуйте изменить запрос." : "Нет станков в каталоге"}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredMachinery.map((item) => (
                        <TableRow key={item.id} data-testid={`row-machinery-${item.id}`}>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{item.category}</Badge>
                          </TableCell>
                          <TableCell className="text-center">{item.rating ? `${item.rating}/5` : "—"}</TableCell>
                          <TableCell className="text-right">
                            {item.price ? `${currencySymbols[(item.currency as Currency) || "RUB"]}${item.price.toLocaleString('ru-RU')}` : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleEditMachinery(item)}
                                data-testid={`button-edit-${item.id}`}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => deleteMachineryMutation.mutate(item.id)}
                                data-testid={`button-delete-${item.id}`}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="news" className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Новости</h2>
                <p className="text-sm text-muted-foreground">
                  Всего новостей: {news.length}
                </p>
              </div>
              <Button onClick={() => setNewsDialogOpen(true)} data-testid="button-add-news">
                <Plus className="h-4 w-4 mr-2" />
                Добавить новость
              </Button>
            </div>

            <div className="grid gap-4">
              {news.map((item) => (
                <Card key={item.id} data-testid={`card-news-${item.id}`}>
                  <CardHeader className="flex flex-row items-start justify-between space-y-0">
                    <div className="flex-1">
                      <CardTitle className="text-xl">{item.title}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                        {item.content}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleEditNews(item)}
                        data-testid={`button-edit-news-${item.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteNewsMutation.mutate(item.id)}
                        data-testid={`button-delete-news-${item.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="users" className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Пользователи</h2>
                <p className="text-sm text-muted-foreground">
                  Всего пользователей: {users.length}
                </p>
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Имя пользователя</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Телефон</TableHead>
                      <TableHead>Роль</TableHead>
                      <TableHead>Статус</TableHead>
                      <TableHead className="text-right">Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                        <TableCell className="font-medium">{user.username}</TableCell>
                        <TableCell>{user.email || "—"}</TableCell>
                        <TableCell>{user.phone || "—"}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{user.role}</Badge>
                        </TableCell>
                        <TableCell>
                          {user.blocked ? (
                            <Badge variant="destructive">Заблокирован</Badge>
                          ) : (
                            <Badge variant="default">Активен</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {user.blocked ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => unblockUserMutation.mutate(user.id)}
                              data-testid={`button-unblock-${user.id}`}
                            >
                              Разблокировать
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => blockUserMutation.mutate(user.id)}
                              data-testid={`button-block-${user.id}`}
                            >
                              Заблокировать
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="moderation" className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Модерация форума</h2>
                <p className="text-sm text-muted-foreground">
                  Всего тем: {forumTopics.length}
                </p>
              </div>
            </div>

            <div className="grid gap-4">
              {forumTopics.map((topic) => (
                <Card key={topic.id} data-testid={`card-topic-${topic.id}`}>
                  <CardHeader className="flex flex-row items-start justify-between space-y-0">
                    <div className="flex-1">
                      <CardTitle className="text-xl">{topic.title}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-2">
                        {topic.isDeleted ? (
                          <Badge variant="destructive">Удалено</Badge>
                        ) : (
                          <Badge variant="default">Активна</Badge>
                        )}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {!topic.isDeleted && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteTopicMutation.mutate(topic.id)}
                          data-testid={`button-delete-topic-${topic.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="reviews" className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Модерация отзывов</h2>
                <p className="text-sm text-muted-foreground">
                  Всего отзывов: {reviews.length}
                </p>
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Станок</TableHead>
                      <TableHead>Рейтинг</TableHead>
                      <TableHead>Комментарий</TableHead>
                      <TableHead>Дата</TableHead>
                      <TableHead>Статус</TableHead>
                      <TableHead className="text-right">Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reviews.map((review) => (
                      <TableRow key={review.id} data-testid={`row-review-${review.id}`}>
                        <TableCell className="font-medium">
                          {machinery.find(m => m.id === review.machineryId)?.name || "Не найдено"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`h-3 w-3 ${i < review.rating ? "text-primary fill-current" : "text-muted"}`}
                              />
                            ))}
                            <span className="ml-1 text-sm">({review.rating})</span>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-md truncate">
                          {review.comment}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {review.createdAt && format(new Date(review.createdAt), "dd.MM.yyyy")}
                        </TableCell>
                        <TableCell>
                          {review.approved ? (
                            <Badge variant="default">Одобрен</Badge>
                          ) : (
                            <Badge variant="secondary">На модерации</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {!review.approved && (
                              <Button
                                size="sm"
                                onClick={() => approveReviewMutation.mutate(review.id)}
                                data-testid={`button-approve-${review.id}`}
                              >
                                Одобрить
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => deleteReviewMutation.mutate(review.id)}
                              data-testid={`button-delete-review-${review.id}`}
                            >
                              Удалить
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="listings" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle>Доска объявлений</CardTitle>
                <Badge variant="secondary" data-testid="text-listings-count">{listings.length} всего</Badge>
              </CardHeader>
              <CardContent>
                {listings.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">Объявлений нет</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Название</TableHead>
                        <TableHead>Цена</TableHead>
                        <TableHead>Контакт</TableHead>
                        <TableHead>Статус</TableHead>
                        <TableHead>Дата</TableHead>
                        <TableHead>Действия</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {listings.map((listing) => (
                        <TableRow key={listing.id} data-testid={`row-listing-${listing.id}`}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {listing.images && listing.images.length > 0 && (
                                <img
                                  src={listing.images[0]}
                                  alt={listing.title}
                                  className="w-10 h-8 object-cover rounded-sm bg-muted flex-shrink-0"
                                />
                              )}
                              <span className="font-medium line-clamp-2 max-w-[200px]" data-testid={`text-admin-listing-title-${listing.id}`}>
                                {listing.title}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {listing.price
                              ? `${listing.price.toLocaleString("ru-RU")} ${currencySymbols[listing.currency as Currency] || listing.currency}`
                              : "—"}
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <p>{listing.contactName}</p>
                              <p className="text-muted-foreground">{listing.contactPhone}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                listing.status === "approved" ? "default"
                                : listing.status === "rejected" ? "destructive"
                                : "secondary"
                              }
                              data-testid={`badge-admin-listing-status-${listing.id}`}
                            >
                              {listing.status === "approved" ? "Одобрено"
                                : listing.status === "rejected" ? "Отклонено"
                                : "На модерации"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {listing.createdAt ? format(new Date(listing.createdAt), "dd.MM.yyyy") : "—"}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {listing.status !== "approved" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => approveListingMutation.mutate(listing.id)}
                                  disabled={approveListingMutation.isPending}
                                  data-testid={`button-approve-listing-${listing.id}`}
                                >
                                  <Check className="h-4 w-4 mr-1" />
                                  Одобрить
                                </Button>
                              )}
                              {listing.status !== "rejected" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => rejectListingMutation.mutate(listing.id)}
                                  disabled={rejectListingMutation.isPending}
                                  data-testid={`button-reject-listing-${listing.id}`}
                                >
                                  <Ban className="h-4 w-4 mr-1" />
                                  Отклонить
                                </Button>
                              )}
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => deleteListingMutation.mutate(listing.id)}
                                disabled={deleteListingMutation.isPending}
                                data-testid={`button-delete-listing-admin-${listing.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <MachineryFormDialog
          open={machineryDialogOpen}
          onOpenChange={(open) => {
            if (!open) handleCloseDialogs();
            else setMachineryDialogOpen(open);
          }}
          machinery={editingMachinery}
        />

        <NewsFormDialog
          open={newsDialogOpen}
          onOpenChange={(open) => {
            if (!open) handleCloseDialogs();
            else setNewsDialogOpen(open);
          }}
          news={editingNews}
        />

        <CategoryManagementDialog
          open={categoryDialogOpen}
          onOpenChange={setCategoryDialogOpen}
        />
      </div>
    </div>
  );
}
