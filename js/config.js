// Kiav Shop - Public Frontend Configuration
// تنبيه أمني: هذا الملف يُحمّل في متصفح الزائر. لا تضع أي مفتاح سري هنا أبداً.

window.KIAV_CONFIG = {
  // إعدادات Firebase العامة (Google Cloud Starter Tier)
  firebase: {
    apiKey: 'AIzaSyCZvqGvHDGJeOv3kmEKeOx16tClIPBp10Y',
    authDomain: 'elaborate-catcher-d3zd3.firebaseapp.com',
    projectId: 'elaborate-catcher-d3zd3',
    storageBucket: 'elaborate-catcher-d3zd3.firebasestorage.app',
    messagingSenderId: '951880164256',
    appId: '1:951880164256:web:3616a97c4681bc23cffac5',
    firestoreDatabaseId: 'kiav-shop-db'
  },

  // بريد المدير المسموح له بدخول لوحة الإدارة
  adminEmails: ['mohamedalbaqir2001@gmail.com'],

  // إعدادات الدفع العامة فقط (بدون أي مفاتيح سرية)
  payments: {
    zaincash: {
      enabled: true
    },
    mastercard: {
      enabled: true
    }
  }
};
