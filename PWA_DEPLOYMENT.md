# 📱 PWA Deployment Guide - ЦЕХОВИК

## ✅ Готово к публикации

### Что уже настроено:

1. **✅ Web App Manifest** (`/client/public/manifest.json`)
   - Название приложения: "ЦЕХОВИК - Промышленное оборудование"
   - Иконки: 72x72, 96x96, 128x128, 144x144, 152x152, 192x192, 384x384, 512x512
   - Theme color: #35a776 (фирменный зеленый)
   - Background color: #000000 (черный)
   - Display mode: standalone (полноэкранное приложение)
   - Ярлыки: Каталог, AI Консультант, Контакты

2. **✅ Service Worker** (`/client/public/sw.js`)
   - Offline кеширование
   - Push уведомления
   - Background sync
   - Динамическое кеширование API
   - Автоматическая очистка старых кешей

3. **✅ iOS поддержка** (meta теги в `index.html`)
   - Apple touch icons
   - Полноэкранный режим
   - Настраиваемая строка состояния
   - App title для iOS

4. **✅ Android поддержка**
   - Mobile-web-app-capable
   - Theme color для Chrome
   - Maskable icons

5. **✅ SEO & Social Media**
   - Open Graph теги (Facebook)
   - Twitter Card теги
   - Полные meta описания

---

## 📲 Как установить PWA на устройство

### Android (Chrome):

1. Откройте сайт в Chrome
2. Нажмите на меню (⋮) → "Установить приложение" или "Добавить на главный экран"
3. Следуйте инструкциям
4. Приложение появится на главном экране

### iOS (Safari):

1. Откройте сайт в Safari
2. Нажмите кнопку "Поделиться" (квадрат со стрелкой вверх)
3. Прокрутите вниз и выберите "На экран Домой"
4. Нажмите "Добавить"
5. Приложение появится на главном экране

### Desktop (Chrome/Edge):

1. Откройте сайт в Chrome или Edge
2. Справа от адресной строки появится иконка установки (+)
3. Нажмите на иконку
4. Подтвердите установку
5. Приложение откроется в отдельном окне

---

## 🚀 Публикация в магазины приложений

### Google Play Store (через TWA - Trusted Web Activity)

**Требования:**
- Опубликованный HTTPS сайт (домен cehovik.ru)
- Google Play Console аккаунт ($25 единоразово)
- Подписанный APK/AAB файл

**Шаги:**

1. **Установите Bubblewrap CLI:**
   ```bash
   npm install -g @bubblewrap/cli
   ```

2. **Инициализируйте TWA проект:**
   ```bash
   bubblewrap init --manifest https://cehovik.ru/manifest.json
   ```

3. **Заполните информацию:**
   - Package ID: `ru.cehovik.app`
   - App Name: `ЦЕХОВИК`
   - Start URL: `https://cehovik.ru/`
   - Theme Color: `#35a776`
   - Background Color: `#000000`

4. **Сгенерируйте keystore:**
   ```bash
   keytool -genkey -v -keystore cehovik.keystore -alias cehovik -keyalg RSA -keysize 2048 -validity 10000
   ```

5. **Соберите APK:**
   ```bash
   bubblewrap build
   ```

6. **Загрузите в Google Play Console:**
   - Создайте новое приложение
   - Загрузите APK/AAB файл
   - Заполните описание, скриншоты, иконку
   - Отправьте на модерацию

**Документация:** https://developer.chrome.com/docs/android/trusted-web-activity/

---

### Apple App Store (через PWABuilder или нативная оболочка)

**Требования:**
- Apple Developer аккаунт ($99/год)
- Mac с Xcode
- Опубликованный HTTPS сайт

**Вариант 1: PWABuilder (проще)**

1. Откройте https://www.pwabuilder.com/
2. Введите URL: `https://cehovik.ru`
3. Нажмите "Start"
4. PWABuilder проанализирует сайт и предложит улучшения
5. Нажмите "Package for Stores"
6. Выберите "iOS" и скачайте пакет
7. Следуйте инструкциям в архиве для публикации

**Вариант 2: Capacitor (больше контроля)**

1. **Установите Capacitor:**
   ```bash
   npm install @capacitor/core @capacitor/cli
   npm install @capacitor/ios
   ```

2. **Инициализируйте:**
   ```bash
   npx cap init
   ```

3. **Добавьте iOS платформу:**
   ```bash
   npx cap add ios
   ```

4. **Соберите проект:**
   ```bash
   npm run build
   npx cap copy
   npx cap sync
   ```

5. **Откройте в Xcode:**
   ```bash
   npx cap open ios
   ```

6. **В Xcode:**
   - Настройте Bundle Identifier: `ru.cehovik.app`
   - Добавьте иконки и splash screens
   - Настройте capabilities (Push Notifications если нужно)
   - Archive → Distribute App → App Store Connect

**Документация:** https://capacitorjs.com/docs/ios

---

## 🧪 Тестирование PWA

### Chrome DevTools:

1. Откройте DevTools (F12)
2. Перейдите в "Application" → "Manifest"
3. Проверьте все поля манифеста
4. Перейдите в "Service Workers"
5. Проверьте регистрацию и статус
6. Тест Offline: включите "Offline" в Network tab

### Lighthouse Audit:

1. Откройте DevTools (F12)
2. Перейдите в "Lighthouse"
3. Выберите категории: PWA, Performance, Accessibility
4. Нажмите "Analyze page load"
5. Проверьте результаты и рекомендации

### PWA Минимальные требования:

- ✅ HTTPS
- ✅ Web App Manifest
- ✅ Service Worker
- ✅ Icons (192x192 и 512x512)
- ✅ Responsive design
- ✅ Работает offline (базовое кеширование)

---

## 📊 Чек-лист перед публикацией

### Обязательные пункты:

- [ ] Домен настроен и работает по HTTPS
- [ ] Все иконки созданы и оптимизированы
- [ ] Манифест корректно загружается
- [ ] Service Worker регистрируется без ошибок
- [ ] Приложение работает offline (базовые страницы)
- [ ] Meta теги заполнены для iOS и Android
- [ ] Lighthouse PWA score > 90
- [ ] Тестирование на реальных устройствах (Android + iOS)

### Желательные пункты:

- [ ] Скриншоты для манифеста (мобильные и десктопные)
- [ ] Push уведомления протестированы
- [ ] Splash screens для iOS
- [ ] App shortcuts настроены и работают
- [ ] Политика конфиденциальности
- [ ] Условия использования
- [ ] Описание для магазинов (короткое и полное)
- [ ] Промо-материалы и баннеры

---

## 🔔 Push Уведомления

Push уведомления уже настроены в Service Worker. Для полной работы нужно:

1. **VAPID ключи** - уже настроены в проекте
2. **Backend API** - уже реализовано в `server/routes.ts`
3. **Подписка пользователя** - запрашивается при первом заходе

**Тестирование:**
```javascript
// В консоли браузера
Notification.requestPermission().then(permission => {
  console.log('Permission:', permission);
});
```

---

## 📝 Скриншоты для магазинов

### Google Play требования:

- **Минимум 2 скриншота**
- Размер: 320px - 3840px (любая сторона)
- Формат: PNG или JPEG
- Соотношение: 16:9 или 9:16

### App Store требования:

- **Минимум 1 скриншот** для каждого размера устройства
- iPhone 6.7": 1290 x 2796 px
- iPhone 6.5": 1242 x 2688 px
- iPad Pro 12.9": 2048 x 2732 px
- Формат: PNG или JPEG

**Рекомендация:** Создайте скриншоты основных экранов:
1. Главная страница (каталог)
2. Детальная страница станка
3. AI Консультант
4. Фильтры и поиск
5. Корзина / Запрос предложения

---

## 🎨 Иконки

Все иконки уже созданы и находятся в `/client/public/`:

- `icon-72x72.png` - Android small
- `icon-96x96.png` - Android medium
- `icon-128x128.png` - Android large
- `icon-144x144.png` - Android extra large
- `icon-152x152.png` - iOS small
- `icon-192x192.png` - Android baseline, iOS medium
- `icon-384x384.png` - Android high-res
- `icon-512x512.png` - Android extra high-res, splash screen

**Дизайн:** Индустриальный стиль с металлической шестеренкой и зеленым акцентом (#35a776)

---

## 🌐 Домены и SSL

Для PWA **обязательно** требуется HTTPS. Убедитесь что:

1. Домен `cehovik.ru` настроен
2. SSL сертификат установлен и валиден
3. Все ресурсы загружаются по HTTPS (mixed content не допускается)
4. Редиректы с HTTP на HTTPS настроены

---

## 📖 Полезные ссылки

- **PWA Документация:** https://web.dev/progressive-web-apps/
- **Web App Manifest:** https://web.dev/add-manifest/
- **Service Workers:** https://web.dev/service-workers-cache-storage/
- **TWA (Trusted Web Activities):** https://developer.chrome.com/docs/android/trusted-web-activity/
- **PWABuilder:** https://www.pwabuilder.com/
- **Capacitor:** https://capacitorjs.com/
- **Google Play Console:** https://play.google.com/console
- **App Store Connect:** https://appstoreconnect.apple.com/

---

## 🆘 Помощь и поддержка

Если возникли вопросы или проблемы:

1. Проверьте Lighthouse аудит в Chrome DevTools
2. Проверьте консоль браузера на ошибки
3. Убедитесь что Service Worker зарегистрирован
4. Проверьте что манифест корректно загружается
5. Протестируйте на реальном устройстве, не только в эмуляторе

**Удачи с публикацией! 🚀**
