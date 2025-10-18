import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { apiRequest, queryClient, getQueryFn } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare, Plus } from "lucide-react";
import type { ForumTopic } from "@shared/schema";

export default function ForumPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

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
        description: "Для доступа к форуму необходимо войти в систему",
        variant: "destructive",
      });
      setLocation("/forum/login");
    }
  }, [user, isAuthLoading, setLocation, toast]);

  const { data: topics, isLoading } = useQuery<ForumTopic[]>({
    queryKey: ["/api/forum/topics"],
    enabled: !!user,
  });

  const createTopicMutation = useMutation({
    mutationFn: async (data: { title: string; content: string }) => {
      return apiRequest("POST", "/api/forum/topics", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/forum/topics"] });
      toast({
        title: "Тема создана",
        description: "Ваша тема успешно опубликована",
      });
      setIsDialogOpen(false);
      setTitle("");
      setContent("");
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось создать тему",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast({
        title: "Заполните все поля",
        description: "Название и содержание обязательны",
        variant: "destructive",
      });
      return;
    }
    createTopicMutation.mutate({ title, content });
  };

  if (isAuthLoading || isLoading || !user) {
    return (
      <div className="container max-w-4xl mx-auto p-6">
        <div className="text-center text-muted-foreground">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Форум</h1>
          <p className="text-muted-foreground">Обсуждение оборудования и обмен опытом</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-topic">
              <Plus className="h-4 w-4 mr-2" />
              Создать тему
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="dialog-create-topic">
            <DialogHeader>
              <DialogTitle>Создать новую тему</DialogTitle>
              <DialogDescription>
                Поделитесь вопросом или темой для обсуждения
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Название темы *</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Введите название темы"
                  required
                  data-testid="input-topic-title"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Содержание *</label>
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Опишите вашу тему"
                  rows={6}
                  required
                  data-testid="textarea-topic-content"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  data-testid="button-cancel-topic"
                >
                  Отмена
                </Button>
                <Button
                  type="submit"
                  disabled={createTopicMutation.isPending}
                  data-testid="button-submit-topic"
                >
                  {createTopicMutation.isPending ? "Создание..." : "Создать"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {topics && topics.length === 0 && (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Пока нет тем для обсуждения</p>
              <p className="text-sm">Будьте первым, кто создаст тему!</p>
            </CardContent>
          </Card>
        )}

        {topics?.map((topic) => (
          <Link key={topic.id} href={`/forum/${topic.id}`}>
            <Card className="hover-elevate active-elevate-2 cursor-pointer" data-testid={`topic-card-${topic.id}`}>
              <CardHeader>
                <CardTitle className="line-clamp-2">{topic.title}</CardTitle>
                <CardDescription className="line-clamp-2">{topic.content}</CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {new Date(topic.createdAt!).toLocaleDateString("ru-RU", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
