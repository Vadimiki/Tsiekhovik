# 📱 Руководство по публикации ЦЕХОВИК в App Store и Google Play

## ✅ Что уже готово

### 1. **Capacitor Configuration** ✅
- `capacitor.config.ts` - основная конфигурация
- App ID: `ru.cehovik.app`
- App Name: `ЦЕХОВИК`
- Темная тема с зеленым акцентом (#35a776)

### 2. **PWA Assets** ✅
- 8 иконок приложения (72x72 до 512x512)
- Скриншоты для мобильных и десктопа
- Web App Manifest с полной конфигурацией
- Service Worker для offline режима

### 3. **Android Resources** ✅
- `android-resources/values/strings.xml` - строковые ресурсы
- `android-resources/values/colors.xml` - цветовая схема
- `android-resources/values/styles.xml` - стили приложения

### 4. **iOS Resources** ✅
- `ios-resources/Info.plist.additions.xml` - настройки для Info.plist
- Разрешения для камеры и галереи
- Настройки статус-бара и ориентации

---

## 🚀 Шаг 1: Сборка веб-приложения

Перед созданием нативных приложений необходимо собрать веб-часть:

```bash
npm run build
```

Это создаст production сборку в `dist/public`.

---

## 📱 Шаг 2: Инициализация нативных платформ

### Android

```bash
# Инициализировать Android проект
npx cap add android

# Синхронизировать код и ресурсы
npx cap sync android

# Скопировать ресурсы
cp -r android-resources/values android/app/src/main/res/

# Открыть в Android Studio
npx cap open android
```

### iOS

```bash
# Инициализировать iOS проект
npx cap add ios

# Синхронизировать код и ресурсы
npx cap sync ios

# Открыть в Xcode
npx cap open ios
```

**⚠️ Важно для iOS:** Вам понадобится:
- Mac с установленным Xcode
- Apple Developer аккаунт ($99/год)

---

## 🤖 Шаг 3: Публикация в Google Play Store

### 3.1 Требования

- **Google Play Console аккаунт** ($25 единоразово)
- **Signing Key** для подписи APK/AAB
- **Описание приложения** (минимум 80 символов)
- **Скриншоты** (минимум 2 для телефонов, опционально для планшетов)
- **Иконка приложения** (512x512 PNG)

### 3.2 Настройка в Android Studio

1. **Откройте проект:**
   ```bash
   npx cap open android
   ```

2. **Создайте Signing Key:**
   - Build → Generate Signed Bundle / APK
   - Выберите "Android App Bundle"
   - Create new keystore
   - Заполните данные:
     - Key store path: `cehovik-release.keystore`
     - Password: [ваш пароль]
     - Alias: `cehovik`
     - Validity: 25 years

3. **Настройте gradle для подписи:**
   
   Отредактируйте `android/app/build.gradle`:
   ```gradle
   android {
       ...
       signingConfigs {
           release {
               storeFile file('cehovik-release.keystore')
               storePassword 'ваш_пароль'
               keyAlias 'cehovik'
               keyPassword 'ваш_пароль'
           }
       }
       buildTypes {
           release {
               signingConfig signingConfigs.release
               minifyEnabled true
               proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
           }
       }
   }
   ```

4. **Соберите AAB (Android App Bundle):**
   - Build → Generate Signed Bundle / APK
   - Выберите "Android App Bundle"
   - Release
   - Finish

   Или через командную строку:
   ```bash
   cd android
   ./gradlew bundleRelease
   ```

   AAB файл будет в: `android/app/build/outputs/bundle/release/app-release.aab`

### 3.3 Публикация в Google Play Console

1. **Создайте приложение:**
   - Войдите в [Google Play Console](https://play.google.com/console)
   - Нажмите "Create app"
   - Название: `ЦЕХОВИК`
   - Язык по умолчанию: Русский
   - Тип: Приложение
   - Бесплатное/Платное: Бесплатное

2. **Загрузите AAB:**
   - Production → Create new release
   - Upload `app-release.aab`
   - Введите название релиза: `1.0.0`

3. **Заполните Store Listing:**
   
   **Краткое описание** (до 80 символов):
   ```
   Промышленные станки: деревообработка, металлообработка, лазерная резка
   ```

   **Полное описание** (до 4000 символов):
   ```
   ЦЕХОВИК - ваш надежный партнер в выборе промышленного оборудования

   🏭 Широкий ассортимент:
   • Деревообрабатывающие станки
   • Металлообрабатывающие станки
   • Лазерные станки для резки и гравировки
   • Станки ЧПУ
   • Промышленное оборудование для производства

   ✨ Возможности приложения:
   • Каталог с более чем 69 категориями оборудования
   • Детальные технические характеристики каждого станка
   • AI-консультант для подбора оборудования
   • Сравнение характеристик различных моделей
   • ROI калькулятор для расчета окупаемости
   • Прямая связь с менеджерами через WhatsApp
   • Лизинг и рассрочка до 0% на 6 месяцев

   💰 Финансовые услуги:
   • Лизинг оборудования
   • Trade-in вашего старого оборудования
   • Беспроцентная рассрочка
   • Помощь в оформлении финансирования

   🛠️ Услуги:
   • Доставка по всей России
   • Монтаж и пусконаладка
   • Обучение персонала
   • Техническая поддержка 24/7
   • Гарантийное и постгарантийное обслуживание

   📞 Контакты:
   Общие вопросы: +7 918 001-00-07
   Лизинг: +7 977 804-04-33

   Скачайте приложение и начните выбирать оборудование для вашего производства прямо сейчас!
   ```

4. **Загрузите графические ресурсы:**

   **Иконка приложения** (512x512):
   - Используйте `client/public/icon-512x512.png`

   **Feature Graphic** (1024x500):
   - Создайте баннер с логотипом и текстом "ЦЕХОВИК - Промышленное оборудование"

   **Скриншоты телефона** (минимум 2):
   - Используйте существующие или создайте новые скриншоты
   - Размер: от 320px до 3840px
   - Соотношение сторон: 16:9 или 9:16

5. **Заполните контактную информацию:**
   - Email: pmtindustry@yandex.ru
   - Телефон: +7 918 001-00-07
   - Сайт: https://cehovik.ru
   - Политика конфиденциальности: укажите URL

6. **Категоризация:**
   - Категория: Business
   - Теги: manufacturing, machinery, equipment, industrial

7. **Контент-рейтинг:**
   - Пройдите опросник (обычно получается "Для всех")

8. **Ценообразование и распространение:**
   - Бесплатное приложение
   - Страны: Россия, СНГ (или весь мир)

9. **Отправка на модерацию:**
   - Review → Submit for review
   - Обычно модерация занимает 1-3 дня

---

## 🍎 Шаг 4: Публикация в Apple App Store

### 4.1 Требования

- **Mac с Xcode** (последняя версия)
- **Apple Developer аккаунт** ($99/год)
- **App ID** и **Provisioning Profiles**
- **Описание приложения**
- **Скриншоты** для различных устройств
- **Иконка приложения** (1024x1024 PNG)

### 4.2 Настройка в Xcode

1. **Откройте проект:**
   ```bash
   npx cap open ios
   ```

2. **Настройте Signing & Capabilities:**
   - Выберите проект в навигаторе
   - Выберите target "App"
   - Signing & Capabilities
   - Team: выберите ваш Apple Developer аккаунт
   - Bundle Identifier: `ru.cehovik.app`

3. **Добавьте Info.plist настройки:**
   - Откройте `ios/App/App/Info.plist`
   - Добавьте содержимое из `ios-resources/Info.plist.additions.xml`

4. **Настройте иконки:**
   - Используйте Asset Catalog в Xcode
   - Добавьте все размеры иконок

### 4.3 Создание сборки для App Store

1. **Выберите "Any iOS Device (arm64)"** в качестве destination

2. **Product → Archive**

3. **Window → Organizer** → выберите ваш архив

4. **Distribute App:**
   - App Store Connect
   - Upload
   - Automatically manage signing (или вручную, если настроено)
   - Upload

### 4.4 Публикация в App Store Connect

1. **Создайте приложение:**
   - Войдите в [App Store Connect](https://appstoreconnect.apple.com/)
   - My Apps → (+) → New App
   - Platform: iOS
   - Name: ЦЕХОВИК
   - Primary Language: Russian
   - Bundle ID: ru.cehovik.app
   - SKU: cehovik-app

2. **Заполните App Information:**

   **Name:** ЦЕХОВИК
   
   **Subtitle (30 chars):**
   ```
   Промышленное оборудование
   ```

   **Description (4000 chars):**
   ```
   ЦЕХОВИК - ваш надежный партнер в выборе промышленного оборудования

   ШИРОКИЙ АССОРТИМЕНТ:
   • Деревообрабатывающие станки
   • Металлообрабатывающие станки
   • Лазерные станки для резки и гравировки
   • Станки ЧПУ
   • Промышленное оборудование для производства

   ВОЗМОЖНОСТИ ПРИЛОЖЕНИЯ:
   • Каталог с более чем 69 категориями оборудования
   • Детальные технические характеристики каждого станка
   • AI-консультант для подбора оборудования
   • Сравнение характеристик различных моделей
   • ROI калькулятор для расчета окупаемости
   • Прямая связь с менеджерами через WhatsApp
   • Лизинг и рассрочка до 0% на 6 месяцев

   ФИНАНСОВЫЕ УСЛУГИ:
   • Лизинг оборудования
   • Trade-in вашего старого оборудования
   • Беспроцентная рассрочка
   • Помощь в оформлении финансирования

   УСЛУГИ:
   • Доставка по всей России
   • Монтаж и пусконаладка
   • Обучение персонала
   • Техническая поддержка 24/7
   • Гарантийное и постгарантийное обслуживание

   КОНТАКТЫ:
   Общие вопросы: +7 918 001-00-07
   Лизинг: +7 977 804-04-33

   Скачайте приложение и начните выбирать оборудование для вашего производства прямо сейчас!
   ```

   **Keywords (100 chars):**
   ```
   станки,оборудование,производство,цеховик,лизинг,деревообработка,металлообработка
   ```

3. **Загрузите скриншоты:**

   Требуются скриншоты для:
   - iPhone 6.7" (1290 x 2796)
   - iPhone 6.5" (1284 x 2778)
   - iPhone 5.5" (1242 x 2208) - опционально
   - iPad Pro 12.9" (2048 x 2732) - опционально

4. **App Icon:** 1024x1024 PNG (без альфа-канала)

5. **App Review Information:**
   - Contact Email: pmtindustry@yandex.ru
   - Phone: +7 918 001-00-07
   - Notes: Укажите любую важную информацию для ревьюверов

6. **Version Information:**
   - Version: 1.0.0
   - Copyright: 2025 ЦЕХОВИК
   - Category: Business
   - Content Rights: Does not contain third-party content

7. **Pricing and Availability:**
   - Price: Free
   - Availability: Russia and CIS (or worldwide)

8. **Submit for Review:**
   - Save
   - Submit for Review
   - Обычно модерация занимает 24-48 часов

---

## 🔄 Шаг 5: Обновление приложения

### После внесения изменений в код:

1. **Соберите веб-приложение:**
   ```bash
   npm run build
   ```

2. **Синхронизируйте с нативными проектами:**
   ```bash
   npx cap sync
   ```

3. **Android:**
   ```bash
   npx cap open android
   # Increment versionCode and versionName in build.gradle
   # Build → Generate Signed Bundle / APK
   ```

4. **iOS:**
   ```bash
   npx cap open ios
   # Increment Build and Version in Xcode
   # Product → Archive → Upload
   ```

---

## 📊 Мониторинг и аналитика

### Google Play Console:
- Статистика установок
- Оценки и отзывы
- Отчеты о сбоях
- Производительность приложения

### App Store Connect:
- Продажи и тренды
- Отзывы пользователей
- Аналитика приложения
- TestFlight для бета-тестирования

---

## ⚠️ Важные замечания

1. **Версионирование:**
   - Android: `versionCode` (число) и `versionName` (строка)
   - iOS: Build number (число) и Version (строка)
   - Build number должен увеличиваться с каждой новой сборкой

2. **Безопасность:**
   - **НЕ КОММИТЬТЕ** keystore файлы в Git
   - Храните пароли в безопасном месте
   - Используйте `.gitignore` для исключения приватных файлов

3. **Тестирование:**
   - Тестируйте на реальных устройствах перед публикацией
   - Используйте TestFlight (iOS) и Internal Testing (Android)

4. **Политика конфиденциальности:**
   - Обязательно создайте и опубликуйте политику конфиденциальности
   - Укажите ссылку в настройках приложения в магазинах

5. **Сертификаты и ключи:**
   - Android keystore действителен 25 лет - НЕ ТЕРЯЙТЕ его!
   - iOS сертификаты нужно обновлять ежегодно

---

## 🆘 Помощь и поддержка

**Google Play:**
- [Android Developers Documentation](https://developer.android.com/distribute)
- [Play Console Help](https://support.google.com/googleplay/android-developer)

**App Store:**
- [App Store Connect Help](https://help.apple.com/app-store-connect/)
- [iOS Developer Documentation](https://developer.apple.com/documentation/)

**Capacitor:**
- [Official Documentation](https://capacitorjs.com/docs)
- [iOS Guide](https://capacitorjs.com/docs/ios)
- [Android Guide](https://capacitorjs.com/docs/android)

---

## ✅ Чеклист перед публикацией

- [ ] Протестировано на реальных устройствах
- [ ] Все функции работают корректно
- [ ] Иконки и скриншоты подготовлены
- [ ] Описание приложения написано
- [ ] Политика конфиденциальности опубликована
- [ ] Контактная информация указана
- [ ] Версия и Build number установлены
- [ ] Keystore (Android) создан и сохранен
- [ ] Signing certificates (iOS) настроены
- [ ] Приложение собрано в Release режиме
- [ ] Нет утечек памяти и крашей
- [ ] Offline режим работает (PWA)
- [ ] Push уведомления протестированы

---

## 🎉 Готово!

После успешной публикации ваше приложение будет доступно пользователям в Google Play и App Store!

Не забывайте регулярно обновлять приложение, отвечать на отзывы пользователей и следить за аналитикой.
