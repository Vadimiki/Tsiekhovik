import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Phone, Mail, Building2, FileText, MessageCircle } from "lucide-react";

export default function ContactsPage() {
  return (
    <div className="min-h-screen bg-background py-8 px-4 md:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">Контакты</h1>
          <p className="text-muted-foreground text-lg">
            Свяжитесь с нами для консультации по подбору оборудования
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Основная информация */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                Реквизиты компании
              </CardTitle>
              <CardDescription>
                Официальные данные организации
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-start gap-3">
                  <Building2 className="h-5 w-5 mt-0.5 text-muted-foreground" />
                  <div>
                    <p className="font-semibold">ООО "Алёхин Групп"</p>
                    <p className="text-sm text-muted-foreground">
                      Официальное наименование организации
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <FileText className="h-5 w-5 mt-0.5 text-muted-foreground" />
                  <div>
                    <p className="font-semibold">ИНН: 2311378261</p>
                    <p className="text-sm text-muted-foreground">
                      Идентификационный номер налогоплательщика
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <FileText className="h-5 w-5 mt-0.5 text-muted-foreground" />
                  <div>
                    <p className="font-semibold">ОГРН: 1252300021335</p>
                    <p className="text-sm text-muted-foreground">
                      Основной государственный регистрационный номер
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Контактная информация */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Phone className="h-5 w-5 text-primary" />
                Связь с нами
              </CardTitle>
              <CardDescription>
                Позвоните или напишите нам
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="font-semibold">Телефоны</p>
                    <div className="space-y-1 mt-1">
                      <a 
                        href="tel:+79180010007" 
                        className="block text-sm text-primary hover:underline"
                        data-testid="link-phone-1"
                      >
                        +7 (918) 001-00-07
                      </a>
                      <a 
                        href="tel:+79649188208" 
                        className="block text-sm text-primary hover:underline"
                        data-testid="link-phone-2"
                      >
                        +7 (964) 918-82-08
                      </a>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-semibold">Email</p>
                    <a 
                      href="mailto:alyohin-group@yandex.ru" 
                      className="text-sm text-primary hover:underline"
                      data-testid="link-email"
                    >
                      alyohin-group@yandex.ru
                    </a>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t">
                <Button
                  asChild
                  className="w-full bg-primary hover-elevate text-primary-foreground gap-2"
                  data-testid="button-max-contact"
                >
                  <a 
                    href="https://max.ru/u/f9LHodD0cOJxYN8sAvpR2v5GBMwKhiy8tMyKWG9eojcA0smwOC9-jpYirTI"
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Написать в MAX
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Дополнительная информация */}
        <Card>
          <CardHeader>
            <CardTitle>Режим работы</CardTitle>
            <CardDescription>
              Мы работаем для вашего удобства
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <p className="font-semibold">Понедельник - Пятница</p>
                <p className="text-sm text-muted-foreground">9:00 - 18:00</p>
              </div>
              <div>
                <p className="font-semibold">Суббота - Воскресенье</p>
                <p className="text-sm text-muted-foreground">Выходной</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Призыв к действию */}
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle>Нужна консультация?</CardTitle>
            <CardDescription>
              Наши специалисты помогут подобрать оборудование под ваши задачи
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Оставьте заявку через MAX или позвоните нам. Мы ответим на все ваши вопросы 
              и поможем выбрать оптимальное решение для вашего производства.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                variant="default"
                data-testid="button-call"
              >
                <a href="tel:+79180010007">
                  <Phone className="h-4 w-4 mr-2" />
                  Позвонить
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                data-testid="button-email-cta"
              >
                <a href="mailto:alyohin-group@yandex.ru">
                  <Mail className="h-4 w-4 mr-2" />
                  Написать письмо
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
