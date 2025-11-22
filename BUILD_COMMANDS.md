# 🛠️ Команды для сборки нативных приложений

## 📦 Основные команды

### Сборка веб-приложения
```bash
npm run build
```

### Синхронизация с нативными проектами

**Все платформы:**
```bash
npm run build && npx cap sync
```

**Только Android (с копированием ресурсов):**
```bash
npm run build && npx cap sync android && cp -r android-resources/values android/app/src/main/res/
```

**Только iOS:**
```bash
npm run build && npx cap sync ios
```

### Открыть в IDE

**Android Studio:**
```bash
npx cap open android
```

**Xcode:**
```bash
npx cap open ios
```

## 🔄 Полный цикл сборки

### Android

1. **Сборка и синхронизация:**
   ```bash
   npm run build
   npx cap sync android
   cp -r android-resources/values android/app/src/main/res/
   ```

2. **Открыть в Android Studio:**
   ```bash
   npx cap open android
   ```

3. **В Android Studio:**
   - Build → Generate Signed Bundle / APK
   - Или Build → Build Bundle(s) / APK(s) → Build APK(s) для тестирования

### iOS

1. **Сборка и синхронизация:**
   ```bash
   npm run build
   npx cap sync ios
   ```

2. **Открыть в Xcode:**
   ```bash
   npx cap open ios
   ```

3. **В Xcode:**
   - Product → Archive
   - Или Cmd+R для запуска в симуляторе

## 🆕 Добавление платформ (первый раз)

**Android:**
```bash
npm run build
npx cap add android
cp -r android-resources/values android/app/src/main/res/
```

**iOS:**
```bash
npm run build
npx cap add ios
```

**⚠️ Примечание:** Платформы уже добавлены в проект, но исключены из Git (.gitignore). При клонировании проекта выполните команды выше.

## 🔧 Полезные команды

### Обновить зависимости Capacitor
```bash
npx cap update
```

### Очистка и пересборка

**Android:**
```bash
rm -rf android
npm run build
npx cap add android
cp -r android-resources/values android/app/src/main/res/
npx cap sync android
```

**iOS:**
```bash
rm -rf ios
npm run build
npx cap add ios
npx cap sync ios
```

### Запуск в эмуляторе

**Android (требует Android Studio и эмулятор):**
```bash
npx cap run android
```

**iOS (требует Xcode и симулятор):**
```bash
npx cap run ios
```

## 🐛 Troubleshooting

### Ошибка "Build failed" в Android

```bash
# Очистите gradle кеш
cd android
./gradlew clean
cd ..

# Пересоберите
npm run build
npx cap sync android
cp -r android-resources/values android/app/src/main/res/
```

### Ошибка "Pod install failed" в iOS

```bash
# Обновите CocoaPods
cd ios/App
pod install --repo-update
cd ../..

# Пересинхронизируйте
npx cap sync ios
```

### Ресурсы не применяются в Android

```bash
# Убедитесь, что ресурсы скопированы
cp -r android-resources/values android/app/src/main/res/

# Пересоберите в Android Studio
# Build → Clean Project
# Build → Rebuild Project
```

## 📝 Примечания

1. **Всегда** запускайте `npm run build` перед `npx cap sync`
2. **Android ресурсы** нужно копировать после каждого `cap add android` или `cap sync android`
3. **iOS требует Mac** с установленным Xcode для полноценной разработки
4. **Версии приложения** обновляйте в:
   - Android: `android/app/build.gradle` (versionCode и versionName)
   - iOS: В Xcode (Build и Version)

## 🚀 Быстрый старт

**Полная сборка для обеих платформ:**
```bash
# 1. Соберите веб-приложение
npm run build

# 2. Синхронизируйте с нативными проектами
npx cap sync

# 3. Скопируйте Android ресурсы
cp -r android-resources/values android/app/src/main/res/

# 4. Откройте в IDE (выберите одно)
npx cap open android  # Android Studio
npx cap open ios      # Xcode
```

---

**Для подробных инструкций по публикации см.:**
- `QUICKSTART_APPSTORE.md` - Быстрый старт
- `APPSTORE_PUBLISH_GUIDE.md` - Полное руководство
