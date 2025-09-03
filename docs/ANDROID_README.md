# Guia para App Android - ListenUp

Este projeto agora está configurado para gerar um aplicativo Android usando Capacitor.

## 📋 Pré-requisitos

Antes de gerar o APK, você precisa instalar:

### 1. Android Studio
- Baixe e instale o [Android Studio](https://developer.android.com/studio)
- Durante a instalação, certifique-se de instalar:
  - Android SDK
  - Android SDK Platform
  - Android Virtual Device

### 2. Configuração de Variáveis de Ambiente
Adicione as seguintes variáveis ao seu sistema:

```bash
ANDROID_SDK_ROOT=C:\Users\[SEU_USUARIO]\AppData\Local\Android\Sdk
ANDROID_HOME=C:\Users\[SEU_USUARIO]\AppData\Local\Android\Sdk
```

E adicione ao PATH:
```bash
%ANDROID_SDK_ROOT%\platform-tools
%ANDROID_SDK_ROOT%\tools
%ANDROID_SDK_ROOT%\tools\bin
```

## 🚀 Comandos Disponíveis

### Desenvolvimento
```bash
# Fazer build e sincronizar com Android
npm run android:build

# Abrir o projeto no Android Studio
npm run android:open

# Build, sync e executar no dispositivo/emulador
npm run android:run
```

### Comandos Individuais
```bash
# Sincronizar mudanças com o projeto Android
npx cap sync android

# Abrir Android Studio
npx cap open android

# Executar no dispositivo
npx cap run android
```

## 📱 Gerando o APK

### Método 1: Via Android Studio (Recomendado)
1. Execute `npm run android:open`
2. No Android Studio, vá em **Build → Build Bundle(s) / APK(s) → Build APK(s)**
3. O APK será gerado em `android/app/build/outputs/apk/debug/`

### Método 2: Via linha de comando
```bash
# Navegar para a pasta android
cd android

# Gerar APK debug
./gradlew assembleDebug

# Gerar APK release (assinado)
./gradlew assembleRelease
```

## 🔧 Fluxo de Desenvolvimento

1. **Desenvolva sua aplicação web normalmente**
   ```bash
   npm run dev
   ```

2. **Quando quiser testar no Android:**
   ```bash
   npm run android:build
   npm run android:open
   ```

3. **Execute no dispositivo/emulador:**
   - No Android Studio, clique no botão Run
   - Ou use: `npm run android:run`

## 📝 Notas Importantes

- Sempre execute `npm run build` antes de sincronizar com Android
- O comando `npx cap sync` copia os arquivos da pasta `dist` para o projeto Android
- Para mudanças no código, sempre refaça o build antes de testar no mobile
- O projeto Android fica na pasta `android/`

## 🔧 Configurações Adicionais

### Permissões
Edite `android/app/src/main/AndroidManifest.xml` para adicionar permissões específicas se necessário.

### Ícone e Splash Screen
- Ícone: Coloque em `android/app/src/main/res/mipmap-*/`
- Splash: Use o plugin `@capacitor/splash-screen`

### Nome e Versão
Edite `android/app/build.gradle` para alterar:
- `versionCode`
- `versionName`
- `applicationId`

## 🐛 Problemas Comuns

### Erro de SDK não encontrado
- Verifique se o Android Studio está instalado
- Confirme as variáveis de ambiente
- Reinicie o terminal/IDE

### App não atualiza
- Execute `npm run android:build` para garantir que as mudanças foram sincronizadas
- Limpe o projeto no Android Studio: **Build → Clean Project**

### Gradle build falha
- Verifique se o Java JDK está instalado
- Tente: `cd android && ./gradlew clean` 