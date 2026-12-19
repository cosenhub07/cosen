import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { PushNotifications } from '@capacitor/push-notifications';
import { SocialLogin } from '@capgo/capacitor-social-login';

export const isNativeApp = () => Capacitor.isNativePlatform();
export const isNativeAndroid = () => Capacitor.getPlatform() === 'android';

let initialized = false;
let socialLoginInitialized = false;

/**
 * Initialize native Android behaviors (StatusBar, SplashScreen, Hardware Back Button).
 * Safe no-op on web browsers.
 */
export async function initNativeApp() {
  if (!isNativeApp() || initialized) return;
  initialized = true;

  // 1. Configure Status Bar
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: '#FFFFFF' });
  } catch (err) {
    console.warn('[Native] StatusBar setup skipped:', err?.message);
  }

  // 2. Handle Android Hardware Back Button gracefully
  try {
    CapApp.addListener('backButton', ({ canGoBack }) => {
      const rootPaths = ['/', '/browse', '/login'];
      const currentPath = window.location.pathname;

      if (canGoBack && !rootPaths.includes(currentPath)) {
        window.history.back();
      } else {
        CapApp.exitApp();
      }
    });
  } catch (err) {
    console.warn('[Native] Back button listener skipped:', err?.message);
  }

  // 3. Hide Splash Screen once React has mounted
  try {
    await SplashScreen.hide();
  } catch {
    // Ignore if already hidden
  }
}

/**
 * Native Google Sign-In for Android (bypasses WebView OAuth block).
 * Returns the Google ID Token to pass directly to /api/auth/google.
 */
export async function nativeGoogleSignIn(webClientId) {
  if (!isNativeApp()) {
    throw new Error('nativeGoogleSignIn called outside native platform');
  }

  if (!socialLoginInitialized) {
    await SocialLogin.initialize({
      google: {
        webClientId,
      },
    });
    socialLoginInitialized = true;
  }

  const res = await SocialLogin.login({
    provider: 'google',
    options: {
      scopes: ['email', 'profile'],
    },
  });

  const idToken = res?.result?.idToken;
  if (!idToken) {
    throw new Error('Google Sign-In did not return an ID token.');
  }
  return idToken;
}

/**
 * Capture or pick an image using native Android Camera / Gallery.
 * Returns a standard File object ready for existing FormData uploads.
 */
export async function captureNativePhoto(source = CameraSource.Prompt) {
  const photo = await Camera.getPhoto({
    quality: 85,
    allowEditing: false,
    resultType: CameraResultType.Uri,
    source,
    promptLabelHeader: 'Select Photo',
    promptLabelPhoto: 'Choose from Gallery',
    promptLabelPicture: 'Take Photo',
  });

  if (!photo.webPath) {
    throw new Error('No image selected');
  }

  const response = await fetch(photo.webPath);
  const blob = await response.blob();
  const ext = photo.format || 'jpeg';
  return new File([blob], `cosen_${Date.now()}.${ext}`, {
    type: blob.type || `image/${ext}`,
  });
}

/**
 * Initialize Firebase Push Notifications on Android.
 * Fails gracefully if Firebase google-services.json is not yet configured.
 */
export async function initPushNotifications({ onToken, onNotification, onAction } = {}) {
  if (!isNativeApp()) return false;

  try {
    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }
    if (permStatus.receive !== 'granted') {
      return false;
    }

    await PushNotifications.removeAllListeners();

    PushNotifications.addListener('registration', (token) => {
      if (onToken && token?.value) onToken(token.value);
    });

    PushNotifications.addListener('registrationError', (err) => {
      console.warn('[Native] Push registration error:', err);
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      if (onNotification) onNotification(notification);
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      if (onAction) onAction(action);
    });

    await PushNotifications.register();
    return true;
  } catch (err) {
    console.warn('[Native] Push notifications unavailable:', err?.message);
    return false;
  }
}
