@echo off
echo ========================================
echo    BUILD ANDROID APP - LISTEN UP
echo ========================================
echo.

echo [1/5] Limpando builds anteriores...
if exist "dist" rmdir /s /q "dist"
if exist "android\app\build" rmdir /s /q "android\app\build"

echo [2/5] Instalando dependencias...
npm install

echo [3/5] Buildando aplicacao web...
npm run build

echo [4/5] Sincronizando com Capacitor...
npx cap sync android

echo [5/5] Abrindo Android Studio...
npx cap open android

echo.
echo ========================================
echo    BUILD CONCLUIDO COM SUCESSO!
echo ========================================
echo.
echo Para gerar o APK:
echo 1. No Android Studio, aguarde a sincronizacao
echo 2. Vá em Build > Build Bundle(s) / APK(s) > Build APK(s)
echo 3. O APK sera gerado em: android/app/build/outputs/apk/debug/
echo.
echo Para gerar APK de release:
echo 1. Vá em Build > Generate Signed Bundle / APK
echo 2. Escolha APK e configure sua keystore
echo.
pause 