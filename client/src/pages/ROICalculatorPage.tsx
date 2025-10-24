import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Calculator, TrendingUp, Clock, DollarSign } from "lucide-react";

export default function ROICalculatorPage() {
  const [machineCost, setMachineCost] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productsPerMonth, setProductsPerMonth] = useState("");
  const [currentOutsourcingCost, setCurrentOutsourcingCost] = useState("");
  const [monthlyExpenses, setMonthlyExpenses] = useState("");

  const calculate = () => {
    const cost = parseFloat(machineCost) || 0;
    const price = parseFloat(productPrice) || 0;
    const quantity = parseFloat(productsPerMonth) || 0;
    const outsourcing = parseFloat(currentOutsourcingCost) || 0;
    const expenses = parseFloat(monthlyExpenses) || 0;

    const monthlyRevenue = price * quantity;
    const monthlySavings = outsourcing;
    const monthlyProfit = monthlyRevenue + monthlySavings - expenses;
    const paybackMonths = monthlyProfit > 0 ? cost / monthlyProfit : 0;
    const firstYearProfit = monthlyProfit * 12 - cost;
    const roi = cost > 0 ? ((firstYearProfit / cost) * 100) : 0;

    return {
      monthlyRevenue,
      monthlyProfit,
      paybackMonths,
      firstYearProfit,
      roi,
    };
  };

  const results = calculate();

  return (
    <div className="min-h-screen bg-background py-8 px-4 md:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight flex items-center gap-3">
            <Calculator className="h-10 w-10 text-primary" />
            Калькулятор окупаемости станка
          </h1>
          <p className="text-muted-foreground text-lg">
            Рассчитайте экономическую эффективность покупки оборудования
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Input Form */}
          <Card>
            <CardHeader>
              <CardTitle>Исходные данные</CardTitle>
              <CardDescription>
                Введите параметры для расчета окупаемости
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="machine-cost">Стоимость станка (₽)</Label>
                <Input
                  id="machine-cost"
                  type="number"
                  placeholder="Например: 1500000"
                  value={machineCost}
                  onChange={(e) => setMachineCost(e.target.value)}
                  data-testid="input-machine-cost"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-price">Стоимость одного изделия/работы (₽)</Label>
                <Input
                  id="product-price"
                  type="number"
                  placeholder="Например: 500"
                  value={productPrice}
                  onChange={(e) => setProductPrice(e.target.value)}
                  data-testid="input-product-price"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="products-per-month">Количество изделий в месяц</Label>
                <Input
                  id="products-per-month"
                  type="number"
                  placeholder="Например: 200"
                  value={productsPerMonth}
                  onChange={(e) => setProductsPerMonth(e.target.value)}
                  data-testid="input-products-per-month"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="outsourcing-cost">
                  Текущие затраты на аутсорсинг в месяц (₽)
                </Label>
                <Input
                  id="outsourcing-cost"
                  type="number"
                  placeholder="Например: 50000"
                  value={currentOutsourcingCost}
                  onChange={(e) => setCurrentOutsourcingCost(e.target.value)}
                  data-testid="input-outsourcing-cost"
                />
                <p className="text-xs text-muted-foreground">
                  Если сейчас вы заказываете работы у подрядчиков
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="monthly-expenses">
                  Ежемесячные расходы на эксплуатацию (₽)
                </Label>
                <Input
                  id="monthly-expenses"
                  type="number"
                  placeholder="Например: 15000"
                  value={monthlyExpenses}
                  onChange={(e) => setMonthlyExpenses(e.target.value)}
                  data-testid="input-monthly-expenses"
                />
                <p className="text-xs text-muted-foreground">
                  Электричество, расходные материалы, зарплата оператора
                </p>
              </div>

              <Button
                className="w-full"
                onClick={() => {
                  // Force recalculation by triggering state update
                  setMachineCost(machineCost);
                }}
                data-testid="button-calculate"
              >
                <Calculator className="h-4 w-4 mr-2" />
                Рассчитать
              </Button>
            </CardContent>
          </Card>

          {/* Results */}
          <div className="space-y-4">
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Clock className="h-5 w-5" />
                  Срок окупаемости
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-4xl font-bold" data-testid="text-payback-months">
                    {results.paybackMonths > 0 ? results.paybackMonths.toFixed(1) : "—"}
                  </p>
                  <p className="text-muted-foreground">
                    {results.paybackMonths > 0 
                      ? `месяцев (≈ ${(results.paybackMonths / 12).toFixed(1)} лет)` 
                      : "Введите данные для расчета"}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Месячный доход
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold" data-testid="text-monthly-revenue">
                  {results.monthlyRevenue.toLocaleString("ru-RU")} ₽
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Выручка от производства изделий
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Чистая прибыль в месяц
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold" data-testid="text-monthly-profit">
                  {results.monthlyProfit.toLocaleString("ru-RU")} ₽
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  С учетом экономии и расходов
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Прибыль за первый год</CardTitle>
              </CardHeader>
              <CardContent>
                <p 
                  className={`text-3xl font-bold ${
                    results.firstYearProfit > 0 ? "text-green-600" : "text-red-600"
                  }`}
                  data-testid="text-first-year-profit"
                >
                  {results.firstYearProfit.toLocaleString("ru-RU")} ₽
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {results.firstYearProfit > 0 
                    ? "Станок окупится в первый год" 
                    : "Требуется больше года для окупаемости"}
                </p>
              </CardContent>
            </Card>

            <Card className="border-green-600/20 bg-green-600/5">
              <CardHeader>
                <CardTitle className="text-green-600">ROI (окупаемость инвестиций)</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-bold text-green-600" data-testid="text-roi">
                  {results.roi.toFixed(1)}%
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Возврат инвестиций за первый год
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Info Card */}
        <Card className="bg-muted/50">
          <CardHeader>
            <CardTitle>Как использовать калькулятор?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold mb-2">1. Стоимость станка</h4>
                <p className="text-sm text-muted-foreground">
                  Полная цена оборудования с учетом доставки и установки
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">2. Стоимость изделия</h4>
                <p className="text-sm text-muted-foreground">
                  Цена, по которой вы продаете одно готовое изделие
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">3. Количество в месяц</h4>
                <p className="text-sm text-muted-foreground">
                  Сколько изделий вы планируете производить ежемесячно
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">4. Затраты на аутсорсинг</h4>
                <p className="text-sm text-muted-foreground">
                  Сколько вы сейчас платите подрядчикам (если применимо)
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground pt-2 border-t">
              <strong>Совет:</strong> Учитывайте реалистичные показатели. Расчет показывает 
              потенциальную окупаемость при стабильной загрузке оборудования.
            </p>
          </CardContent>
        </Card>

        {/* CTA */}
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <h3 className="text-xl font-semibold">Нужна помощь с подбором?</h3>
              <p className="text-muted-foreground">
                Свяжитесь с нашими специалистами для профессиональной консультации
              </p>
              <div className="flex justify-center gap-3">
                <Button asChild>
                  <a href="tel:+79180010007" data-testid="button-call-roi">
                    Позвонить
                  </a>
                </Button>
                <Button asChild variant="outline">
                  <a 
                    href="https://wa.me/79180010007?text=Я%20пришел%20из%20приложения%20Цеховик%2C%20нужна%20консультация%20по%20расчету%20окупаемости%20станка"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="button-whatsapp-roi"
                  >
                    Написать в WhatsApp
                  </a>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
