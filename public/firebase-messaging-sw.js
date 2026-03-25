importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

// ============================================================================
// FIREBASE CONFIGURATION
// ============================================================================
// IMPORTANT: Replace these placeholder values with your actual Firebase project
// configuration from the Firebase Console (Project Settings > General).
// ============================================================================
const firebaseConfig = {
  apiKey: "AIzaSyDPibrW9KNbdiRbmFdpQdTfyKZpmZPCAHU",
  authDomain: "taskflow-27724.firebaseapp.com",
  projectId: "taskflow-27724",
  storageBucket: "taskflow-27724.firebasestorage.app",
  messagingSenderId: "323657214841",
  appId: "1:323657214841:web:4ae11336336afe8042dda8"
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/favicon.ico'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
