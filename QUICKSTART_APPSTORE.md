# 🚀 Быстрый старт: Публикация в App Store & Google Play

## ⚡ За 5 минут до первой сборки

### 1️⃣ Соберите веб-приложение
```bash
npm run build
```

### 2️⃣ Инициализируйте нативные платформы

**⚠️ Примечание:** Нативные проекты (`android/` и `ios/`) исключены из Git. При первом клонировании выполните:

**Android:**
```bash
npx cap add android
cp -r android-resources/values android/app/src/main/res/
npx cap sync android
```

**iOS (только на Mac):**
```bash
npx cap add ios
npx cap sync ios
```

Если проекты уже созданы, просто синхронизируйте:
```bash
npx cap sync
cp -r android-resources/values android/app/src/main/res/
```

### 3️⃣ Откройте в IDE

**Android Studio:**
```bash
npx cap open android
```

**Xcode (только на Mac):**
```bash
npx cap open ios
```

---

## 📱 Быстрая сборка для тестирования

### Android (APK для тестирования)

1. Откройте Android Studio:
   ```bash
   npx cap open android
   ```

2. Build → Build Bundle(s) / APK(s) → Build APK(s)

3. Установите на устройство:
   ```bash
   adb install android/app/build/outputs/apk/debug/app-debug.apk
   ```

### iOS (Simulator для тестирования)

1. Откройте Xcode:
   ```bash
   npx cap open ios
   ```

2. Выберите симулятор (например, iPhone 15)

3. Нажмите ▶️ (Run) или Cmd+R

---

## 🏪 Публикация в магазины - Минимум

### Google Play (30 минут)

1. **Создайте signing key:**
   ```bash
   keytool -genkey -v -keystore cehovik-release.keystore \
     -alias cehovik -keyalg RSA -keysize 2048 -validity 10000
   ```

2. **Откройте Android Studio:**
   ```bash
   npx cap open android
   ```

3. **Build → Generate Signed Bundle / APK:**
   - Выберите "Android App Bundle"
   - Release
   - Выберите созданный keystore
   - Finish

4. **Загрузите в Google Play Console:**
   - Создайте приложение на [play.google.com/console](https://play.google.com/console)
   - Загрузите AAB файл
   - Заполните описание из `store-assets/STORE_DESCRIPTIONS.md`
   - Загрузите иконку (512x512) и скриншоты
   - Submit for review

### Apple App Store (1 час)

**⚠️ Требуется Mac + Apple Developer Account ($99/год)**

1. **Откройте Xcode:**
   ```bash
   npx cap open ios
   ```

2. **Настройте Signing:**
   - Выберите проект → Signing & Capabilities
   - Team: ваш Apple Developer аккаунт
   - Bundle ID: `ru.cehovik.app`

3. **Product → Archive**

4. **Window → Organizer → Distribute App:**
   - App Store Connect
   - Upload

5. **App Store Connect:**
   - Создайте приложение на [appstoreconnect.apple.com](https://appstoreconnect.apple.com/)
   - Заполните описание из `store-assets/STORE_DESCRIPTIONS.md`
   - Загрузите иконку (1024x1024) и скриншоты
   - Submit for review

---

## 🔄 Быстрое обновление приложения

После изменений в коде:

```bash
# 1. Соберите веб-приложение
npm run build

# 2. Синхронизируйте с нативными проектами
npx cap sync

# 3. Откройте IDE и создайте новую сборку
npx cap open android  # или ios
```

**Не забудьте:**
- ✅ Увеличить версию в `android/app/build.gradle` (versionCode)
- ✅ Увеличить версию в Xcode (Build number)

---

## 📚 Полная документация

Для подробных инструкций см. **APPSTORE_PUBLISH_GUIDE.md**

---

## ✅ Чеклист перед публикацией

```
[ ] npm run build выполнен успешно
[ ] Приложение протестировано на реальном устройстве
[ ] Версия увеличена (versionCode/Build number)
[ ] Описание и скриншоты готовы
[ ] Signing key создан и сохранен (Android)
[ ] Apple Developer аккаунт активен (iOS)
[ ] Политика конфиденциальности опубликована
[ ] Контактная информация указана в магазинах
```

---

## 🆘 Частые проблемы

**Ошибка "Build failed":**
```bash
# Очистите кеш и пересоберите
rm -rf android/build
npx cap sync android
```

**iOS сборка не запускается:**
- Проверьте, что у вас установлен Xcode
- Убедитесь, что Bundle ID уникален
- Проверьте Signing & Capabilities в Xcode

**Android keystore забыт:**
- ⚠️ БЕЗ keystore невозможно обновить приложение!
- Создайте новый keystore только для НОВОГО приложения
- Храните keystore в безопасном месте (не в Git!)

---

## 📞 Поддержка

**Capacitor Docs:**
- [Getting Started](https://capacitorjs.com/docs/getting-started)
- [iOS Development](https://capacitorjs.com/docs/ios)
- [Android Development](https://capacitorjs.com/docs/android)

**Магазины:**
- [Google Play Console](https://play.google.com/console)
- [App Store Connect](https://appstoreconnect.apple.com/)

---

**Успехов с публикацией! 🚀**
