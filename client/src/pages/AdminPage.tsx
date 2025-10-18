import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { type Machinery, type News, categories } from "@shared/schema";
import { LoginForm } from "@/components/LoginForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Plus, Edit, Trash2, Package, Newspaper } from "lucide-react";
import { MachineryFormDialog } from "@/components/admin/MachineryFormDialog";
import { NewsFormDialog } from "@/components/admin/NewsFormDialog";

export function AdminPage() {
  const { toast } = useToast();
  const [machineryDialogOpen, setMachineryDialogOpen] = useState(false);
  const [newsDialogOpen, setNewsDialogOpen] = useState(false);
  const [editingMachinery, setEditingMachinery] = useState<Machinery | null>(null);
  const [editingNews, setEditingNews] = useState<News | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // Check authentication status
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch("/api/auth/me", {
          credentials: "include",
        });
        if (response.ok) {
          setIsAuthenticated(true);
        }
      } catch (error) {
        setIsAuthenticated(false);
      } finally {
        setIsCheckingAuth(false);
      }
    };
    checkAuth();
  }, []);

  const { data: machinery = [] } = useQuery<Machinery[]>({
    queryKey: ["/api/machinery"],
    enabled: isAuthenticated,
  });

  const { data: news = [] } = useQuery<News[]>({
    queryKey: ["/api/news"],
    enabled: isAuthenticated,
  });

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

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    setIsCheckingAuth(false);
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
          </TabsList>

          <TabsContent value="machinery" className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Каталог станков</h2>
                <p className="text-sm text-muted-foreground">
                  Всего станков: {machinery.length}
                </p>
              </div>
              <Button onClick={() => setMachineryDialogOpen(true)} data-testid="button-add-machinery">
                <Plus className="h-4 w-4 mr-2" />
                Добавить станок
              </Button>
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
                    {machinery.map((item) => (
                      <TableRow key={item.id} data-testid={`row-machinery-${item.id}`}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{item.category}</Badge>
                        </TableCell>
                        <TableCell className="text-center">{item.rating}/5</TableCell>
                        <TableCell className="text-right">
                          {item.price ? `${item.price.toLocaleString('ru-RU')} ₽` : "—"}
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
                    ))}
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
      </div>
    </div>
  );
}
