# 📱 ЦЕХОВИК - Нативные приложения для iOS и Android

## ✅ Что готово

Проект полностью настроен для публикации в **Apple App Store** и **Google Play Store** с использованием Capacitor.

### 🎯 Готовые компоненты

- ✅ **Capacitor Configuration** (`capacitor.config.ts`)
- ✅ **Android нативный проект** (генерируется автоматически)
- ✅ **iOS нативный проект** (генерируется автоматически)
- ✅ **Android ресурсы** (strings.xml, colors.xml, styles.xml)
- ✅ **iOS конфигурация** (Info.plist additions)
- ✅ **Store описания** (тексты для магазинов на русском)
- ✅ **Документация** (полные инструкции по публикации)
- ✅ **Build скрипты** (автоматизация сборки)

## 🚀 Быстрый старт (5 минут)

### 1️⃣ Соберите проект

```bash
npm run build
```

### 2️⃣ Создайте нативные проекты (если еще не создали)

```bash
# Android
npx cap add android
cp -r android-resources/values android/app/src/main/res/

# iOS (только на Mac с Xcode)
npx cap add ios
```

### 3️⃣ Откройте в IDE

```bash
# Android Studio
npx cap open android

# Xcode (только Mac)
npx cap open ios
```

## 📚 Документация

### Основные файлы

| Файл | Описание |
|------|----------|
| `QUICKSTART_APPSTORE.md` | 🚀 Быстрый старт (5 минут до первой сборки) |
| `APPSTORE_PUBLISH_GUIDE.md` | 📖 Полное руководство по публикации |
| `BUILD_COMMANDS.md` | 🛠️ Все команды для сборки |
| `store-assets/STORE_DESCRIPTIONS.md` | 📝 Тексты для магазинов |
| `capacitor.config.ts` | ⚙️ Конфигурация Capacitor |

### Файлы ресурсов

```
android-resources/
  └── values/
      ├── strings.xml     # Локализация Android
      ├── colors.xml      # Цветовая схема
      └── styles.xml      # Темы и стили

ios-resources/
  └── Info.plist.additions.xml  # Настройки для iOS
```

## 🎯 App ID

```
ru.cehovik.app
```

Используется в:
- Google Play Store
- Apple App Store
- Capacitor configuration

## 🏪 Публикация в магазины

### Google Play Store

**Требования:**
- $25 (единоразовый платеж)
- Android Studio
- Google Play Console аккаунт

**Время публикации:** ~30 минут + 1-3 дня модерации

**Инструкции:** См. `APPSTORE_PUBLISH_GUIDE.md` → "Google Play Store"

### Apple App Store

**Требования:**
- $99/год
- Mac с Xcode
- Apple Developer аккаунт

**Время публикации:** ~1 час + 24-48 часов модерации

**Инструкции:** См. `APPSTORE_PUBLISH_GUIDE.md` → "Apple App Store"

## 🔄 Процесс обновления

После изменений в коде:

```bash
# 1. Соберите веб-приложение
npm run build

# 2. Синхронизируйте с нативными проектами
npx cap sync

# 3. Скопируйте Android ресурсы (если изменились)
cp -r android-resources/values android/app/src/main/res/

# 4. Откройте в IDE и создайте новую сборку
npx cap open android  # или ios
```

**⚠️ Не забудьте увеличить версию:**
- Android: `versionCode` и `versionName` в `build.gradle`
- iOS: Build number и Version в Xcode

## 🎨 Ресурсы для магазинов

### Готово к использованию:

- ✅ **Иконки**: 72x72 до 512x512 (в `client/public/`)
- ✅ **Скриншоты**: Mobile и Desktop (в `client/public/`)
- ✅ **Описания**: Полные тексты на русском (в `store-assets/`)

### Нужно создать:

- 📸 **Feature Graphic** для Google Play (1024x500)
- 📸 **Дополнительные скриншоты** для разных размеров экранов

См. `store-assets/STORE_DESCRIPTIONS.md` для требований.

## 🛡️ Безопасность

**⚠️ ВАЖНО: НЕ КОММИТЬТЕ в Git:**

- ❌ `*.keystore` - Android signing keys
- ❌ `*.jks` - Android signing keys
- ❌ `*.p12` - iOS certificates
- ❌ `*.mobileprovision` - iOS provisioning profiles

Все эти файлы уже добавлены в `.gitignore`.

**Храните keystore в безопасном месте!** Без него невозможно обновить Android приложение в магазине.

## 📊 Структура проекта

```
/
├── capacitor.config.ts          # Конфигурация Capacitor
├── android/                     # Нативный Android проект (генерируется)
├── ios/                         # Нативный iOS проект (генерируется)
├── android-resources/           # Ресурсы для Android
│   └── values/
│       ├── strings.xml
│       ├── colors.xml
│       └── styles.xml
├── ios-resources/              # Ресурсы для iOS
│   └── Info.plist.additions.xml
├── store-assets/               # Материалы для магазинов
│   └── STORE_DESCRIPTIONS.md
├── QUICKSTART_APPSTORE.md      # Быстрый старт
├── APPSTORE_PUBLISH_GUIDE.md   # Полное руководство
└── BUILD_COMMANDS.md           # Команды сборки
```

## 🔧 Частые проблемы

### Android Studio не находит SDK

```bash
# Установите Android SDK через Android Studio
# Tools → SDK Manager
```

### Xcode не открывает проект

```bash
# Убедитесь, что CocoaPods установлен
sudo gem install cocoapods

# Установите зависимости
cd ios/App
pod install
cd ../..
```

### Build failed после обновления

```bash
# Очистите и пересоберите
rm -rf android ios
npm run build
npx cap add android
npx cap add ios
cp -r android-resources/values android/app/src/main/res/
npx cap sync
```

## 📞 Поддержка

**Документация Capacitor:**
- [Getting Started](https://capacitorjs.com/docs/getting-started)
- [iOS Development](https://capacitorjs.com/docs/ios)
- [Android Development](https://capacitorjs.com/docs/android)

**Консоли магазинов:**
- [Google Play Console](https://play.google.com/console)
- [App Store Connect](https://appstoreconnect.apple.com/)

## ✅ Чеклист перед публикацией

```
[ ] npm run build выполнен успешно
[ ] Нативные проекты созданы (npx cap add android/ios)
[ ] Android ресурсы скопированы
[ ] Приложение протестировано на реальных устройствах
[ ] Версии обновлены (versionCode, Build number)
[ ] Описания и скриншоты готовы
[ ] Keystore создан и сохранен (Android)
[ ] Apple Developer аккаунт активен (iOS)
[ ] Политика конфиденциальности опубликована
[ ] Контактная информация указана
```

---

## 🎉 Готово к публикации!

Следуйте инструкциям в `QUICKSTART_APPSTORE.md` для быстрого старта или `APPSTORE_PUBLISH_GUIDE.md` для детального руководства.

**Успехов с публикацией! 🚀**
