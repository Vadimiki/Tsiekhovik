#!/bin/bash

# Скрипт для настройки Android проекта ЦЕХОВИК
# Запускать после: npx cap add android

echo "=== Настройка Android проекта ЦЕХОВИК ==="

# Проверяем наличие android папки
if [ ! -d "android" ]; then
    echo "Ошибка: Папка android не найдена!"
    echo "Сначала выполните: npx cap add android"
    exit 1
fi

# Проверяем наличие ресурсов
if [ ! -d "android-resources" ]; then
    echo "Ошибка: Папка android-resources не найдена!"
    exit 1
fi

echo "1. Копирование стилей и ресурсов..."
cp -r android-resources/app/src/main/res/* android/app/src/main/res/

echo "2. Копирование MainActivity.java..."
cp android-resources/app/src/main/java/pro/cehovik/twa/MainActivity.java android/app/src/main/java/pro/cehovik/twa/

echo "3. Синхронизация Capacitor..."
npx cap sync android

echo ""
echo "=== Готово! ==="
echo ""
echo "Теперь откройте проект в Android Studio:"
echo "  npx cap open android"
echo ""
echo "И соберите APK:"
echo "  Build -> Generate Signed Bundle / APK"
