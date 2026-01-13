# Сборка APK для RuStore через Capacitor (БЕЗ Chrome зависимости)

## Почему Capacitor, а не PWA Builder / TWA?

**Проблема TWA (Trusted Web Activity):**
- TWA использует Chrome Custom Tabs под капотом
- Показывает уведомление "Выполняется в Chrome" если Digital Asset Links не верифицированы
- Верификация нестабильна и зависит от многих факторов

**Решение Capacitor:**
- Использует нативный Android WebView (не Chrome)
- Никогда не показывает "Выполняется в Chrome"
- Полностью автономное приложение
- Проходит модерацию RuStore без проблем

---

## Требования

1. **Android Studio** (последняя версия)
2. **JDK 17+**
3. **Node.js 18+**
4. **Git**

---

## Шаг 1: Клонирование проекта

```bash
git clone <repository-url>
cd cehovik
npm install
```

---

## Шаг 2: Сборка веб-приложения

```bash
npm run build
```

Это создаст папку `dist/public` с готовым веб-приложением.

---

## Шаг 3: Добавление Android платформы

```bash
npx cap add android
```

Это создаст папку `android/` с нативным Android проектом.

---

## Шаг 4: Синхронизация

```bash
npx cap sync android
```

Это скопирует веб-файлы в Android проект и обновит плагины.

---

## Шаг 5: Открытие в Android Studio

```bash
npx cap open android
```

Или откройте папку `android/` напрямую в Android Studio.

---

## Шаг 6: Настройка Fullscreen режима (без системных UI элементов)

В Android Studio откройте файл:
`android/app/src/main/res/values/styles.xml`

Замените содержимое на:

```xml
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.NoActionBar">
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowContentOverlay">@null</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
        <item name="colorPrimary">#35a776</item>
        <item name="colorPrimaryDark">#000000</item>
        <item name="colorAccent">#35a776</item>
        <item name="android:statusBarColor">#000000</item>
        <item name="android:navigationBarColor">#000000</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="AppTheme">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowFullscreen">true</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="AppTheme.NoActionBar">
        <item name="android:background">@drawable/splash</item>
    </style>
</resources>
```

---

## Шаг 7: Настройка MainActivity для Immersive Mode

Откройте файл:
`android/app/src/main/java/pro/cehovik/twa/MainActivity.java`

Добавьте immersive mode:

```java
package pro.cehovik.twa;

import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        hideSystemUI();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemUI();
        }
    }

    private void hideSystemUI() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            View decorView = getWindow().getDecorView();
            decorView.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN
            );
        }
    }
}
```

---

## Шаг 8: Создание Keystore для подписи

В терминале (из папки `android/`):

```bash
keytool -genkey -v -keystore cehovik-release.keystore -alias cehovik -keyalg RSA -keysize 2048 -validity 10000
```

Запомните пароль! Он понадобится для подписи.

---

## Шаг 9: Настройка подписи в Gradle

Откройте `android/app/build.gradle` и добавьте перед блоком `android {}`:

```groovy
def keystoreProperties = new Properties()
def keystorePropertiesFile = rootProject.file('keystore.properties')
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}
```

Внутри блока `android {}` добавьте:

```groovy
signingConfigs {
    release {
        keyAlias keystoreProperties['keyAlias']
        keyPassword keystoreProperties['keyPassword']
        storeFile keystoreProperties['storeFile'] ? file(keystoreProperties['storeFile']) : null
        storePassword keystoreProperties['storePassword']
    }
}

buildTypes {
    release {
        signingConfig signingConfigs.release
        minifyEnabled true
        proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
    }
}
```

Создайте файл `android/keystore.properties`:

```properties
storePassword=ВАШ_ПАРОЛЬ
keyPassword=ВАШ_ПАРОЛЬ
keyAlias=cehovik
storeFile=cehovik-release.keystore
```

**ВАЖНО:** Добавьте `keystore.properties` и `*.keystore` в `.gitignore`!

---

## Шаг 10: Сборка Release APK

В Android Studio:
1. **Build** → **Generate Signed Bundle / APK**
2. Выберите **APK**
3. Укажите keystore файл и пароли
4. Выберите **release** build variant
5. Нажмите **Create**

Или через командную строку из папки `android/`:

```bash
./gradlew assembleRelease
```

APK будет в: `android/app/build/outputs/apk/release/app-release.apk`

---

## Шаг 11: Загрузка в RuStore

1. Зайдите в [RuStore Console](https://console.rustore.ru/)
2. Создайте новое приложение
3. Загрузите APK файл
4. Заполните описание и скриншоты
5. Отправьте на модерацию

---

## Проверка перед отправкой

### Checklist:
- [ ] Приложение открывается в fullscreen (без адресной строки)
- [ ] Нет уведомления "Выполняется в Chrome"
- [ ] Работает offline режим (каталог, категории, новости)
- [ ] AI консультант показывает сообщение о недоступности при offline
- [ ] Все ссылки на MAX messenger работают
- [ ] Splash screen отображается корректно

---

## Решение проблем

### "Приложение показывает белый экран"
- Проверьте что `npm run build` выполнен успешно
- Выполните `npx cap sync android` повторно

### "Нет fullscreen режима"
- Убедитесь что styles.xml и MainActivity.java обновлены
- Пересоберите приложение

### "Ошибка подписи"
- Проверьте пути и пароли в keystore.properties
- Убедитесь что keystore файл существует

---

## Информация о приложении для RuStore

- **Package name:** `pro.cehovik.twa`
- **Название:** ЦЕХОВИК - Промышленное оборудование
- **Категория:** Бизнес / Покупки
- **Минимальная версия Android:** 7.0 (API 24)
- **Целевая версия Android:** 14 (API 34)

---

## Контакты для поддержки

MAX Messenger: https://max.ru/u/f9LHodD0cOJxYN8sAvpR2v5GBMwKhiy8tMyKWG9eojcA0smwOC9-jpYirTI
