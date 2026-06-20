# APK 签名指南 / APK Signing Guide

## 1. 生成签名密钥 (Keystore)

```bash
keytool -genkey -v \
  -keystore dualcompare.keystore \
  -alias dualcompare \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storepass YOUR_STORE_PASSWORD \
  -keypass YOUR_KEY_PASSWORD \
  -dname "CN=Dual Compare, OU=Dev, O=DualCompare, L=Shenzhen, ST=Guangdong, C=CN"
```

⚠️ **重要**: 请将 `YOUR_STORE_PASSWORD` 和 `YOUR_KEY_PASSWORD` 替换为实际密码，并妥善保管！

## 2. 配置签名

将生成的 `dualcompare.keystore` 放到 `android/app/` 目录下。

在 `android/app/build.gradle` 中添加：

```gradle
android {
    signingConfigs {
        release {
            storeFile file('dualcompare.keystore')
            storePassword 'YOUR_STORE_PASSWORD'
            keyAlias 'dualcompare'
            keyPassword 'YOUR_KEY_PASSWORD'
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

## 3. 构建签名 APK

```bash
cd android
./gradlew assembleRelease
```

签名后的 APK 位于: `android/app/build/outputs/apk/release/app-release.apk`

## 4. 为 Google Play 使用 App Bundle (.aab)

```bash
cd android
./gradlew bundleRelease
```

AAB 位于: `android/app/build/outputs/bundle/release/app-release.aab`

## 5. APK 验证

```bash
# 验证 APK 签名
jarsigner -verify -verbose -certs android/app/build/outputs/apk/release/app-release.apk

# 查看 APK 信息
aapt dump badging android/app/build/outputs/apk/release/app-release.apk
```

## 安全提醒

- ⚠️ **永远不要将 keystore 文件或密码提交到 Git**
- 🔐 将 keystore 和密码保存在安全的地方
- 📋 记录好密码，丢失后无法恢复
- 🔄 使用同一 keystore 签名后续所有版本更新
