# Android Resources для ЦЕХОВИК

Эти файлы нужно скопировать в Android проект после выполнения `npx cap add android`.

## Структура файлов

```
android-resources/
├── app/src/main/
│   ├── java/pro/cehovik/twa/
│   │   └── MainActivity.java      # Главная активность с edge-to-edge поддержкой
│   └── res/
│       ├── values/
│       │   ├── colors.xml         # Цветовая палитра приложения
│       │   ├── strings.xml        # Строковые ресурсы
│       │   └── styles.xml         # Стили для API < 27
│       └── values-v27/
│           └── styles.xml         # Стили для API 27+ (с поддержкой вырезов)
```

## Инструкция по применению

### Автоматическое копирование (Linux/Mac):

```bash
# После npx cap add android выполните:
cp -r android-resources/app/src/main/res/* android/app/src/main/res/
cp android-resources/app/src/main/java/pro/cehovik/twa/MainActivity.java android/app/src/main/java/pro/cehovik/twa/
```

### Автоматическое копирование (Windows PowerShell):

```powershell
# После npx cap add android выполните:
Copy-Item -Recurse -Force android-resources\app\src\main\res\* android\app\src\main\res\
Copy-Item -Force android-resources\app\src\main\java\pro\cehovik\twa\MainActivity.java android\app\src\main\java\pro\cehovik\twa\
```

## Что делают эти файлы

### MainActivity.java
- Включает режим "edge-to-edge" (контент под статус баром)
- Делает статус бар прозрачным
- Веб-контент использует `env(safe-area-inset-top)` для правильного отступа
- Поддерживает вырезы (notch) на современных телефонах

### styles.xml
- Отключает ActionBar
- Настраивает прозрачный статус бар
- Поддержка вырезов через `windowLayoutInDisplayCutoutMode`

### colors.xml
- Определяет цветовую схему приложения
- Основной цвет: #35a776 (зелёный)
- Фон: #000000 (чёрный)

## Важно

После копирования файлов выполните:
```bash
npx cap sync android
```

Это обновит нативный проект с новыми ресурсами.
